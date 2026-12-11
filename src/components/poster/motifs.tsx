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

export function TapeBand({
  text,
  bg,
  fg,
  rotate,
  top,
  className = '',
  fontSize,
  reverse,
  anim,
  delay = 0,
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
  /** Entrance animation (globals.css [data-anim]); only plays inside .anim-live. */
  anim?: string;
  delay?: number;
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
        ...(anim ? { animationDelay: `${delay}ms` } : {}),
      }}
      data-anim={anim}
      aria-hidden
    >
      <div
        className="tape-track"
        style={{
          animationDuration: `${seconds}s`,
          animationDirection: backwards ? 'reverse' : 'normal',
        }}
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
  anim,
  delay = 0,
}: {
  fill: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  /** Entrance animation (globals.css [data-anim]); only plays inside .anim-live. */
  anim?: string;
  delay?: number;
}) {
  return (
    <div
      className={`absolute ${className}`}
      style={anim ? { ...style, animationDelay: `${delay}ms` } : style}
      data-anim={anim}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
        <polygon points={starPoints(16, 50, 39)} fill={fill} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

export function Orbits({ className = '', anim }: { className?: string; anim?: string }) {
  return (
    <svg
      viewBox="0 0 300 300"
      className={`absolute ${className}`}
      aria-hidden
      fill="none"
      data-anim={anim}
    >
      <ellipse
        cx="150"
        cy="150"
        rx="140"
        ry="52"
        stroke={C.green}
        strokeWidth="2"
        transform="rotate(-18 150 150)"
      />
      <ellipse
        cx="150"
        cy="150"
        rx="118"
        ry="38"
        stroke={C.peri}
        strokeWidth="1.5"
        transform="rotate(-18 150 150)"
      />
      <ellipse
        cx="150"
        cy="150"
        rx="92"
        ry="128"
        stroke={C.green}
        strokeWidth="1.5"
        strokeDasharray="4 7"
        transform="rotate(24 150 150)"
      />
      <circle cx="252" cy="104" r="7" fill={C.green} />
      <circle cx="58" cy="206" r="5" fill={C.peri} />
    </svg>
  );
}

/**
 * Two cassette reels joined by tape: a small decorative mark for slide footers (it
 * replaced a paper-plane icon that people took for a share button). The reels turn
 * slowly in the live story; thumbnails and exports show them still.
 */
export function TapeReels({ color, className = '' }: { color: string; className?: string }) {
  const reel = (cx: number) => (
    <g className="reel-turn">
      <circle cx={cx} cy="10" r="7.5" stroke={color} strokeWidth="2" fill="none" />
      <circle cx={cx} cy="10" r="2.6" fill={color} />
      {/* Short teeth around the hub, like a real cassette reel. */}
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <line
          key={a}
          x1={cx}
          y1="7.2"
          x2={cx}
          y2="5.6"
          stroke={color}
          strokeWidth="1.4"
          strokeLinecap="round"
          transform={`rotate(${a} ${cx} 10)`}
        />
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 40 20" className={`h-5 w-10 shrink-0 ${className}`} aria-hidden fill="none">
      <path d="M8 17.5 H32" stroke={color} strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      {reel(9)}
      {reel(31)}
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
