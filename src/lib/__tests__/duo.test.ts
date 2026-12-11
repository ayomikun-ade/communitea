import { describe, expect, it } from 'vitest';
import { parseWhatsAppChat } from '@/lib/parsers/whatsapp';
import { computeAnalytics } from '@/lib/analytics/engine';
import { buildDeckFromWhatsAppText } from '@/lib/pipeline/build-deck';
import { deckTitle, detectChatKind, isDuoDeck } from '@/lib/deck/kind';
import { storySlides } from '@/components/studio/slides';
import { renamePeople } from '@/lib/people/rename';
import { groundNarrative } from '@/lib/narrative/ai-provider';
import { sanitizeDeckForDisplay } from '@/lib/text/emoji';
import type { NarrativeInput } from '@/lib/narrative/types';

// Tolu starts both conversations, double-texts once (40 min later), and texts at 2am.
// Kemi replies after 2 and 4 minutes.
const DM = [
  '[01/06/2026, 09:00:00] Tolu: you up?',
  '[01/06/2026, 09:02:00] Kemi: yes o',
  '[01/06/2026, 09:03:00] Tolu: abeg send the pics',
  '[01/06/2026, 09:43:00] Tolu: hello??',
  '[01/06/2026, 09:47:00] Kemi: sorry, sending now',
  '[02/06/2026, 02:00:00] Tolu: cannot sleep',
  '[02/06/2026, 02:05:00] Tolu: are you awake',
].join('\n');

const lots = (base: string, n: number) =>
  Array.from({ length: n }, () => base.split('\n'))
    .flat()
    .join('\n');

describe('detectChatKind', () => {
  const parsed = parseWhatsAppChat(DM);

  it('spots a one-to-one chat', () => {
    expect(detectChatKind(parsed, 'WhatsApp Chat with Kemi.txt')).toBe('duo');
    // A renamed file tells us nothing, so the chat itself decides.
    expect(detectChatKind(parsed, 'my export (1).txt')).toBe('duo');
    expect(detectChatKind(parsed)).toBe('duo');
  });

  it('keeps two-person groups as groups', () => {
    // Named after a group, not one of the two people.
    expect(detectChatKind(parsed, 'WhatsApp Chat with Family.txt')).toBe('group');
    const created = parseWhatsAppChat(`[01/06/2026, 08:00:00] Tolu created group "Us"\n${DM}`);
    expect(detectChatKind(created)).toBe('group');
    const added = parseWhatsAppChat(`[01/06/2026, 08:00:00] Tolu added Kemi\n${DM}`);
    expect(detectChatKind(added)).toBe('group');
  });

  it('needs exactly two people', () => {
    const three = parseWhatsAppChat(`${DM}\n[03/06/2026, 10:00:00] Bisi: hi`);
    expect(detectChatKind(three)).toBe('group');
  });
});

describe('head-to-head stats', () => {
  it('counts starts, reply time, double texts and late nights', () => {
    const { leaderboard } = computeAnalytics(parseWhatsAppChat(DM));
    const tolu = leaderboard.find((m) => m.name === 'Tolu')!;
    const kemi = leaderboard.find((m) => m.name === 'Kemi')!;
    expect(tolu).toMatchObject({ starts: 2, doubleTexts: 1, night: 2 });
    expect(kemi).toMatchObject({ starts: 0, doubleTexts: 0, night: 0, replyMins: 3 });
    expect(tolu.replyMins).toBe(1);
  });
});

describe('one-to-one story', () => {
  const build = (fileName = 'WhatsApp Chat with Kemi.txt') =>
    buildDeckFromWhatsAppText({ text: lots(DM, 6), fileName }).deck;

  it('is titled with both names and swaps group slides for head to head', () => {
    const deck = build();
    expect(deck.meta.kind).toBe('duo');
    expect(isDuoDeck(deck)).toBe(true);
    expect(deckTitle(deck)).toBe('Tolu & Kemi');
    const slides = storySlides(deck);
    expect(slides).toContain('versus');
    for (const gone of ['leaderboard', 'mvp', 'duos', 'awardsMore']) {
      expect(slides).not.toContain(gone);
    }
  });

  it('gives each award to one person, with pair-sized ranks', () => {
    const { narrative } = build();
    expect(narrative.awards.length).toBeGreaterThan(0);
    expect(narrative.awards.every((a) => !a.winner.includes('&'))).toBe(true);
    expect(narrative.awards.map((a) => a.award)).toContain('Texts First');
    expect(narrative.tagline).toContain('Tolu and Kemi');
  });

  it('follows renames in the title', () => {
    const deck = build();
    const renamed = renamePeople(deck, undefined, { Kemi: 'Kems' }).deck;
    expect(deckTitle(renamed)).toBe('Tolu & Kems');
  });

  it('leaves groups alone', () => {
    const group = buildDeckFromWhatsAppText({
      text: `${lots(DM, 6)}\n[03/06/2026, 10:00:00] Bisi: hi`,
      fileName: 'WhatsApp Chat with Squad.txt',
    }).deck;
    expect(group.meta.kind).toBeUndefined();
    expect(deckTitle(group)).toBe('Squad');
    expect(storySlides(group)).not.toContain('versus');
    expect(storySlides(group)).toContain('leaderboard');
  });
});

