import { createHash, randomBytes } from 'node:crypto';
import type { DeckTTL } from './types';

/** Helpers shared by the file and Postgres deck stores. */

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function computeExpiresAt(ttl: DeckTTL): string | null {
  if (ttl === 'never') return null;
  const days = ttl === '7d' ? 7 : 30;
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

export function sanitizeId(id: string): string | null {
  return /^[a-zA-Z0-9_-]{4,32}$/.test(id) ? id : null;
}

export function newDeckId(): string {
  return randomBytes(6).toString('base64url');
}

export function newDeleteToken(): string {
  return randomBytes(18).toString('base64url');
}
