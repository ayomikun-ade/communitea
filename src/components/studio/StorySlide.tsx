'use client';

import { useMemo } from 'react';
import type { DeckJSON } from '@/lib/schema/deck';
import { SlidePositionContext } from '@/components/poster/SlidePosition';
import { PosterSlide } from './PosterSlides';
import { storySlides } from './slides';

/**
 * Renders the slide at `slideIndex` of this deck's story. Only the Poster themes exist
 * now; decks saved with a retired theme (neobrutalism, glass-og, …) render as Poster Dark.
 */
export function StorySlide({ deck, slideIndex }: { deck: DeckJSON; slideIndex: number }) {
  const slides = useMemo(() => storySlides(deck), [deck]);
  const index = Math.min(Math.max(0, slideIndex), slides.length - 1);
  return (
    <SlidePositionContext.Provider value={{ index, total: slides.length }}>
      <PosterSlide deck={deck} slideId={slides[index]} dark={deck.meta.theme !== 'poster'} />
    </SlidePositionContext.Provider>
  );
}
