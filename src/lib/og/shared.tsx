/** Shared pieces for the generated social preview images (next/og, satori). */

export const OG_SIZE = { width: 1200, height: 630 };

export const C = {
  ink: '#0B0B12',
  navy: '#0B1033',
  cobalt: '#2B3BFF',
  green: '#2BD96B',
  cream: '#F3EFE4',
  peri: '#9AA6FF',
};

// Archivo Black for the poster headline type. Fetched once per server process from
// Google Fonts (the documented approach for next/og); falls back to the default font.
let posterFont: Promise<ArrayBuffer | null> | null = null;
function loadPosterFont(): Promise<ArrayBuffer | null> {
  posterFont ??= (async () => {
    try {
      const css = await (
        await fetch('https://fonts.googleapis.com/css2?family=Archivo+Black', {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; og-image)' },
        })
      ).text();
      const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
      if (!url) return null;
      return await (await fetch(url)).arrayBuffer();
    } catch {
      return null;
    }
  })();
  return posterFont;
}

/** Font options for ImageResponse plus the family name to use in styles. */
export async function posterFontOptions() {
  const data = await loadPosterFont();
  return {
    fonts: data
      ? [{ name: 'Archivo Black', data, weight: 400 as const, style: 'normal' as const }]
      : undefined,
    family: data ? 'Archivo Black' : 'sans-serif',
  };
}

export function starPoints(spikes: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    pts.push(`${(100 + r * Math.cos(a)).toFixed(1)},${(100 + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/** The Tape bubble mark as inline SVG (satori can't import the React component's hooks-free SVG reliably). */
export function OgLogoMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <path
        d="M20 10 H80 A14 14 0 0 1 94 24 V66 A14 14 0 0 1 80 80 H40 L16 96 L22 80 H20 A14 14 0 0 1 6 66 V24 A14 14 0 0 1 20 10 Z"
        fill={C.cobalt}
      />
      <rect x="17" y="22" width="66" height="34" rx="8" fill={C.cream} />
      <circle cx="35" cy="39" r="9" fill={C.cobalt} />
      <circle cx="65" cy="39" r="9" fill={C.cobalt} />
      <circle cx="35" cy="39" r="3.6" fill={C.green} />
      <circle cx="65" cy="39" r="3.6" fill={C.green} />
      <rect x="44" y="35.5" width="12" height="7" rx="2" fill={C.cobalt} fillOpacity="0.55" />
      <path d="M33 72 L37 62 H63 L67 72 Z" fill={C.cream} fillOpacity="0.28" />
    </svg>
  );
}

/** Logo + two-tone wordmark row used at the top of every preview image. */
export function OgBrand() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <OgLogoMark size={48} />
      <div style={{ display: 'flex', fontSize: 28, color: C.cream }}>
        Lets<span style={{ color: C.green }}>Recap</span>
      </div>
    </div>
  );
}
