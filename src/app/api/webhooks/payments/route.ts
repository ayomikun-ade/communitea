import { NextResponse } from 'next/server';
import { getPaymentProvider } from '@/lib/payments';
import { deckStorage } from '@/lib/storage/local-store';
import { passStore } from '@/lib/pro/pass-store';

export async function POST(req: Request) {
  const rawBody = await req.text();
  const provider = getPaymentProvider();

  const isValid = provider.verifyWebhook(rawBody, {
    webhookId: req.headers.get('webhook-id'),
    webhookTimestamp: req.headers.get('webhook-timestamp'),
    webhookSignature: req.headers.get('webhook-signature'),
    legacySignature: req.headers.get('x-payment-signature'),
  });

  if (!isValid) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody) as {
      type?: string;
      event?: string;
      data?: { reference?: string; metadata?: { reference?: string; deckId?: string } };
    };

    const eventName = payload.type ?? payload.event;
    if (eventName === 'charge.success' || eventName === 'order.paid') {
      const reference = payload.data?.reference ?? payload.data?.metadata?.reference;
      if (reference) {
        const verified = await provider.verifyTransaction(reference);
        if (verified.verified) await passStore.markPaid(verified.reference);
        const deckId = payload.data?.metadata?.deckId ?? verified.deckId;
        if (verified.verified && deckId) {
          await deckStorage.markProUnlocked(deckId);
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Malformed webhook payload' }, { status: 400 });
  }
}
