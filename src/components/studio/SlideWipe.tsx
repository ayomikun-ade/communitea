import { C } from '@/components/poster/motifs';

/** Stripes take this long to cover the slide; the next slide swaps in underneath at that point. */
export const WIPE_IN_MS = 320;
/** …and this long to clear off again, revealing the new slide. */
export const WIPE_OUT_MS = 460;

const STRIPES = [C.cobalt, C.green, C.cream, C.ink, C.peri, C.cobalt];
const EASE = 'cubic-bezier(0.7, 0, 0.2, 1)';
const STAGGER_MS = 20;

export type WipePhase = 'in' | 'out';

/**
 * Slide change: poster-coloured stripes sweep across from alternating sides, cover the
 * slide, then carry on out the other side. `dir` follows the story (1 = next, -1 = back),
 * so going back mirrors the sweep. Purely decorative and never blocks taps.
 */
export function SlideWipe({ phase, dir, run }: { phase: WipePhase; dir: 1 | -1; run: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-30 flex flex-col overflow-hidden rounded-2xl"
    >
      {STRIPES.map((bg, i) => {
        // Even stripes enter from the right when moving forward, odd ones from the left.
        const fromRight = (i % 2 === 0) === dir > 0;
        const name =
          phase === 'in'
            ? fromRight
              ? 'stripe-in-right'
              : 'stripe-in-left'
            : fromRight
              ? 'stripe-out-left'
              : 'stripe-out-right';
        const ms = phase === 'in' ? WIPE_IN_MS - 100 : WIPE_OUT_MS - 100;
        return (
          <div
            key={`${run}-${phase}-${i}`}
            className="flex-1"
            style={{
              background: bg,
              // 1px overlap hides hairline gaps between stripes at fractional scales.
              marginBottom: -1,
              animation: `${name} ${ms}ms ${EASE} ${i * STAGGER_MS}ms both`,
            }}
          />
        );
      })}
    </div>
  );
}
