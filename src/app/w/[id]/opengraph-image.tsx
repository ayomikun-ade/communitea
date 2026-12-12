import { ImageResponse } from 'next/og';
import { getDemoDeck } from '@/lib/demo/demos';
import { deckStorage } from '@/lib/storage';
import { stripEmoji } from '@/lib/text/emoji';
import { compactCount } from '@/lib/text/number';
import { deckTitle } from '@/lib/deck/kind';
import { C, OG_SIZE, OgBrand, posterFontOptions, starPoints } from '@/lib/og/shared';

export const runtime = 'nodejs';
export const alt = 'LetsRecap group chat recap';
export const size = OG_SIZE;
export const contentType = 'image/png';

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const demo = getDemoDeck(id);
  const record = demo ? null : await deckStorage.get(id);
  const deck = demo ?? record?.deck ?? null;

  const groupName = stripEmoji(deck ? deckTitle(deck) : '') || 'LETSRECAP';
  const chaosRank = stripEmoji(deck?.narrative.chaosRank ?? 'Group chat recap');
  const chaosScore = deck?.narrative.chaosScore ?? 85;
  const totalMessages = compactCount(deck?.telemetry.totalMessages ?? 0);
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

  const { fonts, family: display } = await posterFontOptions();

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

        <OgBrand />

        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 820, marginTop: -40 }}>
          <div style={{ display: 'flex', fontSize: 88, fontWeight: 900, lineHeight: 0.95, textTransform: 'uppercase' }}>
            {groupName.slice(0, 26)}
          </div>
          <div style={{ display: 'flex', fontSize: 72, fontWeight: 900, color: C.green, lineHeight: 1.05 }}>
            Rewound.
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
