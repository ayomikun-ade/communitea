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
