import { afterEach, describe, expect, it } from 'vitest';
import { checkRateLimit, clientIp, resetRateLimits } from '@/lib/rate-limit';

describe('rate limiter', () => {
  afterEach(() => resetRateLimits());

  it('allows up to the limit, then asks the client to wait until the window frees up', () => {
    const limit = { max: 3, windowMs: 60_000 };
    const t0 = 1_000_000;
    expect(checkRateLimit('k', limit, t0)).toBe(0);
    expect(checkRateLimit('k', limit, t0 + 1_000)).toBe(0);
    expect(checkRateLimit('k', limit, t0 + 2_000)).toBe(0);
    expect(checkRateLimit('k', limit, t0 + 3_000)).toBe(57); // oldest hit expires at t0 + 60s
    expect(checkRateLimit('k', limit, t0 + 60_001)).toBe(0); // first hit has slid out
  });

  it('keeps separate counts per key', () => {
    const limit = { max: 1, windowMs: 60_000 };
    expect(checkRateLimit('a', limit, 0)).toBe(0);
    expect(checkRateLimit('b', limit, 0)).toBe(0);
    expect(checkRateLimit('a', limit, 1)).toBeGreaterThan(0);
  });

  it('reads the client IP from proxy headers', () => {
    const req = new Request('http://x', { headers: { 'x-forwarded-for': '41.1.2.3, 10.0.0.1' } });
    expect(clientIp(req)).toBe('41.1.2.3');
  });
});
