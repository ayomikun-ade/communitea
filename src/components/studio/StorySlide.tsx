'use client';

import type { DeckJSON } from '@/lib/schema/deck';
import { PosterSlide } from './PosterSlides';

export const TOTAL_STORY_SLIDES = 10;

/**
 * Renders one story slide. Only the Poster themes exist now; decks saved with a
 * retired theme (neobrutalism, glass-og, …) render as Poster Dark.
 */
export function StorySlide({ deck, slideIndex }: { deck: DeckJSON; slideIndex: number }) {
  return <PosterSlide deck={deck} slideIndex={slideIndex} dark={deck.meta.theme !== 'poster'} />;
}
