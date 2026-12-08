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
