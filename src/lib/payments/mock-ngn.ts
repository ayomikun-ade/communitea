import { createHmac, randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type {
  InitializePaymentInput,
  InitializePaymentResult,
  PaymentProvider,
  VerifyPaymentResult,
  WebhookHeaders,
} from './types';

interface StoredPayment {
  reference: string;
  email: string;
  amountKobo: number;
  currency: 'NGN';
  status: 'pending' | 'paid';
  deckId?: string;
  createdAt: string;
  paidAt?: string;
}

export function createMockNgnPaymentProvider(baseDir?: string): PaymentProvider {
  const dir = baseDir ?? path.join(process.cwd(), '.data', 'payments');
  const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET ?? 'dev-ngn-webhook-secret';

  const fileFor = (ref: string) => path.join(dir, `${ref}.json`);

  return {
    name: 'mock-ngn-sandbox',

    async initializeTransaction(input: InitializePaymentInput): Promise<InitializePaymentResult> {
      await fs.mkdir(dir, { recursive: true });
      const reference = `CTEA-NGN-${randomBytes(5).toString('hex').toUpperCase()}`;
      const record: StoredPayment = {
        reference,
        email: input.email,
        amountKobo: input.amountKobo,
        currency: 'NGN',
        status: 'pending',
        deckId: input.metadata?.deckId,
        createdAt: new Date().toISOString(),
      };
      await fs.writeFile(fileFor(reference), JSON.stringify(record, null, 2), 'utf8');

      return {
        reference,
        authorizationUrl: `/studio?checkout_ref=${reference}`,
        amountKobo: input.amountKobo,
        currency: 'NGN',
        provider: this.name,
      };
    },

    async verifyTransaction(reference: string): Promise<VerifyPaymentResult> {
      if (!/^CTEA-NGN-[A-F0-9]+$/i.test(reference)) {
        return {
          verified: false,
          reference,
          amountKobo: 0,
          currency: 'NGN',
        };
      }
      try {
        const raw = await fs.readFile(fileFor(reference), 'utf8');
        const record = JSON.parse(raw) as StoredPayment;
        const paidAt = record.paidAt ?? new Date().toISOString();
        const updated: StoredPayment = { ...record, status: 'paid', paidAt };
        await fs.writeFile(fileFor(reference), JSON.stringify(updated, null, 2), 'utf8');

        return {
          verified: true,
          reference,
          amountKobo: updated.amountKobo,
          currency: 'NGN',
          paidAt,
          deckId: updated.deckId,
        };
      } catch {
        return {
          verified: false,
          reference,
          amountKobo: 0,
          currency: 'NGN',
        };
      }
    },

    verifyWebhook(rawBody: string, headers: WebhookHeaders): boolean {
      const signature = headers.legacySignature ?? headers.webhookSignature ?? '';
      if (!signature) return false;
      const expected = createHmac('sha512', webhookSecret).update(rawBody).digest('hex');
      return signature === expected;
    },
  };
}

export const paymentProvider: PaymentProvider = createMockNgnPaymentProvider();
