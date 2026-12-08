'use client';

import { createContext, useContext, useEffect, useState } from 'react';

/**
 * True only in the live story player. Thumbnails, the share card and PNG exports render
 * the final numbers straight away (a snapshot mid-count would show the wrong value).
 */
export const AnimateNumbersContext = createContext(false);

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** A number that counts up from zero when its slide appears. */
export function CountUp({
  value,
  duration = 1100,
  decimals = 0,
  suffix = '',
}: {
  value: number;
  duration?: number;
  decimals?: number;
  suffix?: string;
}) {
  const animate = useContext(AnimateNumbersContext);
  const [shown, setShown] = useState(animate ? 0 : value);

  useEffect(() => {
    if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setShown(value * easeOut(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate, value, duration]);

  const text = shown.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return (
    <span style={{ fontVariantNumeric: 'tabular-nums' }}>
      {text}
      {suffix}
    </span>
  );
}
