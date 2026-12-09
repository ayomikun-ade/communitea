'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { C, Orbits } from '@/components/poster/motifs';
import type { HighSignalSnippet } from '@/lib/schema/deck';

export type BrewPhase = 'brewing' | 'bubbles' | 'ready';

/** How long the bubbles take to fly into the cup (last bubble included). */
export const BUBBLES_MS = 1150 + 7 * 80;
/** How long "Brewed. Ready." stays up before we move on to the story. */
export const READY_MS = 800;

const BUBBLE_COLORS = [
  { bg: C.cream, fg: C.ink },
  { bg: C.cobalt, fg: C.cream },
  { bg: C.green, fg: C.ink },
];

export interface Bubble {
  sender: string;
  text: string;
}

/**
 * A few real messages from the chat for the loader to pour into the cup. Taken from the
 * sample the analysis already made, so names and links follow the privacy options, and
 * nothing leaves the device.
 */
export function pickBubbles(samples: HighSignalSnippet[], count = 8): Bubble[] {
  const seen = new Set<string>();
  const usable = samples.filter((s) => {
    const key = s.text.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return (
      s.text.length >= 3 && s.text.length <= 90 && !/omitted|deleted|https?:|<|>/i.test(s.text)
    );
  });
  if (usable.length === 0) return [];
  const step = Math.max(1, Math.floor(usable.length / count));
  const picked: Bubble[] = [];
  for (let i = 0; i < usable.length && picked.length < count; i += step) {
    const s = usable[i];
    const text = s.text.length > 42 ? `${s.text.slice(0, 40).trimEnd()}…` : s.text;
    picked.push({ sender: s.sender, text });
  }
  return picked;
}

/**
 * Full-screen loader while a chat is read: a teacup brews, then the chat's own messages
 * fly in from the edges and drop into it, and it reads "Brewed. Ready." before the story
 * opens. The status line keeps screen-reader users informed throughout.
 */
export function BrewingLoader({
  phase,
  status,
  bubbles,
}: {
  phase: BrewPhase;
  status: string;
  bubbles: Bubble[];
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Keep the page behind still while the loader is up.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  if (!mounted) return null;
  const ready = phase === 'ready';

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden bg-navy px-6 text-center motion-safe:animate-[loader-open_550ms_cubic-bezier(0.7,0,0.2,1)_both]"
    >
      <Orbits className="left-1/2 top-1/2 h-[720px] w-[720px] -translate-x-1/2 -translate-y-1/2 opacity-30 motion-safe:animate-[spin_40s_linear_infinite]" />

      <div className="relative z-10 min-h-[92px]">
        {ready ? (
          <p
            key="ready"
            className="font-poster text-5xl leading-none text-cream motion-safe:animate-[enter-slam_700ms_var(--spring-slam)_both] sm:text-6xl"
          >
            Brewed. <span className="text-acid">Ready.</span>
          </p>
        ) : (
          <>
            <p className="font-poster text-4xl leading-none text-cream sm:text-5xl">
              Brewing your <span className="text-acid">story</span>
            </p>
            <p className="mt-3 text-sm font-bold text-cream/60">{status}</p>
          </>
        )}
      </div>

      <div className="relative z-10 mt-14 h-[170px] w-[210px]">
        {/* Steam */}
        {!ready &&
          [70, 100, 130].map((x, i) => (
            <svg
              key={x}
              viewBox="0 0 20 40"
              className="absolute top-[-34px] h-10 w-5 motion-safe:animate-[steam_1.8s_ease-in-out_infinite_both]"
              style={{ left: x - 10, animationDelay: `${i * 0.6}s` }}
              aria-hidden
            >
              <path
                d="M10 38 C2 28 18 20 10 10 C6 5 10 2 10 2"
                fill="none"
                stroke={`${C.cream}99`}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
          ))}

        {/* The cup */}
        <svg
          viewBox="0 0 210 170"
          className={`relative h-full w-full ${
            ready
              ? 'motion-safe:animate-[enter-pop_700ms_var(--spring-pop)_both]'
              : 'origin-bottom motion-safe:animate-[cup-wobble_2.4s_ease-in-out_infinite]'
          }`}
          aria-hidden
        >
          <defs>
            <clipPath id="brew-cup">
              <path d="M40 48 H170 V82 C170 124 142 146 105 146 C68 146 40 124 40 82 Z" />
            </clipPath>
          </defs>
          <ellipse cx="105" cy="154" rx="96" ry="13" fill={C.cream} />
          <ellipse cx="105" cy="151" rx="60" ry="6" fill={`${C.ink}22`} />
          <path
            d="M168 62 C202 60 202 112 164 114"
            fill="none"
            stroke={C.cream}
            strokeWidth="11"
            strokeLinecap="round"
          />
          <g clipPath="url(#brew-cup)">
            <rect x="30" y="40" width="150" height="120" fill={C.cream} />
            <rect x="30" y="92" width="150" height="16" fill={C.cobalt} />
          </g>
          <ellipse cx="105" cy="48" rx="65" ry="11" fill={C.cream} />
          <ellipse cx="105" cy="49" rx="57" ry="8" fill={C.green} />
        </svg>

        {/* Messages pouring in, aimed at the mouth of the cup */}
        {phase === 'bubbles' && (
          <div className="pointer-events-none absolute left-1/2 top-[30%]">
            {bubbles.map((b, i) => {
              const angle = (i / Math.max(1, bubbles.length)) * Math.PI * 2 - Math.PI / 2 + 0.4;
              const side = Math.cos(angle) >= 0 ? 1 : -1;
              const color = BUBBLE_COLORS[i % BUBBLE_COLORS.length];
              const vars = {
                '--fx': `${Math.cos(angle) * 60}vw`,
                '--fy': `${Math.sin(angle) * 55}vh`,
                '--mx': `${Math.cos(angle) * 20}vw`,
                '--my': `${Math.sin(angle) * 18 - 6}vh`,
                '--fr': `${side * (12 + (i % 3) * 6)}deg`,
                background: color.bg,
                color: color.fg,
                transform: 'translate(-50%, -50%)',
                animation: `bubble-in 1150ms cubic-bezier(0.55, 0, 0.75, 0.6) ${i * 80}ms both`,
              } as CSSProperties;
              return (
                <span
                  key={i}
                  className={`absolute left-0 top-0 max-w-[220px] whitespace-nowrap rounded-2xl px-3 py-2 text-left shadow-xl ${
                    side > 0 ? 'rounded-bl-none' : 'rounded-br-none'
                  }`}
                  style={vars}
                  aria-hidden
                >
                  <small className="block truncate text-[10px] font-black uppercase tracking-wider opacity-60">
                    {b.sender}
                  </small>
                  <span className="block truncate text-sm font-semibold">{b.text}</span>
                </span>
              );
            })}
          </div>
        )}

        {ready && (
          <span
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-[30%] h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-acid motion-safe:animate-[ring-pulse_800ms_ease-out_both]"
          />
        )}
      </div>

      <p className="relative z-10 mt-10 text-xs font-bold text-cream/45">
        On your device. Nothing is uploaded.
      </p>
    </div>,
    document.body
  );
}
