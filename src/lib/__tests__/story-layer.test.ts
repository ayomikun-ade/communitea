import { describe, expect, it } from 'vitest';
import { getDemoDeck } from '@/lib/demo/demos';
import { groundNarrative } from '@/lib/narrative/ai-provider';
import type { NarrativeInput } from '@/lib/narrative/types';
import { DeckNarrativeSchema } from '@/lib/schema/deck';

const deck = getDemoDeck('gossip-zone')!;

const input: NarrativeInput = {
  groupName: deck.meta.groupName,
  telemetry: {
    ...deck.telemetry,
    topDays: [
      { date: '2026-10-14', count: 318 },
      { date: '2026-06-20', count: 290 },
    ],
  },
  leaderboard: deck.leaderboard,
  duos: deck.duos,
  lexicon: deck.lexicon,
  roastLevel: 'unhinged',
  slices: {
    loudestDaysSnippets: [
      { date: '2026-10-14', sender: 'truella.', text: 'nobody move, I have screenshots from the standup' },
    ],
    loudestHoursSnippets: [],
    renames: [],
    polls: [],
    stratifiedSamples: [{ date: '2026-06-20', sender: 'Dami', text: 'we are not pushing to main on a Friday' }],
    longestMessages: [],
  },
};

describe('story layer schema', () => {
  it('keeps a valid narrative when the story part is malformed', () => {
    const parsed = DeckNarrativeSchema.parse({ ...deck.narrative, story: 'not an object' });
    expect(parsed.story).toBeUndefined();
    expect(parsed.awards.length).toBe(deck.narrative.awards.length);
  });

  it('drops only the bad story fields and keeps the good ones', () => {
    const parsed = DeckNarrativeSchema.parse({
      ...deck.narrative,
      story: {
        captions: { months: 'October was the screenshot war', clock: 42 },
        loudestDays: 'nope',
        mvp: { name: 'truella.', headline: 'Carried the chat.' },
      },
    });
    expect(parsed.story?.captions?.months).toBe('October was the screenshot war');
    expect(parsed.story?.captions?.clock).toBeUndefined();
    expect(parsed.story?.loudestDays).toBeUndefined();
    expect(parsed.story?.mvp?.name).toBe('truella.');
  });
});

describe('groundNarrative', () => {
  const narrative = DeckNarrativeSchema.parse({
    ...deck.narrative,
    quotes: [
      { author: 'truella.', text: 'Nobody move, I have screenshots!' }, // real (punctuation differs)
      { author: 'Vixs', text: 'nobody move, I have screenshots' }, // real words, wrong person
      { author: 'Dami', text: 'I invented this line' }, // never said
    ],
    dossiers: [
      { name: 'Dami', archetype: 'Essay Menace', badge: 'TL;DR', bio: '...', quote: 'not pushing to main on a Friday' },
      { name: 'Kola', archetype: 'Night Owl', badge: '2AM', bio: '...', quote: 'made up line' },
    ],
    story: {
      loudestDays: [
        { date: '2026-10-14', title: 'Screenshot war', summary: '...' },
        { date: '2026-01-01', title: 'Invented day', summary: '...' },
      ],
      mvp: { name: 'Someone Random', headline: '...' },
      duoNicknames: [
        { a: 'Vixs', b: 'truella.', nickname: 'Mutual enablers' },
        { a: 'Ghost', b: 'truella.', nickname: 'Not real' },
      ],
    },
  });

  const grounded = groundNarrative(narrative, input);

  it('keeps only quotes the author actually sent', () => {
    expect(grounded.quotes.map((q) => q.author)).toEqual(['truella.']);
    expect(grounded.dossiers.find((d) => d.name === 'Dami')?.quote).toBeTruthy();
    expect(grounded.dossiers.find((d) => d.name === 'Kola')?.quote).toBeUndefined();
  });

  it('keeps only real top days, real MVPs and real duos', () => {
    expect(grounded.story?.loudestDays?.map((d) => d.date)).toEqual(['2026-10-14']);
    expect(grounded.story?.mvp).toBeUndefined();
    expect(grounded.story?.duoNicknames?.map((d) => d.nickname)).toEqual(['Mutual enablers']);
  });
});
