import type { DeckJSON } from '@/lib/schema/deck';
import { YOU } from '@/lib/people/names';
import { sanitizeDeckForDisplay } from '@/lib/text/emoji';

/**
 * "How well do you know the group?" questions, built from the finished story. Nothing here
 * calls an AI or reads raw messages: every answer is something the story already shows.
 * Seeded by the deck id, so everyone who opens the same link gets the same quiz.
 */

export type QuizKind =
  | 'quote'
  | 'topTalker'
  | 'award'
  | 'stickers'
  | 'hour'
  | 'weekday'
  | 'total'
  | 'renamer'
  | 'silence'
  | 'duo';

export interface QuizQuestion {
  id: string;
  kind: QuizKind;
  prompt: string;
  /** A quoted message to show above the options ("Who said it?"). */
  quote?: string;
  options: string[];
  answer: number;
  /** One line shown after answering. */
  reveal: string;
}

export const MAX_QUESTIONS = 7;

/** Small, fast, seedable PRNG (mulberry32). */
function rng(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function hourLabel(h: number): string {
  const suffix = h < 12 ? 'AM' : 'PM';
  const n = h % 12 === 0 ? 12 : h % 12;
  return `${n} ${suffix}`;
}

/** Up to 4 options: the answer plus distractors, shuffled. */
function makeOptions(
  answer: string,
  pool: string[],
  rand: () => number
): { options: string[]; answer: number } | null {
  const others = shuffle(
    [...new Set(pool)].filter((p) => p && p.toLowerCase() !== answer.toLowerCase()),
    rand
  ).slice(0, 3);
  if (others.length === 0) return null;
  const options = shuffle([answer, ...others], rand);
  return { options, answer: options.indexOf(answer) };
}

const FULL_DAY: Record<string, string> = {
  Sun: 'Sunday',
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
};
const dayName = (d: string) => FULL_DAY[d] ?? d;

const clip = (s: string, n = 140) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function buildQuiz(source: DeckJSON): QuizQuestion[] {
  // No emoji anywhere in the quiz: same clean copy the slides use.
  const deck = sanitizeDeckForDisplay(source);
  const rand = rng(deck.meta.id);
  const { telemetry, leaderboard, narrative } = deck;
  const people = leaderboard.map((m) => m.name).filter((n) => n !== YOU);
  const isPerson = (n: string | undefined): n is string => !!n && people.includes(n);
  const out: QuizQuestion[] = [];

  const add = (
    kind: QuizKind,
    prompt: string,
    answer: string,
    pool: string[],
    reveal: string,
    quote?: string
  ) => {
    const o = makeOptions(answer, pool, rand);
    if (o) out.push({ id: `${kind}-${out.length}`, kind, prompt, quote, reveal, ...o });
  };

  // Who said it? Quotes from the story, then dossier signature lines.
  const quotes = [
    ...narrative.quotes.map((q) => ({ author: q.author, text: q.text })),
    ...narrative.dossiers.filter((d) => d.quote).map((d) => ({ author: d.name, text: d.quote! })),
  ].filter((q) => isPerson(q.author) && q.text.trim().length >= 8);
  const seenQuote = new Set<string>();
  for (const q of shuffle(quotes, rand)) {
    if (seenQuote.has(q.text) || out.filter((x) => x.kind === 'quote').length >= 2) continue;
    seenQuote.add(q.text);
    add('quote', 'Who said it?', q.author, people, `That was ${q.author}.`, clip(q.text));
  }

  // The loudest member (skip ties).
  if (leaderboard.length >= 2 && leaderboard[0].messages > leaderboard[1].messages) {
    const top = leaderboard[0];
    if (isPerson(top.name)) {
      add(
        'topTalker',
        'Who sent the most messages?',
        top.name,
        people,
        `${top.name}, with ${top.messages.toLocaleString()} messages (${Math.round(top.pct)}% of the chat).`
      );
    }
  }

  // One award.
  const award = shuffle(
    narrative.awards.filter((a) => isPerson(a.winner)),
    rand
  )[0];
  if (award) {
    add(
      'award',
      `Who won “${award.award}”?`,
      award.winner,
      people,
      `${award.winner}. ${award.reason}`
    );
  }

  // Sticker champion (skip ties and sticker-free chats).
  const bySticker = [...leaderboard].sort((a, b) => b.stickers - a.stickers);
  if (
    bySticker.length >= 2 &&
    bySticker[0].stickers >= 3 &&
    bySticker[0].stickers > bySticker[1].stickers &&
    isPerson(bySticker[0].name)
  ) {
    add(
      'stickers',
      'Who sends the most stickers?',
      bySticker[0].name,
      people,
      `${bySticker[0].name}, with ${bySticker[0].stickers.toLocaleString()} stickers.`
    );
  }

  // Busiest hour: decoys at least 3 hours away so it isn't a coin toss between neighbours.
  const hourly = telemetry.hourly;
  if (hourly.some((v) => v > 0)) {
    const peak = hourly.indexOf(Math.max(...hourly));
    const dist = (a: number, b: number) => Math.min(Math.abs(a - b), 24 - Math.abs(a - b));
    const decoys = shuffle(
      Array.from({ length: 24 }, (_, h) => h).filter((h) => dist(h, peak) >= 3),
      rand
    );
    const picked: number[] = [];
    for (const h of decoys) {
      if (picked.every((p) => dist(p, h) >= 3)) picked.push(h);
      if (picked.length === 3) break;
    }
    add(
      'hour',
      'When is the chat busiest?',
      hourLabel(peak),
      picked.map(hourLabel),
      `${hourLabel(peak)}, with ${hourly[peak].toLocaleString()} messages sent in that hour.`
    );
  }

  // Busiest day of the week.
  const days = telemetry.dayOfWeek.filter((d) => d.count > 0);
  if (days.length >= 2) {
    const top = [...telemetry.dayOfWeek].sort((a, b) => b.count - a.count);
    if (top[0].count > top[1].count) {
      add(
        'weekday',
        'Which day does the chat go loudest?',
        dayName(top[0].day),
        telemetry.dayOfWeek.map((d) => dayName(d.day)),
        `${dayName(top[0].day)}, with ${top[0].count.toLocaleString()} messages.`
      );
    }
  }

  // Total messages: every option rounded the same way, so the real one doesn't stand out.
  const total = telemetry.totalMessages;
  if (total >= 20) {
    const round = (n: number) => {
      const step = n >= 10000 ? 500 : n >= 1000 ? 50 : 10;
      return Math.max(step, Math.round(n / step) * step);
    };
    const factors = shuffle([0.35, 0.55, 1.8, 2.6, 4], rand).slice(0, 3);
    const real = round(total);
    add(
      'total',
      'Roughly how many messages are in this chat?',
      `About ${real.toLocaleString()}`,
      factors
        .map((f) => round(total * f))
        .filter((n) => n !== real)
        .map((n) => `About ${n.toLocaleString()}`),
      `${total.toLocaleString()} messages over ${telemetry.activeDays} active days.`
    );
  }

  // Who renamed the group?
  const rename = shuffle(
    deck.renames.filter((r) => isPerson(r.actor)),
    rand
  )[0];
  if (rename) {
    add(
      'renamer',
      `Who renamed the group to “${clip(rename.to, 40)}”?`,
      rename.actor,
      people,
      `${rename.actor} did${rename.from ? `, changing it from “${clip(rename.from, 40)}”` : ''}.`
    );
  }

  // Who broke the longest silence?
  const silence = telemetry.longestSilence;
  if (silence && silence.hours >= 24 && isPerson(silence.brokenBy)) {
    const daysQuiet = Math.round(silence.hours / 24);
    add(
      'silence',
      `The chat once went quiet for ${daysQuiet} day${daysQuiet === 1 ? '' : 's'}. Who broke the silence?`,
      silence.brokenBy,
      people,
      `${silence.brokenBy} did.`
    );
  }

  // The closest duo.
  const duos = deck.duos.filter((d) => isPerson(d.a) && isPerson(d.b));
  if (duos.length >= 2 && duos[0].interactions > duos[1].interactions) {
    const pair = (a: string, b: string) => `${a} & ${b}`;
    const real = new Set(duos.map((d) => [d.a, d.b].sort().join('|')));
    const fakes: string[] = [];
    for (const d of duos.slice(1)) fakes.push(pair(d.a, d.b));
    // Pad with pairs that aren't duos at all, if the chat has few.
    for (const a of shuffle(people, rand)) {
      for (const b of people) {
        if (fakes.length >= 6) break;
        if (a !== b && !real.has([a, b].sort().join('|'))) fakes.push(pair(a, b));
      }
    }
    add(
      'duo',
      'Which two reply to each other the most?',
      pair(duos[0].a, duos[0].b),
      fakes,
      `${pair(duos[0].a, duos[0].b)}, with ${duos[0].interactions.toLocaleString()} back-and-forths.`
    );
  }

  // Keep a variety: quotes first and last feel best, the rest shuffled in between.
  const [first, last] = out.filter((q) => q.kind === 'quote');
  const middle = shuffle(
    out.filter((q) => q.kind !== 'quote'),
    rand
  ).slice(0, MAX_QUESTIONS - (first ? 1 : 0) - (last ? 1 : 0));
  return [first, ...middle, last].filter((q): q is QuizQuestion => !!q);
}

/** A title for the final score. */
export function scoreTitle(score: number, total: number): string {
  const r = total ? score / total : 0;
  if (r === 1) return 'Founding member energy';
  if (r >= 0.75) return 'Certified insider';
  if (r >= 0.5) return 'You read the chat. Sometimes.';
  if (r >= 0.25) return 'Professional lurker';
  return 'Do you even have notifications on?';
}
