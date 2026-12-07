import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getPaymentProvider } from '@/lib/payments';
import { PRO_PASS_PRICE_KOBO } from '@/lib/payments/types';

const InitSchema = z.object({
  email: z.string().email(),
  deckId: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = InitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Valid email is required for Pro Pass checkout' },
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

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Failed to initialize payment' }, { status: 500 });
  }
}
