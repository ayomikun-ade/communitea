import { describe, expect, it } from 'vitest';
import { DEMO_DECKS, getDemoDeck } from '@/lib/demo/demos';
import { buildQuiz, hourLabel, MAX_QUESTIONS, scoreTitle } from '@/lib/quiz/generate';
import { buildDeckFromWhatsAppText } from '@/lib/pipeline/build-deck';

describe('buildQuiz', () => {
  const deck = getDemoDeck(Object.keys(DEMO_DECKS)[0])!;

  it('makes valid questions: unique options, a real answer, nothing repeated', () => {
    const quiz = buildQuiz(deck);
    expect(quiz.length).toBeGreaterThanOrEqual(3);
    expect(quiz.length).toBeLessThanOrEqual(MAX_QUESTIONS);
    for (const q of quiz) {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.options.length).toBeLessThanOrEqual(4);
      expect(new Set(q.options.map((o) => o.toLowerCase())).size).toBe(q.options.length);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
    }
    expect(new Set(quiz.map((q) => q.id)).size).toBe(quiz.length);
  });

  it('is the same for everyone who opens the same link', () => {
    expect(buildQuiz(deck)).toEqual(buildQuiz(structuredClone(deck)));
  });

  it('answers match the story', () => {
    const quiz = buildQuiz(deck);
    const top = quiz.find((q) => q.kind === 'topTalker');
    if (top) expect(top.options[top.answer]).toBe(deck.leaderboard[0].name);
    for (const q of quiz.filter((x) => x.kind === 'quote')) {
      const author = q.options[q.answer];
      const known = [
        ...deck.narrative.quotes.map((x) => [x.author, x.text]),
        ...deck.narrative.dossiers.map((d) => [d.name, d.quote ?? '']),
      ];
      expect(known.some(([a, t]) => a === author && t.startsWith(q.quote!.replace(/…$/, '')))).toBe(
        true
      );
    }
  });

  it('never asks about "You" and copes with a two-person chat', () => {
    const text = [
      '[01/06/2026, 10:00:00] Ade: hi',
      '[01/06/2026, 10:01:00] Bisi: hey',
      '[01/06/2026, 10:02:00] Ade: how far',
      '[02/06/2026, 11:00:00] You changed the group name from "Old" to "Two"',
    ].join('\n');
    const { deck: small } = buildDeckFromWhatsAppText({ text });
    for (const q of buildQuiz(small)) {
      expect(q.options).not.toContain('You');
      expect(q.options.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('formats hours and score titles', () => {
    expect(hourLabel(0)).toBe('12 AM');
    expect(hourLabel(13)).toBe('1 PM');
    expect(scoreTitle(7, 7)).toMatch(/Founding/);
    expect(scoreTitle(0, 7)).toMatch(/notifications/);
  });
});

describe('buildQuiz has no emoji', () => {
  it('strips emoji from prompts, quotes, options and reveals', () => {
    const emoji = /\p{Extended_Pictographic}/u;
    for (const deck of Object.values(DEMO_DECKS)) {
      for (const q of buildQuiz(deck)) {
        const all = [q.prompt, q.quote ?? '', q.reveal, ...q.options].join(' ');
        expect(all).not.toMatch(emoji);
      }
    }
  });
});
