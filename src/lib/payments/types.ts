export const PRO_PASS_PRICE_KOBO = 100_000; // ₦1,000

export function formatNaira(kobo: number): string {
  const naira = kobo / 100;
  return `₦${naira.toLocaleString('en-NG')}`;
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
