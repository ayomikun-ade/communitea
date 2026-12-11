import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/rate-limit';
import { BodyTooLargeError, readJson, TOO_LARGE } from '@/lib/http';
import { z } from 'zod';
import { getPaymentProvider, PAYMENTS_UNAVAILABLE, PaymentsNotConfiguredError } from '@/lib/payments';
import { CLAIM_ERRORS, isValidReference, passStore } from '@/lib/pro/pass-store';

const RestoreSchema = z.object({
  reference: z.string().trim().refine(isValidReference, 'Invalid payment reference'),
  // chatFingerprint() of the deck the user wants Pro on.
  fingerprint: z.string().regex(/^[0-9a-f]{16}$/),
});

/**
 * Re-unlocks Pro on a new device (or after clearing the browser) from the payment
 * reference. If our record never got marked paid (tab closed before confirmation and the
 * webhook was missed), the payment provider is asked directly.
 */
export async function POST(req: Request) {
  const limited = await rateLimited(req, 'restore');
  if (limited) return limited;

  try {
    const parsed = RestoreSchema.safeParse(await readJson(req, 10_000));
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Enter the payment reference from your receipt.' },
        { status: 400 }
      );
    }
    const { reference, fingerprint } = parsed.data;

    const existing = await passStore.get(reference);
    if (!existing?.paidAt) {
      const verification = await getPaymentProvider().verifyTransaction(reference);
      if (verification.verified) await passStore.markPaid(verification.reference);
    }

    const claim = await passStore.claim(reference, fingerprint);
    if (claim !== 'ok') {
      return NextResponse.json({ error: CLAIM_ERRORS[claim] }, { status: 402 });
    }
    return NextResponse.json({ restored: true, reference });
  } catch (err) {
    if (err instanceof BodyTooLargeError) return TOO_LARGE();
    if (err instanceof PaymentsNotConfiguredError) {
      console.error('[pro/restore]', err.message);
      return NextResponse.json(PAYMENTS_UNAVAILABLE, { status: 503 });
    }
    console.error('[pro/restore] failed:', err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: 'Could not restore right now. Please try again.' }, { status: 500 });
  }
}
