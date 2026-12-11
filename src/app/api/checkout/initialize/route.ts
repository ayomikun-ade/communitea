import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/rate-limit';
import { BodyTooLargeError, readJson, TOO_LARGE } from '@/lib/http';
import { z } from 'zod';
import { getPaymentProvider, PAYMENTS_UNAVAILABLE, PaymentsNotConfiguredError } from '@/lib/payments';
import { PRO_PASS_PRICE_KOBO } from '@/lib/payments/types';
import { passStore } from '@/lib/pro/pass-store';

const InitSchema = z.object({
  email: z.string().email(),
  deckId: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{4,32}$/)
    .optional(),
  // The buyer must accept the AI + hosting notice before paying.
  consent: z.literal(true),
});

export async function POST(req: Request) {
  const limited = await rateLimited(req, 'checkout');
  if (limited) return limited;

  try {
    const body = await readJson(req, 10_000);
    const parsed = InitSchema.safeParse(body);
    if (!parsed.success) {
      const missingConsent = parsed.error.issues.some((i) => i.path[0] === 'consent');
      return NextResponse.json(
        {
          error: missingConsent
            ? 'Please accept the AI and hosting notice to buy a Pro Pass'
            : 'Valid email is required for Pro Pass checkout',
        },
        { status: 400 }
      );
    }

    const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || new URL(req.url).origin;
    const callbackUrl = parsed.data.deckId
      ? `${origin}/w/${parsed.data.deckId}`
      : `${origin}/studio`;

    const provider = getPaymentProvider();
    const result = await provider.initializeTransaction({
      email: parsed.data.email,
      amountKobo: PRO_PASS_PRICE_KOBO,
      callbackUrl,
      metadata: {
        deckId: parsed.data.deckId,
        product: 'communitea-pro-pass',
      },
    });

    await passStore.recordCheckout(result.reference, parsed.data.email, new Date().toISOString());

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof BodyTooLargeError) return TOO_LARGE();
    if (err instanceof PaymentsNotConfiguredError) {
      console.error('[checkout/initialize]', err.message);
      return NextResponse.json(PAYMENTS_UNAVAILABLE, { status: 503 });
    }
    // Logged server-side only; the client just gets a generic message.
    console.error('[checkout/initialize] failed:', err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: 'Failed to initialize payment' }, { status: 500 });
  }
}
