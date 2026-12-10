import type {
  DeckJSON,
  DeckNarrative,
  HighSignalSlices,
  HighSignalSnippet,
} from '@/lib/schema/deck';
import { YOU, type NameMap } from './names';

/**
 * Renaming people in a finished story (the studio's edit panel). The raw chat is gone by
 * then, so this can't merge people or recount anything: it swaps names wherever they
 * appear, in the stats, the AI story and the message sample a later AI roast would use.
 */

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * One pass over the text for all names at once, as whole words only ("Ade" doesn't touch
 * "Adebayo"), so swapping two people's names works and nothing is replaced twice.
 */
function makeReplacer(map: NameMap): (text: string) => string {
  // Names that map to themselves stay in the pattern so a longer name is matched whole.
  const from = Object.keys(map)
    .filter((k) => k && map[k])
    .sort((a, b) => b.length - a.length);
  if (!from.some((k) => map[k] !== k)) return (t) => t;
  const re = new RegExp(
    `(?<![\\p{L}\\p{N}_])(?:${from.map(escape).join('|')})(?![\\p{L}\\p{N}_])`,
    'gu'
  );
  return (text) => text.replace(re, (m) => map[m] ?? m);
}

/** Applies `fn` to every string inside a JSON-like value. */
function mapStrings<T>(value: T, fn: (s: string) => string): T {
  if (typeof value === 'string') return fn(value) as T;
  if (Array.isArray(value)) return value.map((v) => mapStrings(v, fn)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapStrings(v, fn)])) as T;
  }
  return value;
}

/** Story text gets word swaps; the fields that hold a person's name get `name`. */
function renameNarrative(
  n: DeckNarrative,
  name: (s: string) => string,
  text: (s: string) => string
): DeckNarrative {
  const t = mapStrings(n, text);
  const story = n.story;
  return {
    ...t,
    awards: n.awards.map((a, i) => ({ ...t.awards[i], winner: name(a.winner) })),
    dossiers: n.dossiers.map((d, i) => ({ ...t.dossiers[i], name: name(d.name) })),
    quotes: n.quotes.map((q, i) => ({ ...t.quotes[i], author: name(q.author) })),
    story: story && {
      ...t.story,
      mvp: story.mvp && { ...t.story!.mvp!, name: name(story.mvp.name) },
      duoNicknames: story.duoNicknames?.map((d, i) => ({
        ...t.story!.duoNicknames![i],
        a: name(d.a),
        b: name(d.b),
      })),
    },
  };
}

/** Everyone named in the story: the leaderboard first, then anyone only named elsewhere. */
export function peopleInDeck(deck: DeckJSON): string[] {
  const names = deck.leaderboard.map((m) => m.name);
  const extra = [
    ...deck.renames.map((r) => r.actor),
    ...deck.polls.map((p) => p.sender),
    deck.telemetry.longestSilence?.brokenBy,
  ];
  for (const n of extra) if (n && !names.includes(n)) names.push(n);
  return names;
}

/**
 * Why a rename can't be applied, or null if it can. A finished story can't merge two
 * people (their stats were counted separately), so a new name must not already belong
 * to someone else.
 */
export function renameProblem(deck: DeckJSON, map: NameMap): string | null {
  const people = peopleInDeck(deck);
  const finalNames = people.map((n) => (map[n] ?? n).trim());
  if (finalNames.some((n) => !n)) return 'Names can’t be empty.';
  const seen = new Set<string>();
  for (const n of finalNames) {
    const k = n.toLowerCase();
    if (seen.has(k)) {
      return `Two people would both be called “${n}”. To merge people, upload the chat again and merge them in Who’s who.`;
    }
    seen.add(k);
  }
  return null;
}

export function renamePeople(
  deck: DeckJSON,
  slices: HighSignalSlices | undefined,
  map: NameMap
): { deck: DeckJSON; slices: HighSignalSlices | undefined } {
  const clean: NameMap = {};
  for (const [from, to] of Object.entries(map)) {
    if (to.trim() && to.trim() !== from) clean[from] = to.trim();
  }
  if (Object.keys(clean).length === 0) return { deck, slices };
  // Free text: whole-word swaps, except "You", which is also an ordinary English word
  // ("You lot sent…"); it's only replaced where a field holds a name.
  // Everyone else's full name maps to itself, so renaming "Ade" leaves "Ade Mobile" alone
  // (the longest match wins). Fields that hold a name only ever match it exactly.
  const textMap: NameMap = {};
  for (const n of peopleInDeck(deck)) if (n !== YOU) textMap[n] = n;
  for (const [from, to] of Object.entries(clean)) if (from !== YOU) textMap[from] = to;
  const swapText = makeReplacer(textMap);
  const swap = (name: string) => clean[name] ?? name;

  const { telemetry } = deck;
  const renamedDeck: DeckJSON = {
    ...deck,
    telemetry: {
      ...telemetry,
      loudestDay: { ...telemetry.loudestDay, sample: swapText(telemetry.loudestDay.sample) },
      longestSilence: telemetry.longestSilence && {
        ...telemetry.longestSilence,
        brokenBy: swap(telemetry.longestSilence.brokenBy),
      },
    },
    leaderboard: deck.leaderboard.map((m) => ({ ...m, name: swap(m.name) })),
    duos: deck.duos.map((d) => ({ ...d, a: swap(d.a), b: swap(d.b) })),
    polls: deck.polls.map((p) => ({
      ...p,
      sender: swap(p.sender),
      question: swapText(p.question),
      options: p.options.map((o) => ({ ...o, label: swapText(o.label) })),
    })),
    renames: deck.renames.map((r) => ({ ...r, actor: swap(r.actor) })),
    narrative: renameNarrative(deck.narrative, swap, swapText),
  };

  const snippet = (m: HighSignalSnippet) => ({
    ...m,
    sender: swap(m.sender),
    text: swapText(m.text),
  });
  const renamedSlices = slices && {
    loudestDaysSnippets: slices.loudestDaysSnippets.map(snippet),
    loudestHoursSnippets: slices.loudestHoursSnippets.map(snippet),
    stratifiedSamples: slices.stratifiedSamples.map(snippet),
    longestMessages: slices.longestMessages.map(snippet),
    renames: slices.renames.map((r) => ({ ...r, actor: swap(r.actor) })),
    polls: slices.polls.map((p) => ({
      ...p,
      sender: swap(p.sender),
      question: swapText(p.question),
      options: p.options.map((o) => ({ ...o, label: swapText(o.label) })),
    })),
  };

  return { deck: renamedDeck, slices: renamedSlices };
}
