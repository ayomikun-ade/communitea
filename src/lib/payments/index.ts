import { createCrosspointPaymentProvider } from './crosspoint';
import { paymentProvider as mockNgnPaymentProvider } from './mock-ngn';
import type { PaymentProvider } from './types';

export function getPaymentProvider(): PaymentProvider {
  const apiKey = process.env.CROSSPOINT_API_KEY;
  if (apiKey) {
    return createCrosspointPaymentProvider({
      apiKey,
      webhookSecret: process.env.CROSSPOINT_WEBHOOK_SECRET,
      env: process.env.CROSSPOINT_ENV === 'production' ? 'production' : 'sandbox',
      baseUrl: process.env.CROSSPOINT_API_BASE_URL,
    });
  }
  return mockNgnPaymentProvider;
}
