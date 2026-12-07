'use client';

import type { DeckJSON } from '@/lib/schema/deck';
import { StorySlide } from '@/components/studio/StorySlide';

const SLIDE_W = 360;
const SLIDE_H = 620;

/** A real story slide, rendered at full size and scaled down (for previews). */
export function SlideThumb({
  deck,
  slideIndex,
  scale,
  className = '',
}: {
  deck: DeckJSON;
  slideIndex: number;
  scale: number;
  className?: string;
}) {
  return (
    <div
      className={`overflow-hidden rounded-2xl ${className}`}
      style={{ width: SLIDE_W * scale, height: SLIDE_H * scale }}
      aria-hidden
    >
      <div style={{ width: SLIDE_W, height: SLIDE_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        <StorySlide deck={deck} slideIndex={slideIndex} />
      </div>
    </div>
  );
}
