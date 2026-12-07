import type { CSSProperties, ReactNode } from 'react';

/** Shared poster palette + decorative motifs (used by slides, landing and studio). */

export const C = {
  ink: '#0B0B12',
  navy: '#0B1033',
  cobalt: '#2B3BFF',
  green: '#2BD96B',
  cream: '#F3EFE4',
  peri: '#9AA6FF',
};

/* ------------------------------------------------------------------ */
/* Motifs                                                              */
/* ------------------------------------------------------------------ */

export function StoryBar({ index, tone }: { index: number; tone: 'light' | 'dark' }) {
  const fg = tone === 'light' ? C.cream : C.ink;
  return (
    <div className="relative z-20 flex items-center justify-between" style={{ color: fg }}>
      <div className="flex items-center gap-2">
        <span
          className="font-poster flex h-7 w-7 items-center justify-center rounded-full text-[9px]"
          style={{ background: C.green, color: C.ink }}
        >
          CT
        </span>
        <span className="text-[11px] font-bold">communitea</span>
        <span className="text-[11px] opacity-60">{String(index + 1).padStart(2, '0')}/10</span>
      </div>
      <span className="text-sm font-black tracking-widest opacity-80">•••</span>
    </div>
  );
}

export function TapeBand({
  text,
  bg,
  fg,
  rotate,
  top,
  className = '',
  fontSize,
  reverse,
}: {
  text: string;
  bg: string;
  fg: string;
  rotate: number;
  top: string;
  className?: string;
  /** Overrides the default text-xl (e.g. container units on the share card). */
  fontSize?: string;
  /** Scroll direction; defaults to opposite directions for opposite tilts. */
  reverse?: boolean;
}) {
  // Two identical halves scrolled by -50% give a seamless loop.
  const half = Array(6).fill(text).join(' ') + ' ';
  const seconds = Math.max(14, Math.round(half.length * 0.35));
  const backwards = reverse ?? rotate > 0;
  return (
    <div
      className={`font-poster absolute -left-1/2 w-[200%] overflow-hidden py-2 text-xl uppercase leading-none ${className}`}
      style={{
        top,
        background: bg,
        color: fg,
        transform: `rotate(${rotate}deg)`,
        ...(fontSize ? { fontSize, paddingBlock: '0.45em' } : {}),
      }}
      aria-hidden
    >
      <div
        className="tape-track"
        style={{ animationDuration: `${seconds}s`, animationDirection: backwards ? 'reverse' : 'normal' }}
      >
        <span>{half}</span>
        <span>{half}</span>
      </div>
    </div>
  );
}

export function starPoints(spikes: number, outer: number, inner: number, cx = 50, cy = 50) {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

export function Starburst({
  fill,
  className = '',
  style,
  children,
}: {
  fill: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div className={`absolute ${className}`} style={style}>
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
        <polygon points={starPoints(16, 50, 39)} fill={fill} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

export function Orbits({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 300" className={`absolute ${className}`} aria-hidden fill="none">
      <ellipse cx="150" cy="150" rx="140" ry="52" stroke={C.green} strokeWidth="2" transform="rotate(-18 150 150)" />
      <ellipse cx="150" cy="150" rx="118" ry="38" stroke={C.peri} strokeWidth="1.5" transform="rotate(-18 150 150)" />
      <ellipse cx="150" cy="150" rx="92" ry="128" stroke={C.green} strokeWidth="1.5" strokeDasharray="4 7" transform="rotate(24 150 150)" />
      <circle cx="252" cy="104" r="7" fill={C.green} />
      <circle cx="58" cy="206" r="5" fill={C.peri} />
    </svg>
  );
}

export function Squiggle({ className = '', color }: { className?: string; color: string }) {
  return (
    <svg viewBox="0 0 200 200" className={`absolute ${className}`} aria-hidden fill="none">
      <path
        d="M10 120 C 30 20, 70 20, 80 90 S 120 170, 140 80 S 190 10, 180 110 S 120 190, 60 160"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

