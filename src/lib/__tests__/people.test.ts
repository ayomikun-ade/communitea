import { describe, expect, it } from 'vitest';
import { parseWhatsAppChat } from '@/lib/parsers/whatsapp';
import { isPhoneName, resolveNames, summarizePeople } from '@/lib/people/names';
import { peopleInDeck, renamePeople, renameProblem } from '@/lib/people/rename';
import { buildDeckFromWhatsAppText } from '@/lib/pipeline/build-deck';

const CHAT = [
  '[01/06/2026, 10:00:00] Ade: morning all',
  '[01/06/2026, 10:01:00] Bisi: Ade you dey?',
  '[01/06/2026, 10:02:00] Ade: yes o',
  '[01/06/2026, 10:03:00] +234 803 123 4567: hello from a new number',
  '[01/06/2026, 10:04:00] Tolu: me',
  '[01/06/2026, 10:05:00] Bisi: lol',
  '[01/06/2026, 10:06:00] Tolu: Adebayo is my cousin',
  '[02/06/2026, 11:00:00] You changed the group name from "Old" to "Squad"',
  '[02/06/2026, 11:01:00] Ade: nice name',
  '[02/06/2026, 11:02:00] Ade Mobile: testing my other phone',
].join('\n');

describe('summarizePeople', () => {
  it('spots phone numbers', () => {
    expect(isPhoneName('+234 803 123 4567')).toBe(true);
    expect(isPhoneName('‪+44 7700 900123‬')).toBe(true);
    expect(isPhoneName('Ade')).toBe(false);
    expect(isPhoneName('2024')).toBe(false);
  });

  it('lists senders busiest first, adds "You", and labels phone numbers', () => {
    const people = summarizePeople(parseWhatsAppChat(CHAT), true);
    expect(people[0]).toMatchObject({ raw: 'Ade', messages: 3 });
    const you = people.find((p) => p.isYou);
    expect(you).toMatchObject({ raw: 'You', messages: 0 });
    const phone = people.find((p) => p.isPhone);
    expect(phone?.label).toBe('Member 1');
    expect(summarizePeople(parseWhatsAppChat(CHAT), false).find((p) => p.isPhone)?.label).toBe(
      '+234 803 123 4567'
    );
  });

  it('resolveNames keeps only changes and falls back to labels', () => {
    const people = summarizePeople(parseWhatsAppChat(CHAT), true);
    expect(resolveNames(people, { Tolu: 'Tolu', You: 'Ade' })).toEqual({
      '+234 803 123 4567': 'Member 1',
      You: 'Ade',
    });
  });
});

describe('Who’s who names in the pipeline', () => {
  it('merges two raw names given the same name, and maps "You"', () => {
    const { deck } = buildDeckFromWhatsAppText({
      text: CHAT,
      names: { 'Ade Mobile': 'Ade', You: 'Ade', Bisi: 'Bisola' },
    });
    const names = deck.leaderboard.map((m) => m.name);
    expect(names).not.toContain('Ade Mobile');
    expect(names).not.toContain('Bisi');
    expect(names).toContain('Bisola');
    expect(deck.leaderboard.find((m) => m.name === 'Ade')?.messages).toBe(4);
    expect(deck.renames.map((r) => r.actor)).toEqual(['Ade']);
  });

  it('returns the people list for the Who’s who screen', () => {
    const { people } = buildDeckFromWhatsAppText({ text: CHAT });
    expect(people.map((p) => p.raw)).toContain('You');
  });
});

describe('renamePeople (studio editor)', () => {
  const build = () => buildDeckFromWhatsAppText({ text: CHAT });

  it('renames whole words only, everywhere, and can swap two names', () => {
    const { deck, slices } = build();
    const out = renamePeople(deck, slices, { Ade: 'Bisi', Bisi: 'Ade' });
    const before = deck.leaderboard.map((m) => [m.name, m.messages]);
    const after = new Map(out.deck.leaderboard.map((m) => [m.name, m.messages]));
    for (const [name, count] of before) {
      const swapped = name === 'Ade' ? 'Bisi' : name === 'Bisi' ? 'Ade' : name;
      expect(after.get(swapped as string)).toBe(count);
    }
    const texts = out.slices!.stratifiedSamples.map((m) => m.text);
    expect(texts.some((t) => t.includes('Adebayo is my cousin'))).toBe(true);
    if (texts.some((t) => t.startsWith('Ade you dey'))) {
      expect(texts).toContain('Bisi you dey?');
    }
  });

  it('only renames "You" in name fields, never in sentences', () => {
    const { deck, slices } = build();
    const withSentence = {
      ...deck,
      narrative: { ...deck.narrative, tagline: 'You lot never sleep' },
    };
    const out = renamePeople(withSentence, slices, { You: 'Kemi' });
    expect(out.deck.narrative.tagline).toBe('You lot never sleep');
    expect(out.deck.renames.map((r) => r.actor)).toEqual(['Kemi']);
  });

  it('refuses empty names and merges', () => {
    const { deck } = build();
    expect(peopleInDeck(deck)).toContain('You');
    expect(renameProblem(deck, { Ade: ' ' })).toMatch(/empty/);
    expect(renameProblem(deck, { Bisi: 'ade' })).toMatch(/Who’s who/);
    expect(renameProblem(deck, { Bisi: 'Bisola' })).toBeNull();
  });
});

describe('renamePeople keeps longer names intact', () => {
  it('renaming "Ade" leaves "Ade Mobile" alone', () => {
    const { deck, slices } = buildDeckFromWhatsAppText({ text: CHAT });
    const out = renamePeople(deck, slices, { Ade: 'Adeola' });
    const names = out.deck.leaderboard.map((m) => m.name);
    expect(names).toContain('Ade Mobile');
    expect(names).toContain('Adeola');
    const texts = out.slices!.stratifiedSamples.map((m) => m.sender);
    expect(texts).not.toContain('Adeola Mobile');
  });
});
