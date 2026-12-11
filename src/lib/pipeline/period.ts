import type { ParseResult } from '@/lib/parsers/types';

/**
 * Which stretch of the chat a recap covers: the whole export, the last 12 months, or one
 * calendar year ("y2026"). Measured from the chat's own last message, not today's date,
 * so an export made in January can still give last year's recap.
 */
export type Period = 'all' | '12m' | `y${number}`;

export interface PeriodOption {
  id: Period;
  label: string;
  messages: number;
}

/** Earliest and latest message times (exports are usually in order, but don't rely on it). */
function extent(parsed: ParseResult): { first: Date; last: Date } {
  let first = parsed.messages[0].timestamp;
  let last = first;
  for (const m of parsed.messages) {
    if (m.timestamp < first) first = m.timestamp;
    if (m.timestamp > last) last = m.timestamp;
  }
  return { first, last };
}

/** A period needs at least this many messages to be worth offering. */
const MIN_MESSAGES = 30;

function bounds(period: Period, last: Date): { from: Date; to: Date } | null {
  if (period === 'all') return null;
  if (period === '12m') {
    const from = new Date(last);
    from.setFullYear(from.getFullYear() - 1);
    return { from, to: new Date(8.64e15) };
  }
  const year = Number(period.slice(1));
  return { from: new Date(year, 0, 1), to: new Date(year + 1, 0, 1) };
}

/** The periods worth offering for this chat ("All time" first), with message counts. */
export function periodOptions(parsed: ParseResult): PeriodOption[] {
  const msgs = parsed.messages;
  const all: PeriodOption = { id: 'all', label: 'All time', messages: msgs.length };
  if (msgs.length === 0) return [all];
  const { first, last } = extent(parsed);

  const count = (p: Period) => {
    const b = bounds(p, last)!;
    let n = 0;
    for (const m of msgs) if (m.timestamp >= b.from && m.timestamp < b.to) n++;
    return n;
  };

  const out: PeriodOption[] = [all];
  const lastYear = last.getFullYear();
  // The latest calendar year, and the one before it (the useful one in January).
  for (const year of [lastYear, lastYear - 1]) {
    const id: Period = `y${year}`;
    const n = count(id);
    // Skip a year that is the whole chat anyway, or too quiet to recap.
    if (n >= MIN_MESSAGES && n < msgs.length) {
      out.push({ id, label: String(year), messages: n });
    }
  }
  const span = last.getTime() - first.getTime();
  if (span > 380 * 86400000) {
    const n = count('12m');
    if (n >= MIN_MESSAGES && !out.some((o) => o.messages === n)) {
      out.push({ id: '12m', label: 'Last 12 months', messages: n });
    }
  }
  return out;
}

/** The parsed chat cut down to one period. "all" returns it unchanged. */
export function filterByPeriod(parsed: ParseResult, period: Period): ParseResult {
  const msgs = parsed.messages;
  if (period === 'all' || msgs.length === 0) return parsed;
  const b = bounds(period, extent(parsed).last)!;
  const inside = (d: Date) => d >= b.from && d < b.to;
  const isoFrom = iso(b.from);
  const isoTo = iso(b.to);
  const insideIso = (d: string) => d >= isoFrom && d < isoTo;

  const systemEvents = parsed.systemEvents.filter((e) => inside(e.timestamp));
  const left = new Set(
    systemEvents
      .map((e) => (e.kind === 'leave' ? e.actor : e.kind === 'remove' ? e.target : undefined))
      .filter((n): n is string => !!n)
  );
  return {
    ...parsed,
    messages: msgs.filter((m) => inside(m.timestamp)),
    systemEvents,
    renames: parsed.renames.filter((r) => insideIso(r.date)),
    polls: parsed.polls.filter((p) => insideIso(p.date)),
    // Still gone at the end of the export, and they left during this period.
    departedMembers: parsed.departedMembers.filter((n) => left.has(n)),
  };
}

function iso(d: Date): string {
  if (d.getTime() > 8e15) return '9999-12-31';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
