import type { DeckJSON } from '@/lib/schema/deck';
import { isDuoDeck } from '@/lib/deck/kind';

/** Every slide the story can show, in playing order. */
export const ALL_SLIDES = [
  'cover',
  'volume',
  'months',
  'clock',
  'week',
  'loudest',
  'days',
  'leaderboard',
  'versus',
  'mvp',
  'cast',
  'duos',
  'emoji',
  'lore',
  'highlights',
  'awards',
  'awardsMore',
  'receipt',
] as const;

export type SlideId = (typeof ALL_SLIDES)[number];

/**
 * The slides this deck actually plays. Slides are dropped when they'd be empty, and the
 * Pro story-layer slides only appear after an AI roast:
 * - cast: needs member dossiers
 * - days / mvp: need the AI's loudest-day stories / MVP headline
 * - highlights ("The Chaos Files"): AI chaos highlights (the built-in ones only restate
 *   the loudest-day and lore slides)
 * - awardsMore: awards 5-8 from the AI roast
 *
 * A one-to-one chat swaps the ranking for "Head to head" (versus), and drops the slides
 * that only make sense with more people: MVP (its AI headline moves onto versus), the
 * duo slide (there's only one pair) and the second page of awards.
 */
export function storySlides(deck: DeckJSON): SlideId[] {
  const ai = deck.meta.narrativeSource === 'ai';
  const story = deck.narrative.story;
  const duo = isDuoDeck(deck);
  return ALL_SLIDES.filter((id) => {
    if (duo && (id === 'leaderboard' || id === 'mvp' || id === 'duos' || id === 'awardsMore')) {
      return false;
    }
    switch (id) {
      case 'versus':
        return duo;
      case 'cast':
        return deck.narrative.dossiers.length > 0;
      case 'days':
        return ai && (story?.loudestDays?.length ?? 0) >= 2;
      case 'mvp':
        return ai && !!story?.mvp && deck.leaderboard.length > 0;
      case 'highlights':
        return ai && deck.narrative.chaosHighlights.length > 0;
      case 'awardsMore':
        return ai && deck.narrative.awards.length > 4;
      default:
        return true;
    }
  });
}

/** How long each slide stays up before auto-advancing (ms): longer for denser slides. */
export const SLIDE_DURATIONS: Record<SlideId, number> = {
  cover: 5000,
  volume: 6000,
  months: 7000,
  clock: 7000,
  week: 7000,
  loudest: 8000,
  days: 11000,
  leaderboard: 8000,
  versus: 12000,
  mvp: 9000,
  cast: 10000,
  duos: 7000,
  emoji: 7000,
  lore: 9000,
  highlights: 16000,
  awards: 10000,
  awardsMore: 10000,
  receipt: 9000,
};

/** The design size every slide is laid out at; the player scales it to fit the screen. */
export const SLIDE_SIZE = { width: 360, height: 640 };
