/**
 * CommuniTea logo mark ("Tea Drop"): a tea droplet shaped like a speech bubble, with
 * typing dots. Keep in sync with src/app/icon.svg (favicon) and the copies inlined in
 * the OG / Apple icon images, which can't import components.
 */
export const LOGO_COLORS = {
  drop: '#2B3BFF',
  dots: '#2BD96B',
  shine: '#F3EFE4',
} as const;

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
  /** Cream drop with cobalt dots, for use on cobalt backgrounds. */
  inverse?: boolean;
}) {
  const drop = inverse ? LOGO_COLORS.shine : LOGO_COLORS.drop;
  const dots = inverse ? LOGO_COLORS.drop : LOGO_COLORS.dots;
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
      <path d="M50 4 C50 4 84 40 84 62 A34 34 0 0 1 16 62 C16 40 50 4 50 4 Z" fill={drop} />
      <path d="M24 80 L10 97 L40 89 Z" fill={drop} />
      {!inverse && (
        <ellipse
          cx="34"
          cy="44"
          rx="5"
          ry="9"
          transform="rotate(28 34 44)"
          fill={LOGO_COLORS.shine}
          opacity="0.55"
        />
      )}
      <circle cx="37" cy="64" r="5.5" fill={dots} />
      <circle cx="50" cy="64" r="5.5" fill={dots} />
      <circle cx="63" cy="64" r="5.5" fill={dots} />
    </svg>
  );
}
