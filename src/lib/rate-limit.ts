import { NextResponse } from 'next/server';
import { db, hasDatabase } from '@/lib/db';

/**
 * Rate limiting per client IP and route.
 * - With DATABASE_URL: fixed-window counters in Postgres, shared by every server instance
 *   (Vercel runs many, so in-memory counts alone would barely limit anything).
 * - Without it (local dev, tests): an in-memory sliding window.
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

/**
 * Postgres fixed window: one row per key and window, incremented atomically.
 * Returns seconds to wait if over the limit, otherwise 0.
 */
async function checkRateLimitDb(key: string, limit: Limit, now = Date.now()): Promise<number> {
  const windowStart = Math.floor(now / limit.windowMs) * limit.windowMs;
  const expiresAt = new Date(windowStart + limit.windowMs);
  const sql = await db();
  const rows = (await sql`
    insert into rate_limits (key, hits, expires_at)
    values (${`${key}:${windowStart}`}, 1, ${expiresAt.toISOString()})
    on conflict (key) do update set hits = rate_limits.hits + 1
    returning hits
  `) as { hits: number }[];
  // Now and then, clear out windows that have ended.
  if (Math.random() < 0.02) {
    await sql`delete from rate_limits where expires_at < now()`;
  }
  if ((rows[0]?.hits ?? 0) <= limit.max) return 0;
  return Math.max(1, Math.ceil((expiresAt.getTime() - now) / 1000));
}

/** Returns a 429 response if this client is over the limit for `bucket`, else null. */
export async function rateLimited(
  req: Request,
  bucket: keyof typeof LIMITS
): Promise<NextResponse | null> {
  const key = `${bucket}:${clientIp(req)}`;
  let wait: number;
  if (hasDatabase()) {
    try {
      wait = await checkRateLimitDb(key, LIMITS[bucket]);
    } catch (err) {
      // Never block real users because the limiter's database call failed.
      console.error('[rate-limit] database check failed:', err instanceof Error ? err.message : err);
      wait = checkRateLimit(key, LIMITS[bucket]);
    }
  } else {
    wait = checkRateLimit(key, LIMITS[bucket]);
  }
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
