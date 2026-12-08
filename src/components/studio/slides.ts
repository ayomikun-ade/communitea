import type { DeckJSON } from '@/lib/schema/deck';

/** Every slide the story can show, in playing order. */
export const ALL_SLIDES = [
  'cover',
  'volume',
  'months',
  'clock',
  'loudest',
  'leaderboard',
  'cast',
  'duos',
  'emoji',
  'lore',
  'highlights',
  'awards',
] as const;

export type SlideId = (typeof ALL_SLIDES)[number];

/**
 * The slides this deck actually plays. Slides are dropped when they'd be empty:
 * - cast: needs member dossiers
 * - highlights: only after the AI roast (Pro), whose chaos highlights are worth a slide;
 *   the built-in ones just restate the loudest-day and lore slides.
 */
export function storySlides(deck: DeckJSON): SlideId[] {
  return ALL_SLIDES.filter((id) => {
    if (id === 'cast') return deck.narrative.dossiers.length > 0;
    if (id === 'highlights') {
      return deck.meta.narrativeSource === 'ai' && deck.narrative.chaosHighlights.length > 0;
    }
    return true;
  });
}

/** How long each slide stays up before auto-advancing (ms): longer for denser slides. */
export const SLIDE_DURATIONS: Record<SlideId, number> = {
  cover: 5000,
  volume: 6000,
  months: 7000,
  clock: 7000,
  loudest: 8000,
  leaderboard: 8000,
  cast: 10000,
  duos: 7000,
  emoji: 7000,
  lore: 9000,
  highlights: 10000,
  awards: 10000,
};

/** The design size every slide is laid out at; the player scales it to fit the screen. */
export const SLIDE_SIZE = { width: 360, height: 640 };
