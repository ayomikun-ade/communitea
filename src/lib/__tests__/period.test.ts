import { describe, expect, it } from 'vitest';
import { parseWhatsAppChat } from '@/lib/parsers/whatsapp';
import { filterByPeriod, periodOptions } from '@/lib/pipeline/period';
import { buildDeckFromWhatsAppText } from '@/lib/pipeline/build-deck';
import { chatFingerprint } from '@/lib/pro/fingerprint';

/** `n` messages a day from Ade and Bisi, on each of the given ISO dates. */
function chat(dates: string[], n = 2): string {
  const lines: string[] = [];
  for (const iso of dates) {
    const [y, m, d] = iso.split('-');
    for (let i = 0; i < n; i++) {
      lines.push(`[${d}/${m}/${y}, 1${i % 10}:00:00] ${i % 2 ? 'Bisi' : 'Ade'}: message ${i}`);
    }
  }
  return lines.join('\n');
}

const days = (year: number, months: number[]) =>
  months.flatMap((m) =>
    [3, 13, 23].map((d) => `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
  );

// Mar 2024 → Nov 2026: three calendar years, longer than 12 months.
const LONG = chat(
  [...days(2024, [3, 6, 9]), ...days(2025, [1, 4, 8, 12]), ...days(2026, [2, 5, 9, 11])],
  4
);

describe('periodOptions', () => {
  it('offers all time, the last two years and the last 12 months for a long chat', () => {
    const opts = periodOptions(parseWhatsAppChat(LONG));
    expect(opts.map((o) => o.id)).toEqual(['all', 'y2026', 'y2025', '12m']);
    expect(opts[0].messages).toBeGreaterThan(opts[1].messages);
    expect(opts.find((o) => o.id === 'y2026')?.label).toBe('2026');
  });

  it('offers nothing extra when the whole chat is in one year', () => {
    const opts = periodOptions(parseWhatsAppChat(chat(days(2026, [1, 4, 7]), 4)));
    expect(opts.map((o) => o.id)).toEqual(['all']);
  });

  it('skips a year too quiet to recap', () => {
    // 2027 has just 2 messages: in January, last year is the useful choice.
    const text = chat(days(2026, [2, 6, 10]), 4) + '\n' + chat(['2027-01-02'], 2);
    const ids = periodOptions(parseWhatsAppChat(text)).map((o) => o.id);
    expect(ids).toContain('y2026');
    expect(ids).not.toContain('y2027');
  });
});

describe('filterByPeriod', () => {
  it('keeps only messages and renames inside the year', () => {
    const text = LONG + '\n[05/06/2025, 10:00:00] Ade changed the group name from "Old" to "Mid"';
    const parsed = parseWhatsAppChat(text);
    const y2026 = filterByPeriod(parsed, 'y2026');
    expect(y2026.messages.every((m) => m.isoDate.startsWith('2026'))).toBe(true);
    expect(y2026.renames).toHaveLength(0);
    expect(filterByPeriod(parsed, 'y2025').renames).toHaveLength(1);
    expect(filterByPeriod(parsed, 'all')).toBe(parsed);
  });
});

describe('a period recap', () => {
  it('covers only that year, and keeps the whole chat’s Pro Pass key', () => {
    const all = buildDeckFromWhatsAppText({ text: LONG });
    const y2026 = buildDeckFromWhatsAppText({ text: LONG, period: 'y2026' });
    expect(y2026.deck.telemetry.totalMessages).toBeLessThan(all.deck.telemetry.totalMessages);
    expect(y2026.deck.meta.dateRange.start.startsWith('2026')).toBe(true);
    expect(y2026.deck.meta.period).toEqual({ id: 'y2026', label: '2026' });
    expect(all.deck.meta.period).toBeUndefined();
    expect(chatFingerprint(y2026.deck.telemetry)).toBe(chatFingerprint(all.deck.telemetry));
  });

  it('gives an all-time deck the same fingerprint as before chat keys existed', () => {
    const { deck } = buildDeckFromWhatsAppText({ text: LONG });
    const { chatKey, ...legacy } = deck.telemetry;
    expect(chatKey).toBe(chatFingerprint(legacy));
  });

  it('lists who was active in each period', () => {
    const text = LONG + '\n' + chat(['2024-04-01'], 1).replace('Ade', 'Kola');
    const r = buildDeckFromWhatsAppText({ text });
    expect(r.peopleByPeriod.all.map((p) => p.raw)).toContain('Kola');
    expect(r.peopleByPeriod.y2026.map((p) => p.raw)).not.toContain('Kola');
  });
});
