import type { DeckTelemetry } from '@/lib/schema/deck';

/**
 * Stable ID for "this group chat export", computed from its stats (works on client and server).
 * A Pro Pass is bound to the first chat it is used with, so one payment covers one group.
 * Editing the group name or tagline, or picking a period, doesn't change it.
 */
export function chatFingerprint(
  t: Pick<DeckTelemetry, 'totalMessages' | 'activeDays' | 'monthly' | 'loudestDay'> &
    Partial<Pick<DeckTelemetry, 'chatKey'>>
): string {
  // A recap of one period carries the whole chat's key, so one pass covers every period.
  if (t.chatKey) return t.chatKey;
  const basis = [
    t.totalMessages,
    t.activeDays,
    t.loudestDay.date,
    t.monthly.map((m) => m.key).join(','),
  ].join('|');
  return fnv1a(basis, 0x811c9dc5) + fnv1a(basis, 0x01000193);
}

function fnv1a(input: string, seed: number): string {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
