'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { C, Orbits } from '@/components/poster/motifs';
import type { HighSignalSnippet } from '@/lib/schema/deck';

export type LoaderPhase = 'rewinding' | 'bubbles' | 'ready';

/** How long the messages take to fly into the tape (last one included). */
export const BUBBLES_MS = 1150 + 7 * 80;
/** How long "Rewound. Press play." stays up before we move on to the story. */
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
 * A few real messages from the chat for the loader to wind onto the tape. Taken from the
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

/** One tape reel: the wound tape (grows or shrinks), the hub, and spokes that spin. */
function Reel({
  cx,
  fill,
  spinning,
}: {
  cx: number;
  /** Which way the tape moves while rewinding: onto this reel, or off it. */
  fill: 'grow' | 'shrink';
  spinning: boolean;
}) {
  const box: CSSProperties = { transformBox: 'fill-box', transformOrigin: 'center' };
  return (
    <g>
      <circle
        cx={cx}
        cy="70"
        r="30"
        fill={C.ink}
        style={{
          ...box,
          animation: spinning ? `reel-${fill} 2.4s ease-in-out infinite alternate` : undefined,
        }}
      />
      <g
        style={{
          ...box,
          // Counter-clockwise: rewinding.
          animation: spinning ? 'reel-spin 0.7s linear infinite' : undefined,
        }}
      >
        <circle cx={cx} cy="70" r="15" fill={C.cream} />
        {[0, 60, 120].map((a) => (
          <rect
            key={a}
            x={cx - 2.5}
            y="57"
            width="5"
            height="26"
            rx="2.5"
            fill={C.cobalt}
            transform={`rotate(${a} ${cx} 70)`}
          />
        ))}
        <circle cx={cx} cy="70" r="5" fill={C.green} />
      </g>
    </g>
  );
}

/**
 * Full-screen loader while a chat is read: a cassette rewinds (reels spinning backwards,
 * tape winding from one reel to the other), then the chat's own messages fly in and wind
 * onto the tape, and it reads "Rewound. Press play." before the story opens. The status
 * line keeps screen-reader users informed throughout.
 */
export function RewindLoader({
  phase,
  status,
  bubbles,
}: {
  phase: LoaderPhase;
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
            Rewound. <span className="text-acid">Press play.</span>
          </p>
        ) : (
          <>
            <p className="font-poster text-4xl leading-none text-cream sm:text-5xl">
              Rewinding your <span className="text-acid">chat</span>
            </p>
            <p className="mt-3 text-sm font-bold text-cream/60">{status}</p>
          </>
        )}
      </div>

      <div className="relative z-10 mt-12 h-[160px] w-[250px]">
        {/* The cassette */}
        <svg
          viewBox="0 0 250 160"
          className={`relative h-full w-full ${
            ready ? 'motion-safe:animate-[enter-pop_700ms_var(--spring-pop)_both]' : ''
          }`}
          aria-hidden
        >
          <rect x="4" y="4" width="242" height="152" rx="18" fill={C.cream} />
          {/* Label */}
          <rect x="20" y="18" width="210" height="96" rx="10" fill={C.cobalt} />
          <rect x="20" y="18" width="210" height="16" rx="8" fill={C.green} />
          {/* Window onto the reels and the tape between them */}
          <rect x="44" y="40" width="162" height="60" rx="30" fill={C.navy} />
          <rect x="85" y="62" width="80" height="16" fill={C.ink} />
          <Reel cx={85} fill="grow" spinning={!ready} />
          <Reel cx={165} fill="shrink" spinning={!ready} />
          {/* Tape guard along the bottom */}
          <path d="M60 156 L74 124 H176 L190 156 Z" fill={`${C.ink}22`} />
          <circle cx="98" cy="140" r="5" fill={C.navy} />
          <circle cx="152" cy="140" r="5" fill={C.navy} />
        </svg>

        {/* Messages flying in, aimed at the tape window */}
        {phase === 'bubbles' && (
          <div className="pointer-events-none absolute left-1/2 top-[44%]">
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
            className="pointer-events-none absolute left-1/2 top-[44%] h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-acid motion-safe:animate-[ring-pulse_800ms_ease-out_both]"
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
