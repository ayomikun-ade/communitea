import { describe, expect, it } from 'vitest';
import { computeAnalytics } from '@/lib/analytics/engine';
import { parseWhatsAppChat } from '@/lib/parsers/whatsapp';

describe('computeAnalytics', () => {
  it('computes telemetry, leaderboard, 5-minute duos, emojis, and lexicon accurately', () => {
    const sample = [
      '20/06/2026, 22:00 - Simi: omo wahala 😭😭',
      '20/06/2026, 22:02 - Bayo: omo see wahala 💀',
      '20/06/2026, 22:04 - Simi: sticker omitted',
      '20/06/2026, 22:15 - Dami: <Media omitted>',
      '21/06/2026, 09:00 - Simi: morning vibes',
    ].join('\n');

    const parsed = parseWhatsAppChat(sample);
    const analytics = computeAnalytics(parsed);

    expect(analytics.telemetry.totalMessages).toBe(5);
    expect(analytics.telemetry.totalStickers).toBe(1);
    expect(analytics.telemetry.totalMedia).toBe(2);
    expect(analytics.telemetry.activeDays).toBe(2);
    expect(analytics.telemetry.loudestDay.date).toBe('2026-06-20');
    expect(analytics.telemetry.loudestDay.count).toBe(4);
    expect(analytics.telemetry.loudestHour).toEqual({
      date: '2026-06-20',
      hour: '22:00',
      count: 4,
    });
    // 22:15 -> 09:00 next day is the biggest gap, broken by Simi.
    expect(analytics.telemetry.longestSilence).toEqual({
      hours: 10.8,
      from: '2026-06-20',
      to: '2026-06-21',
      brokenBy: 'Simi',
    });

    expect(analytics.leaderboard[0].name).toBe('Simi');
    expect(analytics.leaderboard[0].messages).toBe(3);

    // 22:00 Simi -> 22:02 Bayo (1), 22:02 Bayo -> 22:04 Simi (2). 22:15 Dami is > 5m after 22:04.
    // Duo names are stored in alphabetical order.
    expect(analytics.duos[0]).toEqual({
      a: 'Bayo',
      b: 'Simi',
      interactions: 2,
    });

    expect(analytics.lexicon.topEmojis[0]).toEqual({ emoji: '😭', count: 2 });
    expect(analytics.lexicon.topWords.map((w) => w.word)).toContain('omo');
    expect(analytics.lexicon.topWords.map((w) => w.word)).toContain('wahala');
    expect(analytics.slices.loudestDaysSnippets.length).toBeGreaterThan(0);
  });
});
