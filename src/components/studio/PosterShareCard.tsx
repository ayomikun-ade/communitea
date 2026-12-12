'use client';

import { forwardRef, useMemo } from 'react';
import type { DeckJSON } from '@/lib/schema/deck';
import { deckTitle } from '@/lib/deck/kind';
import type { ExportAspectRatio } from '@/lib/export/png-exporter';
import { sanitizeDeckForDisplay } from '@/lib/text/emoji';
import { compactCount } from '@/lib/text/number';
import { C, Orbits, Starburst, TapeBand } from '@/components/poster/motifs';
import { LogoMark } from '@/components/brand/LogoMark';

const RATIO: Record<ExportAspectRatio, string> = {
  story: '9 / 16',
  square: '1 / 1',
  wide: '1200 / 630',
};

// Preview widths; the PNG exporter scales up from whatever is on screen.
const WIDTH: Record<ExportAspectRatio, string> = {
  story: 'max-w-[360px]',
  square: 'max-w-[480px]',
  wide: 'max-w-[640px]',
};

/**
 * PNG share card for the Poster themes. Sizes are in container units (cqw)
 * so the layout is identical at preview size and at export resolution.
 */
export const PosterShareCard = forwardRef<
  HTMLDivElement,
  { deck: DeckJSON; dark: boolean; ratio: ExportAspectRatio }
