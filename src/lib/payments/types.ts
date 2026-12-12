export const PRO_PASS_PRICE_KOBO = 100_000; // ₦1,000

export function formatNaira(kobo: number): string {
  const naira = kobo / 100;
  return `₦${naira.toLocaleString('en-NG')}`;
}

/**
 * The payment provider turned the checkout down (HTTP status kept). A 4xx other than
 * 401/403 means the buyer's details were refused, usually the email address.
 */
export class PaymentRequestError extends Error {
  constructor(
    readonly status: number,
    detail: string
  ) {
    super(`Payment provider refused the checkout (${status}): ${detail}`);
    this.name = 'PaymentRequestError';
  }

  /** The buyer can fix this (bad email etc.), as opposed to our keys or their outage. */
  get isBuyerError(): boolean {
    return this.status >= 400 && this.status < 500 && this.status !== 401 && this.status !== 403;
  }
}

export interface InitializePaymentInput {
  email: string;
  amountKobo: number;
  callbackUrl?: string;
  metadata?: {
    deckId?: string;
    product?: string;
  };
}

export interface InitializePaymentResult {
  reference: string;
  authorizationUrl: string;
  amountKobo: number;
  currency: 'NGN';
  provider: string;
}

export interface VerifyPaymentResult {
  verified: boolean;
  reference: string;
  amountKobo: number;
  currency: 'NGN';
  paidAt?: string;
  deckId?: string;
}

export interface WebhookHeaders {
  webhookId?: string | null;
  webhookTimestamp?: string | null;
  webhookSignature?: string | null;
  legacySignature?: string | null;
}

export interface PaymentProvider {
  readonly name: string;
  initializeTransaction(input: InitializePaymentInput): Promise<InitializePaymentResult>;
  verifyTransaction(reference: string): Promise<VerifyPaymentResult>;
  verifyWebhook(rawBody: string, headers: WebhookHeaders): boolean;
}
