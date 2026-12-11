import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/rate-limit';
import { BodyTooLargeError, readJson, TOO_LARGE } from '@/lib/http';
import { z } from 'zod';
import { getPaymentProvider, PAYMENTS_UNAVAILABLE, PaymentsNotConfiguredError } from '@/lib/payments';
import { deckStorage } from '@/lib/storage';
import { passStore } from '@/lib/pro/pass-store';

const VerifySchema = z.object({
  reference: z.string().min(4),
  deckId: z.string().optional(), // ignored: the provider's record says which deck was paid for
});

export async function POST(req: Request) {
  const limited = await rateLimited(req, 'verify');
  if (limited) return limited;

  try {
    const body = await readJson(req, 10_000);
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payment reference' }, { status: 400 });
    }

    const provider = getPaymentProvider();
    const verification = await provider.verifyTransaction(parsed.data.reference);
    if (!verification.verified) {
      return NextResponse.json(
        { verified: false, error: 'Payment verification failed' },
        { status: 402 }
      );
    }

    await passStore.markPaid(verification.reference);

    const targetDeckId = verification.deckId;
    if (targetDeckId) {
      await deckStorage.markProUnlocked(targetDeckId);
    }

    return NextResponse.json(verification);
  } catch (err) {
    if (err instanceof BodyTooLargeError) return TOO_LARGE();
    if (err instanceof PaymentsNotConfiguredError) {
      console.error('[checkout/verify]', err.message);
      return NextResponse.json(PAYMENTS_UNAVAILABLE, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to verify payment' }, { status: 500 });
  }
}
