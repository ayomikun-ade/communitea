import { NextResponse } from 'next/server';

/**
 * Small in-memory sliding-window rate limiter, keyed by client IP and route.
 * Good enough for a single server (e.g. one Render instance). With several instances
 * each keeps its own counts, so limits loosen proportionally; move to Redis/Upstash then.
 */

interface Limit {
  /** Max requests allowed in the window. */
  max: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

export const LIMITS = {
  checkout: { max: 10, windowMs: 10 * 60_000 },
  verify: { max: 30, windowMs: 10 * 60_000 },
  restore: { max: 10, windowMs: 10 * 60_000 },
  aiRoast: { max: 5, windowMs: 10 * 60_000 },
  publish: { max: 10, windowMs: 10 * 60_000 },
} satisfies Record<string, Limit>;

const hits = new Map<string, number[]>();
let lastSweep = Date.now();

/** Returns seconds to wait if the limit is exceeded, otherwise 0 (and records the hit). */
export function checkRateLimit(key: string, limit: Limit, now = Date.now()): number {
  // Occasionally drop keys whose hits have all expired, so the map can't grow forever.
  if (now - lastSweep > 60_000) {
    lastSweep = now;
    for (const [k, times] of hits) {
      if (times.every((t) => now - t >= limit.windowMs)) hits.delete(k);
    }
  }

  const recent = (hits.get(key) ?? []).filter((t) => now - t < limit.windowMs);
  if (recent.length >= limit.max) {
    hits.set(key, recent);
    return Math.max(1, Math.ceil((recent[0] + limit.windowMs - now) / 1000));
  }
  recent.push(now);
  hits.set(key, recent);
  return 0;
}

/** Best-effort client IP behind a proxy (Render, Vercel, Cloudflare all set these). */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') ?? req.headers.get('cf-connecting-ip') ?? 'unknown';
}

/** Returns a 429 response if this client is over the limit for `bucket`, else null. */
export function rateLimited(req: Request, bucket: keyof typeof LIMITS): NextResponse | null {
  const wait = checkRateLimit(`${bucket}:${clientIp(req)}`, LIMITS[bucket]);
  if (!wait) return null;
  return NextResponse.json(
    { error: 'Too many requests. Please wait a few minutes and try again.' },
    { status: 429, headers: { 'Retry-After': String(wait) } }
  );
}

/** Test helper. */
export function resetRateLimits(): void {
  hits.clear();
}