>(function PosterShareCard({ deck: rawDeck, dark, ratio }, ref) {
  const deck = useMemo(() => sanitizeDeckForDisplay(rawDeck), [rawDeck]);
  const { meta, telemetry, leaderboard, narrative, lexicon } = deck;
  const wide = ratio === 'wide';
  const story = ratio === 'story';
  const top = leaderboard.slice(0, 3);
  const words =
    lexicon.topWords
      .slice(0, 5)
      .map((w) => w.word)
      .join(' • ') + ' •';

  // By overall length, then shrunk so the longest word fits on one line (caps ≈ 0.86em/char).
  const title = deckTitle(deck);
  const byLength = title.length > 16 ? (wide ? 6.5 : 10) : wide ? 8.5 : 13;
  const longestWord = Math.max(1, ...title.split(/\s+/).map((w) => w.length));
  const usable = wide ? 58 : 84; // cqw available for the title
  const nameSize = Math.min(byLength, usable / (longestWord * 0.86));

  const stats = [
    { label: 'Messages', value: compactCount(telemetry.totalMessages) },
    { label: 'Active days', value: compactCount(telemetry.activeDays) },
    { label: 'Members', value: String(telemetry.activeMembers) },
  ];

  return (
    // Outer ring is preview-only: the PNG captures the inner (ref) node.
    <div className={`w-full rounded-3xl ring-1 ring-cream/15 ${WIDTH[ratio]}`}>
      <div
        ref={ref}
        className="relative w-full overflow-hidden rounded-3xl"
        style={{
          aspectRatio: RATIO[ratio],
          background: dark ? C.ink : C.navy,
          color: C.cream,
          containerType: 'inline-size',
        }}
      >
        <div
          className="absolute"
          style={{
            right: '-22cqw',
            top: wide ? '-30cqw' : '-12cqw',
            width: '75cqw',
            height: '75cqw',
          }}
        >
          <Orbits className="inset-0 h-full w-full opacity-70" />
        </div>

        <Starburst
          fill={C.green}
          className="z-10"
          style={{
            right: wide ? '5cqw' : '6cqw',
            top: wide ? '6cqw' : story ? '16cqw' : '12cqw',
            width: wide ? '19cqw' : '30cqw',
            height: wide ? '19cqw' : '30cqw',
            transform: 'rotate(-10deg)',
          }}
        >
          <span
            className="font-poster leading-none"
            style={{ color: C.ink, fontSize: wide ? '5.5cqw' : '9cqw' }}
          >
            {narrative.chaosScore}
          </span>
          <span
            className="font-black uppercase tracking-widest"
            style={{ color: C.ink, fontSize: wide ? '1.3cqw' : '2.1cqw' }}
          >
            chaos / 100
          </span>
        </Starburst>

        <div
          className="relative z-10 flex h-full flex-col"
          style={{
            padding: wide ? '4.5cqw 5cqw' : '7cqw',
            gap: wide ? '2cqw' : story ? '5.5cqw' : '4cqw',
          }}
        >
          {/* header */}
          <div className="flex items-center" style={{ gap: '2cqw' }}>
            <LogoMark size={wide ? '4.5cqw' : '8cqw'} />
            <span className="font-bold" style={{ fontSize: wide ? '1.8cqw' : '3.2cqw' }}>
              LetsRecap
            </span>
          </div>

          <div
            className={wide ? 'mt-auto' : story ? 'mt-[26cqw]' : 'mt-[8cqw]'}
            style={{ maxWidth: wide ? '62%' : '100%' }}
          >
            <p
              className="font-mono-code"
              style={{ color: C.peri, fontSize: wide ? '1.5cqw' : '2.6cqw' }}
            >
              {meta.dateRange.start} → {meta.dateRange.end}
            </p>
            <h2
              className="font-poster break-words uppercase"
              style={{
                fontSize: `${nameSize}cqw`,
                lineHeight: 0.92,
                marginTop: '1cqw',
              }}
            >
              {title}
            </h2>
            <p
              className="font-poster leading-none"
              style={{ color: C.green, fontSize: wide ? '5cqw' : '9cqw' }}
            >
              Rewound.
            </p>
            {story && (
              <p
                className="font-semibold"
                style={{
                  fontSize: '3.4cqw',
                  marginTop: '4cqw',
                  lineHeight: 1.35,
                }}
              >
                {narrative.tagline}
              </p>
            )}
          </div>

          {/* stats */}
          <div
            className="grid grid-cols-3"
            style={{ gap: '3cqw', maxWidth: wide ? '62%' : '100%' }}
          >
            {stats.map((s) => (
              <div key={s.label}>
                <p
                  className="font-poster leading-none"
                  style={{ fontSize: wide ? '3.6cqw' : '7cqw' }}
                >
                  {s.value}
                </p>
                <p
                  className="font-black uppercase tracking-widest"
                  style={{
                    color: C.peri,
                    fontSize: wide ? '1.2cqw' : '2.1cqw',
                    marginTop: '1cqw',
                  }}
                >
                  {s.label}
                </p>
              </div>
            ))}
          </div>

          {/* top talkers */}
          {ratio !== 'square' && top.length > 0 && (
            <ol
              className={wide ? 'absolute' : ''}
              style={
                wide
                  ? {
                      right: '5cqw',
                      bottom: '13cqw',
                      width: '30%',
                      display: 'grid',
                      gap: '1.2cqw',
                    }
                  : { display: 'grid', gap: story ? '3.4cqw' : '2.4cqw' }
              }
            >
              {top.map((m, i) => (
                <li
                  key={m.name}
                  className="flex items-center"
                  style={{ gap: wide ? '1.4cqw' : '3cqw' }}
                >
                  <span
                    className="font-poster"
                    style={{
                      fontSize: wide ? '2.4cqw' : '5.5cqw',
                      width: wide ? '2.4cqw' : '5cqw',
                    }}
                  >
                    {i + 1}
                  </span>
                  <span
                    className="font-poster truncate uppercase"
                    style={{
                      background: i === 0 ? C.green : C.cream,
                      color: C.ink,
                      padding: '0.3cqw 1.6cqw',
                      fontSize: wide ? '1.8cqw' : '3.8cqw',
                      transform: `rotate(${i % 2 === 0 ? -1.5 : 1}deg)`,
                    }}
                  >
                    {m.name}
                  </span>
                  <span
                    className="font-poster ml-auto"
                    style={{
                      color: C.peri,
                      fontSize: wide ? '1.8cqw' : '3.8cqw',
                    }}
                  >
                    {m.pct}%
                  </span>
                </li>
              ))}
            </ol>
          )}

          <div style={{ height: wide ? '7cqw' : '14cqw' }} className={wide ? '' : 'mt-auto'} />
        </div>

        <div className="absolute inset-x-0 bottom-0" style={{ height: wide ? '11cqw' : '20cqw' }}>
          <TapeBand
            text={words.length > 2 ? words : 'RECEIPTS • ROASTS • 3AM MELTDOWNS •'}
            bg={C.cobalt}
            fg={C.cream}
            rotate={-4}
            top="30%"
            fontSize={wide ? '2.4cqw' : '4.4cqw'}
          />
        </div>
      </div>
    </div>
  );
});
