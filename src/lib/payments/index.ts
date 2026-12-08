import { createCrosspointPaymentProvider } from './crosspoint';
import { paymentProvider as mockNgnPaymentProvider } from './mock-ngn';
import type { PaymentProvider } from './types';

/**
 * Thrown in production when no real payment provider is configured. The sandbox provider
 * approves every checkout, so it must never stand in for Crosspoint on a live site.
 */
export class PaymentsNotConfiguredError extends Error {
  constructor() {
    super(
      'Payments are not configured: set CROSSPOINT_API_KEY. (The sandbox provider is disabled in production; set ALLOW_MOCK_PAYMENTS=true only for a throwaway test deploy.)'
    );
    this.name = 'PaymentsNotConfiguredError';
  }
}

export function getPaymentProvider(): PaymentProvider {
  // Strip whitespace / stray quotes that commonly sneak into .env values.
  const apiKey = (process.env.CROSSPOINT_API_KEY ?? process.env.CROSSPOINT_ACCESS_TOKEN)
    ?.trim()
    .replace(/^['"]|['"]$/g, '');
  if (apiKey) {
    // Tokens only work on the host they were created for. New sandbox tokens are
    // prefixed cxp_test_; older sandbox tokens use cxp_oat_ like live ones.
    const configuredEnv = process.env.CROSSPOINT_ENV?.trim().toLowerCase();
    const env: 'sandbox' | 'production' = apiKey.startsWith('cxp_test_')
      ? 'sandbox'
      : configuredEnv === 'production'
        ? 'production'
        : 'sandbox';
    return createCrosspointPaymentProvider({
      apiKey,
      webhookSecret: process.env.CROSSPOINT_WEBHOOK_SECRET?.trim(),
      env,
      baseUrl: process.env.CROSSPOINT_API_BASE_URL,
    });
  }
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_MOCK_PAYMENTS !== 'true') {
    throw new PaymentsNotConfiguredError();
  }
  return mockNgnPaymentProvider;
}

export const PAYMENTS_UNAVAILABLE = { error: 'Payments are not available right now. Please try again later.' };
