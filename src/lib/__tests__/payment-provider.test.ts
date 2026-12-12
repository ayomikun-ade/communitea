import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPaymentProvider, PaymentsNotConfiguredError } from '@/lib/payments';

describe('getPaymentProvider', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function stub(env: Record<string, string>) {
    vi.stubEnv('CROSSPOINT_API_KEY', '');
    vi.stubEnv('CROSSPOINT_ACCESS_TOKEN', '');
    vi.stubEnv('ALLOW_MOCK_PAYMENTS', '');
    for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  }

  it('refuses to fall back to the sandbox provider in production', () => {
    stub({ NODE_ENV: 'production' });
    expect(() => getPaymentProvider()).toThrow(PaymentsNotConfiguredError);
  });

  it('uses the sandbox provider in development when no key is set', () => {
    stub({ NODE_ENV: 'development' });
    expect(getPaymentProvider().name).toBe('mock-ngn-sandbox');
  });

  it('allows the sandbox in production only when explicitly opted in', () => {
    stub({ NODE_ENV: 'production', ALLOW_MOCK_PAYMENTS: 'true' });
    expect(getPaymentProvider().name).toBe('mock-ngn-sandbox');
  });

  it('uses Crosspoint whenever a key is configured', () => {
    stub({ NODE_ENV: 'production', CROSSPOINT_API_KEY: '  "cxp_oat_example"  ' });
    expect(getPaymentProvider().name).toBe('crosspoint');
  });
});

describe('Crosspoint checkout refusals', () => {
  afterEach(() => vi.unstubAllGlobals());

  const init = async (status: number) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"message":"invalid email"}', { status }))
    );
    const { createCrosspointPaymentProvider } = await import('@/lib/payments/crosspoint');
    return createCrosspointPaymentProvider({ apiKey: 'test' }).initializeTransaction({
      email: 'blahblah@gmail.cm',
      amountKobo: 100_000,
      callbackUrl: 'http://localhost/studio',
    });
  };

  it('marks a refused email as something the buyer can fix', async () => {
    const { PaymentRequestError } = await import('@/lib/payments/types');
    const err = await init(422).catch((e) => e);
    expect(err).toBeInstanceOf(PaymentRequestError);
    expect(err.isBuyerError).toBe(true);
  });

  it('does not blame the buyer for a bad API key or an outage', async () => {
    expect((await init(401).catch((e) => e)).isBuyerError).toBe(false);
    expect((await init(503).catch((e) => e)).isBuyerError).toBe(false);
  });
});
