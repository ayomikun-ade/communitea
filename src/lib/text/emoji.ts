import type { DeckJSON, DeckStory } from '@/lib/schema/deck';

// Pictographs plus the joiners / modifiers that glue multi-codepoint emoji together.
const EMOJI_RE = /(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|[\u{1F3FB}-\u{1F3FF}]|‍|️|⃣)+/gu;

/** Remove emoji from free text, tidying the whitespace they leave behind. */
export function stripEmoji(text: string): string {
  return text
    .replace(EMOJI_RE, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .trim();
}

/**
 * Display copy of a deck with emoji removed from every text field.
 * `lexicon.topEmojis` is left intact: the emoji slide is the one place emoji belong.
 */
export function sanitizeDeckForDisplay(deck: DeckJSON): DeckJSON {
  const s = stripEmoji;
  const name = (n: string) => s(n) || n; // never blank out a member whose name is only emoji
  return {
    ...deck,
    meta: { ...deck.meta, groupName: name(deck.meta.groupName) },
    telemetry: {
      ...deck.telemetry,
      loudestDay: { ...deck.telemetry.loudestDay, sample: s(deck.telemetry.loudestDay.sample) },
      longestSilence: deck.telemetry.longestSilence && {
        ...deck.telemetry.longestSilence,
        brokenBy: name(deck.telemetry.longestSilence.brokenBy),
      },
    },
    leaderboard: deck.leaderboard.map((m) => ({ ...m, name: name(m.name) })),
    duos: deck.duos.map((d) => ({ ...d, a: name(d.a), b: name(d.b) })),
    polls: deck.polls.map((p) => ({
      ...p,
      question: s(p.question),
      sender: name(p.sender),
      options: p.options.map((o) => ({ ...o, label: s(o.label) })),
    })),
    renames: deck.renames.map((r) => ({
      ...r,
      actor: name(r.actor),
      from: r.from ? name(r.from) : r.from,
      to: name(r.to),
    })),
    narrative: {
      ...deck.narrative,
      chaosRank: s(deck.narrative.chaosRank),
      tagline: s(deck.narrative.tagline),
      chaosHighlights: deck.narrative.chaosHighlights.map((h) => ({
        ...h,
        title: s(h.title),
        description: s(h.description),
      })),
      awards: deck.narrative.awards.map((a) => ({
        ...a,
        award: s(a.award),
        winner: name(a.winner),
        reason: s(a.reason),
      })),
      dossiers: deck.narrative.dossiers.map((d) => ({
        ...d,
        name: name(d.name),
        archetype: s(d.archetype),
        badge: s(d.badge),
        bio: s(d.bio),
        quote: d.quote ? s(d.quote) || undefined : undefined,
        words: d.words?.map(s).filter(Boolean),
      })),
      story: sanitizeStory(deck.narrative.story, s, name),
      quotes: deck.narrative.quotes
        .map((q) => ({ ...q, author: name(q.author), text: s(q.text) }))
        .filter((q) => q.text.length > 0),
    },
  };
}

function sanitizeStory(
  story: DeckStory | undefined,
  s: (t: string) => string,
  name: (t: string) => string
): DeckStory | undefined {
  if (!story) return story;
  return {
    captions: story.captions
      ? (Object.fromEntries(
          Object.entries(story.captions).map(([k, v]) => [k, v ? s(v) || undefined : undefined])
        ) as DeckStory['captions'])
      : undefined,
    loudestDays: story.loudestDays?.map((d) => ({
      ...d,
      title: s(d.title),
      summary: s(d.summary),
    })),
    mvp: story.mvp ? { name: name(story.mvp.name), headline: s(story.mvp.headline) } : undefined,
    duoNicknames: story.duoNicknames?.map((d) => ({
      a: name(d.a),
      b: name(d.b),
      nickname: s(d.nickname),
    })),
    versus: story.versus?.map((v) => ({ id: v.id, line: s(v.line) })).filter((v) => v.line),
  };
}
