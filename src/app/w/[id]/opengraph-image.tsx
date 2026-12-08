import { ImageResponse } from 'next/og';
import { getDemoDeck } from '@/lib/demo/demos';
import { deckStorage } from '@/lib/storage/local-store';
import { stripEmoji } from '@/lib/text/emoji';

export const runtime = 'nodejs';
export const alt = 'CommuniTea group chat recap';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const C = {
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

function starPoints(spikes: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / spikes - Math.PI / 2;
    pts.push(`${(100 + r * Math.cos(a)).toFixed(1)},${(100 + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const demo = getDemoDeck(id);
  const record = demo ? null : await deckStorage.get(id);
  const deck = demo ?? record?.deck ?? null;

  const groupName = stripEmoji(deck?.meta.groupName ?? '') || 'COMMUNITEA';
  const chaosRank = stripEmoji(deck?.narrative.chaosRank ?? 'Group chat recap');
  const chaosScore = deck?.narrative.chaosScore ?? 85;
  const totalMessages = deck?.telemetry.totalMessages.toLocaleString() ?? '0';
  const activeDays = deck?.telemetry.activeDays ?? 0;
  const topTalker = stripEmoji(deck?.leaderboard[0]?.name ?? '') || 'N/A';

  const stat = (label: string, value: string, accent = false) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', fontSize: 18, fontWeight: 800, letterSpacing: 3, color: C.peri }}>
        {label}
      </div>
      <div style={{ display: 'flex', fontSize: 44, fontWeight: 900, color: accent ? C.green : C.cream }}>
        {value}
      </div>
    </div>
  );

  const fontData = await loadPosterFont();
  const fonts = fontData
    ? [{ name: 'Archivo Black', data: fontData, weight: 400 as const, style: 'normal' as const }]
    : undefined;
  const display = fontData ? 'Archivo Black' : 'sans-serif';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: C.ink,
          color: C.cream,
          padding: '56px 64px',
          fontFamily: display,
          overflow: 'hidden',
        }}
      >
        {/* tape band */}
        <div
          style={{
            display: 'flex',
            position: 'absolute',
            left: -100,
            top: 560,
            width: 1500,
            padding: '12px 0',
            backgroundColor: C.cobalt,
            color: C.cream,
            fontSize: 26,
            fontWeight: 900,
            letterSpacing: 2,
            transform: 'rotate(-4deg)',
            whiteSpace: 'nowrap',
          }}
        >
          {`${totalMessages} MESSAGES • ${activeDays} DAYS • ${chaosRank.toUpperCase()} • `.repeat(4)}
        </div>

        {/* chaos starburst */}
        <div
          style={{
            display: 'flex',
            position: 'absolute',
            right: 70,
            top: 60,
            width: 230,
            height: 230,
            transform: 'rotate(-10deg)',
          }}
        >
          <svg width="230" height="230" viewBox="0 0 200 200">
            <polygon points={starPoints(16, 100, 78)} fill={C.green} />
          </svg>
          <div
            style={{
              display: 'flex',
              position: 'absolute',
              top: 0,
              left: 0,
              width: 230,
              height: 230,
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: C.ink,
            }}
          >
            <div style={{ display: 'flex', fontSize: 72, fontWeight: 900, lineHeight: 1 }}>{chaosScore}</div>
            <div style={{ display: 'flex', fontSize: 16, fontWeight: 900, letterSpacing: 2 }}>CHAOS / 100</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <svg width="48" height="48" viewBox="0 0 100 100">
            <path d="M50 4 C50 4 84 40 84 62 A34 34 0 0 1 16 62 C16 40 50 4 50 4 Z" fill={C.cobalt} />
            <path d="M24 80 L10 97 L40 89 Z" fill={C.cobalt} />
            <ellipse cx="33" cy="44" rx="5" ry="9" fill={C.cream} fillOpacity="0.55" />
            <circle cx="37" cy="64" r="5.5" fill={C.green} />
            <circle cx="50" cy="64" r="5.5" fill={C.green} />
            <circle cx="63" cy="64" r="5.5" fill={C.green} />
          </svg>
          <div style={{ display: 'flex', fontSize: 28 }}>
            Communi<span style={{ color: C.green }}>Tea</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 820, marginTop: -40 }}>
          <div style={{ display: 'flex', fontSize: 88, fontWeight: 900, lineHeight: 0.95, textTransform: 'uppercase' }}>
            {groupName.slice(0, 26)}
          </div>
          <div style={{ display: 'flex', fontSize: 72, fontWeight: 900, color: C.green, lineHeight: 1.05 }}>
            Spilled.
          </div>
        </div>

        <div style={{ display: 'flex', gap: 64, marginBottom: 40 }}>
          {stat('MESSAGES', totalMessages)}
          {stat('TOP TALKER', topTalker.slice(0, 14), true)}
          {stat('ACTIVE DAYS', String(activeDays))}
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
