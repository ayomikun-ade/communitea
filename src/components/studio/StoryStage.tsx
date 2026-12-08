'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { SLIDE_SIZE } from './slides';

const HOLD_MS = 220; // press longer than this = hold-to-pause, not a tap
const MOVE_TOLERANCE_PX = 10; // moving further than this means a swipe, never a hold
const SWIPE_PX = 45;
const MAX_SCALE = 1.15;

/**
 * Hosts the current slide like an Instagram story:
 * - lays it out at a fixed design size and scales it to fit the available box, so it
 *   never overflows a phone screen;
 * - tap the left third to go back, anywhere else to go forward; swipe left/right; press
 *   and hold to pause. Elements marked data-interactive keep their own taps.
 */
export function StoryStage({
  children,
  onPrev,
  onNext,
  onHoldChange,
}: {
  children: ReactNode;
  onPrev: () => void;
  onNext: () => void;
  onHoldChange: (held: boolean) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const fit = () => {
      const { width, height } = box.getBoundingClientRect();
      if (!width || !height) return;
      setScale(Math.min(width / SLIDE_SIZE.width, height / SLIDE_SIZE.height, MAX_SCALE));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const press = useRef<{
    x: number;
    y: number;
    timer: ReturnType<typeof setTimeout>;
    held: boolean;
  } | null>(null);

  const endPress = () => {
    if (!press.current) return null;
    clearTimeout(press.current.timer);
    const p = press.current;
    press.current = null;
    if (p.held) onHoldChange(false);
    return p;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-interactive]')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const start = { x: e.clientX, y: e.clientY, held: false } as NonNullable<typeof press.current>;
    start.timer = setTimeout(() => {
      start.held = true;
      onHoldChange(true);
    }, HOLD_MS);
    press.current = start;
  };

  // A finger that starts moving is swiping: cancel the pending hold so a slow swipe
  // isn't mistaken for press-and-hold.
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p || p.held) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > MOVE_TOLERANCE_PX) clearTimeout(p.timer);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const p = endPress();
    if (!p || p.held) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) onNext();
      else onPrev();
      return;
    }
    if (Math.abs(dy) > SWIPE_PX) return; // a vertical drag, not a tap
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width / 3) onPrev();
    else onNext();
  };

  const width = SLIDE_SIZE.width * scale;
  const height = SLIDE_SIZE.height * scale;

  return (
    <div ref={boxRef} className="flex min-h-0 w-full flex-1 items-center justify-center">
      <div
        className="relative cursor-pointer select-none rounded-2xl ring-1 ring-cream/10"
        style={{ width, height, touchAction: 'pan-y', WebkitTouchCallout: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => endPress()}
        onPointerLeave={() => endPress()}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          style={{
            width: SLIDE_SIZE.width,
            height: SLIDE_SIZE.height,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
