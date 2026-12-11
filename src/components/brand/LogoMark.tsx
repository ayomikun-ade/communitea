/**
 * LetsRecap logo mark ("Tape bubble"): a cassette tape shaped like a speech bubble, the
 * group chat on tape, ready to rewind. Keep in sync with src/app/icon.svg (favicon), the
 * Apple icon and the OG copy in src/lib/og/shared.tsx, which can't import components.
 */
export const LOGO_COLORS = {
  body: '#2B3BFF',
  hub: '#2BD96B',
  label: '#F3EFE4',
} as const;

export const LOGO_BUBBLE_PATH =
  'M20 10 H80 A14 14 0 0 1 94 24 V66 A14 14 0 0 1 80 80 H40 L16 96 L22 80 H20 A14 14 0 0 1 6 66 V24 A14 14 0 0 1 20 10 Z';

export function LogoMark({
  size,
  className = '',
  title,
  inverse = false,
}: {
  /** Pixel size, or any CSS length (e.g. '8cqw'). */
  size: number | string;
  className?: string;
  /** Accessible name; omit when a visible wordmark sits next to it. */
  title?: string;
  /** Cream cassette with a cobalt label, for use on cobalt backgrounds. */
  inverse?: boolean;
}) {
  const body = inverse ? LOGO_COLORS.label : LOGO_COLORS.body;
  const label = inverse ? LOGO_COLORS.body : LOGO_COLORS.label;
  const hub = inverse ? LOGO_COLORS.body : LOGO_COLORS.hub;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      style={{ width: size, height: size, overflow: 'visible' }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d={LOGO_BUBBLE_PATH} fill={body} />
      {/* The label window, with the two reels showing through. */}
      <rect x="17" y="22" width="66" height="34" rx="8" fill={label} />
      <circle cx="35" cy="39" r="9" fill={body} />
      <circle cx="65" cy="39" r="9" fill={body} />
      <circle cx="35" cy="39" r="3.6" fill={hub} />
      <circle cx="65" cy="39" r="3.6" fill={hub} />
      <rect x="44" y="35.5" width="12" height="7" rx="2" fill={body} opacity="0.55" />
      {/* The tape guard along the bottom edge. */}
      <path d="M33 72 L37 62 H63 L67 72 Z" fill={label} opacity="0.28" />
    </svg>
  );
}