describe('choosing the chat type in Who’s who', () => {
  it('can switch a two-person chat either way', () => {
    const asGroup = buildDeckFromWhatsAppText({
      text: lots(DM, 6),
      fileName: 'WhatsApp Chat with Kemi.txt',
      kind: 'group',
    });
    expect(asGroup.twoPeople).toBe(true);
    expect(asGroup.deck.meta.kind).toBeUndefined();
    expect(storySlides(asGroup.deck)).toContain('leaderboard');

    const asDuo = buildDeckFromWhatsAppText({
      text: lots(DM, 6),
      fileName: 'WhatsApp Chat with Family.txt',
      kind: 'duo',
    }).deck;
    expect(asDuo.meta.kind).toBe('duo');
    expect(deckTitle(asDuo)).toBe('Tolu & Kemi');
  });

  it('ignores the choice when more than two people talk', () => {
    const r = buildDeckFromWhatsAppText({
      text: `${lots(DM, 6)}
[03/06/2026, 10:00:00] Bisi: hi`,
      kind: 'duo',
    });
    expect(r.twoPeople).toBe(false);
    expect(r.deck.meta.kind).toBeUndefined();
  });
});

describe('AI story for a one-to-one chat', () => {
  const deck = buildDeckFromWhatsAppText({
    text: lots(DM, 6),
    fileName: 'WhatsApp Chat with Kemi.txt',
  }).deck;
  const input = (kind?: 'duo'): NarrativeInput => ({
    groupName: deckTitle(deck),
    telemetry: deck.telemetry,
    leaderboard: deck.leaderboard,
    duos: deck.duos,
    lexicon: deck.lexicon,
    roastLevel: 'unhinged',
    kind,
    slices: {
      loudestDaysSnippets: [],
      loudestHoursSnippets: [],
      renames: [],
      polls: [],
      stratifiedSamples: [],
      longestMessages: [],
    },
  });
  const ai = {
    ...deck.narrative,
    awards: [
      { award: 'Texts First', emoji: 'x', winner: 'Tolu', reason: 'Always.' },
      { award: 'Best Duo', emoji: 'x', winner: 'Tolu & Kemi', reason: 'Both.' },
    ],
    story: { versus: [{ id: 'first' as const, line: 'Tolu never waits 🙂' }] },
  };

  it('keeps single-winner awards and the verdicts', () => {
    const out = groundNarrative(ai, input('duo'));
    expect(out.awards.map((a) => a.winner)).toEqual(['Tolu']);
    expect(out.story?.versus).toHaveLength(1);
    const shown = sanitizeDeckForDisplay({ ...deck, narrative: out });
    expect(shown.narrative.story?.versus?.[0].line).toBe('Tolu never waits');
  });

  it('drops verdicts from group stories', () => {
    expect(groundNarrative(ai, input()).story?.versus).toBeUndefined();
  });
});

describe('Fastest Thumbs (groups)', () => {
  // Ade posts; Bisi answers in 1 minute, Tolu in 10. Each round is 2 hours apart.
  const round = (i: number) => {
    const t = new Date(Date.UTC(2026, 5, 1, 0, 0) + i * 2 * 3_600_000);
    const at = (mins: number) => {
      const d = new Date(t.getTime() + mins * 60_000);
      const p = (n: number) => String(n).padStart(2, '0');
      return `[${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}, ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00]`;
    };
    return [`${at(0)} Ade: news?`, `${at(1)} Bisi: yes o`, `${at(11)} Tolu: I dey`];
  };
  const text = (rounds: number) =>
    Array.from({ length: rounds }, (_, i) => round(i))
      .flat()
      .join('\n');

  it('goes to the quickest replier with a real share of the chat', () => {
    const { narrative } = buildDeckFromWhatsAppText({ text: text(30) }).deck;
    const award = narrative.awards.find((a) => a.award === 'Fastest Thumbs');
    expect(award?.winner).toBe('Bisi');
    expect(award?.reason).toContain('Next fastest: ');
    // Shown on the first awards slide, right after the MVP.
    expect(narrative.awards.indexOf(award!)).toBe(1);
  });

  it('is skipped when too few people talk enough', () => {
    const { narrative } = buildDeckFromWhatsAppText({ text: text(5) }).deck;
    expect(narrative.awards.some((a) => a.award === 'Fastest Thumbs')).toBe(false);
  });
});
