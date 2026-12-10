import { C } from '@/components/poster/motifs';

/** Columns take this long to cover the slide; the next slide swaps in underneath at that point. */
export const WIPE_IN_MS = 320;
/** …and this long to clear off again, revealing the new slide. */
export const WIPE_OUT_MS = 460;

const COLUMNS = [C.cobalt, C.green, C.cream, C.ink, C.peri, C.cobalt];
const EASE = 'cubic-bezier(0.7, 0, 0.2, 1)';
const STAGGER_MS = 20;

export type WipePhase = 'in' | 'out';

/**
 * Slide change: poster-coloured columns drop from the top and rise from the bottom,
 * alternating, meet to cover the slide, then carry on out the far edge. `dir` follows the
 * story (1 = next, -1 = back), so going back mirrors it. Decorative; never blocks taps.
 */
export function SlideWipe({ phase, dir, run }: { phase: WipePhase; dir: 1 | -1; run: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-30 flex overflow-hidden rounded-2xl"
    >
      {COLUMNS.map((bg, i) => {
        // Going forward, even columns drop from the top and odd ones rise from the bottom.
        const fromTop = (i % 2 === 0) === dir > 0;
        const name =
          phase === 'in'
            ? fromTop
              ? 'column-in-top'
              : 'column-in-bottom'
            : fromTop
              ? 'column-out-bottom'
              : 'column-out-top';
        const ms = phase === 'in' ? WIPE_IN_MS - 100 : WIPE_OUT_MS - 100;
        return (
          <div
            key={`${run}-${phase}-${i}`}
            className="flex-1"
            style={{
              background: bg,
              // 1px overlap hides hairline gaps between columns at fractional scales.
              marginRight: -1,
              animation: `${name} ${ms}ms ${EASE} ${i * STAGGER_MS}ms both`,
            }}
          />
        );
      })}
    </div>
  );
}
