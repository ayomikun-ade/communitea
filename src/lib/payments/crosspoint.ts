import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  PaymentRequestError,
  PRO_PASS_PRICE_KOBO,
  type InitializePaymentInput,
  type InitializePaymentResult,
  type PaymentProvider,
  type VerifyPaymentResult,
  type WebhookHeaders,
} from './types';

export interface CrosspointConfig {
  apiKey: string;
  webhookSecret?: string;
  env?: 'sandbox' | 'production';
  baseUrl?: string;
}

interface CrosspointInitResponse {
  authorization_url: string;
  access_code: string;
  reference: string;
  checkout_id: string;
}

interface CrosspointVerifyResponse {
  reference: string;
  status: string;
  amount: number;
  currency?: string;
  paid_at?: string;
  metadata?: { deckId?: string };
}

function decodeWebhookSecret(secret: string): Buffer {
  if (secret.startsWith('whsec_')) {
    return Buffer.from(secret.slice(6), 'base64');
  }
  return Buffer.from(secret, 'utf8');
}

export function verifyStandardWebhookSignature(
  rawBody: string,
  headers: WebhookHeaders,
  secret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): boolean {
  const { webhookId, webhookTimestamp, webhookSignature } = headers;
  if (!webhookId || !webhookTimestamp || !webhookSignature || !secret) {
    return false;
  }

  const ts = Number(webhookTimestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > 300) {
    return false;
  }

  const secretBytes = decodeWebhookSecret(secret);
  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const expectedB64 = createHmac('sha256', secretBytes).update(signedContent).digest('base64');
  const expectedBuf = Buffer.from(expectedB64, 'utf8');

  // Header may contain multiple space-separated entries like "v1,<sig1> v1,<sig2>"
  const signatures = webhookSignature.split(/\s+/);
  for (const entry of signatures) {
    const [version, sig] = entry.split(',');
    if (version !== 'v1' || !sig) continue;
    const actualBuf = Buffer.from(sig, 'utf8');
    if (actualBuf.length === expectedBuf.length && timingSafeEqual(actualBuf, expectedBuf)) {
      return true;
    }
  }
  return false;
}

export function createCrosspointPaymentProvider(config: CrosspointConfig): PaymentProvider {
  const baseUrl =
    config.baseUrl ??
    (config.env === 'production'
      ? 'https://api.crosspoint.finance'
      : 'https://sandbox-api.crosspoint.finance');

  return {
    name: 'crosspoint',

    async initializeTransaction(input: InitializePaymentInput): Promise<InitializePaymentResult> {
      const res = await fetch(`${baseUrl}/v1/naira/checkouts`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: input.email,
          amount: input.amountKobo,
          callback_url: input.callbackUrl,
          metadata: input.metadata,
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new PaymentRequestError(res.status, text.slice(0, 500));
      }

      const data = (await res.json()) as CrosspointInitResponse;
      return {
        reference: data.reference,
        authorizationUrl: data.authorization_url,
        amountKobo: input.amountKobo,
        currency: 'NGN',
        provider: this.name,
      };
    },

    async verifyTransaction(reference: string): Promise<VerifyPaymentResult> {
      const res = await fetch(
        `${baseUrl}/v1/naira/checkouts/verify/${encodeURIComponent(reference)}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${config.apiKey}`,
          },
        }
      );

      if (!res.ok) {
        return {
          verified: false,
          reference,
          amountKobo: 0,
          currency: 'NGN',
        };
      }

      const data = (await res.json()) as CrosspointVerifyResponse;
      const verified = data.status === 'success' && data.amount >= PRO_PASS_PRICE_KOBO;

      return {
        verified,
        reference: data.reference ?? reference,
        amountKobo: data.amount ?? 0,
        currency: 'NGN',
        paidAt: data.paid_at,
        deckId: data.metadata?.deckId,
      };
    },

    verifyWebhook(rawBody: string, headers: WebhookHeaders): boolean {
      if (!config.webhookSecret) return false;
      return verifyStandardWebhookSignature(rawBody, headers, config.webhookSecret);
    },
  };
}
