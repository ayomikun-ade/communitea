import { ImageResponse } from 'next/og';
import { getDemoDeck } from '@/lib/demo/demos';
import { deckStorage } from '@/lib/storage/local-store';

export const runtime = 'nodejs';
export const alt = 'CommuniTea Group Chat Wrapped';
export const size = { width: 1200, height: 630 };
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

  const groupName = deck?.meta.groupName ?? 'COMMUNITEA WRAPPED';
  const chaosRank = deck?.narrative.chaosRank ?? 'Group Chat Wrapped';
  const chaosScore = deck?.narrative.chaosScore ?? 85;
  const totalMessages = deck?.telemetry.totalMessages.toLocaleString() ?? '0';
  const topTalker = deck?.leaderboard[0]?.name ?? 'N/A';
  const topEmoji = deck?.lexicon.topEmojis[0]?.emoji ?? '☕';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#FACC15',
          color: '#09090B',
          padding: '56px',
          border: '14px solid #09090B',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div
            style={{
              display: 'flex',
              backgroundColor: '#09090B',
              color: '#FFFFFF',
              padding: '10px 20px',
              fontSize: 22,
              fontWeight: 900,
              letterSpacing: '0.08em',
            }}
          >
            COMMUNITEA WRAPPED
          </div>
          <div
            style={{
              display: 'flex',
              backgroundColor: '#FFFFFF',
              border: '4px solid #09090B',
              padding: '10px 20px',
              fontSize: 24,
              fontWeight: 900,
            }}
          >
            CHAOS {chaosScore}/100
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', fontSize: 74, fontWeight: 900, lineHeight: 1.02 }}>
            {groupName.slice(0, 28)}
          </div>
          <div style={{ display: 'flex', fontSize: 32, fontWeight: 800, color: '#27272A' }}>
            {chaosRank}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '20px' }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#FFFFFF',
              border: '4px solid #09090B',
              padding: '18px 26px',
              flex: 1,
            }}
          >
            <div style={{ display: 'flex', fontSize: 16, fontWeight: 800, color: '#52525B' }}>
              MESSAGES
            </div>
            <div style={{ display: 'flex', fontSize: 36, fontWeight: 900 }}>{totalMessages}</div>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#FFFFFF',
              border: '4px solid #09090B',
              padding: '18px 26px',
              flex: 1,
            }}
          >
            <div style={{ display: 'flex', fontSize: 16, fontWeight: 800, color: '#52525B' }}>
              TOP TALKER
            </div>
            <div style={{ display: 'flex', fontSize: 36, fontWeight: 900 }}>{topTalker}</div>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#FFFFFF',
              border: '4px solid #09090B',
              padding: '18px 26px',
              width: '210px',
            }}
          >
            <div style={{ display: 'flex', fontSize: 16, fontWeight: 800, color: '#52525B' }}>
              TOP EMOJI
            </div>
            <div style={{ display: 'flex', fontSize: 36, fontWeight: 900 }}>{topEmoji}</div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
