'use client';

import {
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { Send } from '@/components/ui/icons';
import type { CaptionSlide, DeckJSON, LeaderboardEntry, VersusStat } from '@/lib/schema/deck';
import { deckTitle, duoPair, isDuoDeck } from '@/lib/deck/kind';
import { formatMins } from '@/lib/narrative/deterministic';
import { AwardIcon } from '@/components/poster/AwardIcon';
import { CountUp } from '@/components/poster/CountUp';
import { EmojiArt } from '@/components/poster/EmojiArt';
import { sanitizeDeckForDisplay } from '@/lib/text/emoji';
import { C, Orbits, Squiggle, Starburst, TapeBand } from '@/components/poster/motifs';
import { OnCobaltContext, PlaybackContext, StoryBar } from '@/components/poster/SlidePosition';
import { Letters, letterCount } from '@/components/poster/Letters';
import { storySlides, type SlideId } from './slides';

/**
 * "Poster" / "Poster Dark" themes — bold Instagram-story poster layouts:
 * cobalt / acid green / cream / ink, oversized type, tape bands, orbit rings.
 */

interface Props {
  deck: DeckJSON;
  slideId: SlideId;
  /** 'poster-dark' keeps every surface dark; cream becomes an accent only. */
  dark?: boolean;
}

type V = { dark: boolean };

/**
 * Entrance animation for one element in the live story (see [data-anim] in globals.css).
 * Spread it in place of `style`: {...enter('rise', 300, { color })}. Thumbnails, the share
 * card and PNG exports ignore it, so the finished layout is what they always show.
 */
function enter(kind: string, delay: number, style?: CSSProperties) {
  return {
    'data-anim': kind,
    style: { ...style, animationDelay: `${Math.round(delay)}ms` },
  };
}

/** Delay (ms) for the n-th item of a list that starts animating at `start`. */
const stagger = (start: number, n: number, gap = 110) => start + n * gap;

/* ------------------------------------------------------------------ */
/* Slides                                                              */
/* ------------------------------------------------------------------ */

/** Cover title size (px): by overall length, then shrunk so the longest word fits on one line. */
function titleSize(text: string): number {
  const byLength = text.length <= 10 ? 56 : text.length <= 18 ? 44 : 34;
  const longestWord = Math.max(1, ...text.split(/\s+/).map((w) => w.length));
  // 312px of usable width; Archivo Black caps average about 0.86em per character (wide letters like W, M, N).
  return Math.max(22, Math.min(byLength, Math.floor(312 / (longestWord * 0.86))));
}

function CoverSlide({ deck }: { deck: DeckJSON } & V) {
  const { meta, narrative } = deck;
  const title = deckTitle(deck);
  // One-to-one chats: the AI's nickname for the pair goes under the names.
  const pairName = isDuoDeck(deck) ? narrative.story?.duoNicknames?.[0]?.nickname : undefined;
  return (
    <>
      <Orbits className="-right-28 -top-2 h-[320px] w-[320px] opacity-90" anim="fade" />

      <StoryBar tone="light" />

      <div className="relative z-10 mt-auto">
        <p
          className="font-mono-code text-[11px] uppercase tracking-widest"
          {...enter('rise', 150, { color: C.peri })}
        >
          {meta.dateRange.start} → {meta.dateRange.end}
        </p>
        <h1
          className="font-poster mt-2 break-words uppercase leading-[0.92]"
          style={{ color: C.cream, fontSize: titleSize(title) }}
        >
          <Letters
            text={title}
            baseDelay={250}
            step={Math.min(28, 600 / Math.max(1, title.length))}
          />
        </h1>
        {pairName && (
          <p
            className="font-poster mt-1 text-lg leading-tight"
            {...enter('rise', 800, { color: C.peri })}
          >
            &ldquo;{pairName}&rdquo;
          </p>
        )}
        <p
          className="font-poster mt-1 origin-left text-[40px] leading-none"
          {...enter('slam', 950, { color: C.green })}
        >
          Rewound.
        </p>
      </div>

      <Starburst
        fill={C.green}
        className="right-6 top-[15%] z-10 h-32 w-32"
        style={{ transform: 'rotate(-10deg)' }}
        anim="pop"
        delay={650}
      >
        <span className="font-poster text-4xl leading-none" style={{ color: C.ink }}>
          <CountUp value={narrative.chaosScore} />
        </span>
        <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: C.ink }}>
          chaos / 100
        </span>
      </Starburst>

      <div className="relative z-10 mt-6 space-y-4">
        <span
          className="font-poster inline-block rounded-full px-3 py-1 text-xs uppercase"
          {...enter('pop', 1150, { background: C.cobalt, color: C.cream })}
        >
          {narrative.chaosRank}
        </span>
        <p
          className="text-sm font-semibold leading-snug"
          {...enter('rise', 1250, { color: C.cream })}
        >
          {narrative.tagline}
        </p>
        <div className="flex items-center justify-between gap-3" {...enter('rise', 1350)}>
          <span
            className="rounded-full border px-4 py-1.5 text-[11px] font-bold"
            style={{ borderColor: `${C.cream}66`, color: C.cream }}
          >
            {meta.dateRange.days} days of receipts →
          </span>
          <Send className="h-5 w-5" style={{ color: C.cream }} aria-hidden />
        </div>
      </div>
    </>
  );
}

function numberSize(text: string) {
  if (text.length <= 5) return 'text-[96px]';
  if (text.length <= 7) return 'text-[76px]';
  return 'text-[58px]';
}

function VolumeSlide({ deck, dark }: { deck: DeckJSON } & V) {
  const { telemetry, lexicon } = deck;
  const duo = isDuoDeck(deck);
  const total = telemetry.totalMessages.toLocaleString();
  const words =
    lexicon.topWords.length > 0
      ? lexicon.topWords
          .slice(0, 5)
          .map((w) => w.word)
          .join(' • ') + ' •'
      : 'lol • omg • wait • who • abeg •';

  return (
    <>
      <StoryBar tone="light" />

      <div className="relative z-10 mt-8">
        <p
          className="font-poster text-2xl leading-none"
          {...enter('rise', 150, { color: C.green })}
        >
          {duo ? 'You two sent' : 'You lot sent'}
        </p>
        <h2
          className={`font-poster mt-2 origin-left leading-[0.9] tracking-tighter ${numberSize(total)}`}
          {...enter('slam', 300, { color: C.cream })}
        >
          <CountUp value={telemetry.totalMessages} duration={1400} />
        </h2>
        <p
          className="font-poster mt-2 text-2xl leading-tight"
          {...enter('rise', 700, { color: C.cream })}
        >
          messages in{' '}
          <span className="rounded-md px-1.5" style={{ background: dark ? C.cobalt : C.ink }}>
            {telemetry.activeDays} days
          </span>
        </p>
      </div>

      {/* Tape bands: the stats are the decoration */}
      <TapeBand
        text={`${telemetry.avgMessagesPerDay} A DAY • ${telemetry.mediaPct}% MEDIA • ${telemetry.totalStickers.toLocaleString()} STICKERS •`}
        bg={dark ? C.cobalt : C.ink}
        fg={C.cream}
        rotate={9}
        top="50%"
        anim="sweep"
        delay={850}
      />
      <TapeBand
        text={words}
        bg={C.green}
        fg={C.ink}
        rotate={-13}
        top="57%"
        className="shadow-lg"
        anim="sweep"
        delay={1000}
      />
      <TapeBand
        text={`THIS MESSAGE WAS DELETED ×${telemetry.deletedCount} •`}
        bg={dark ? C.peri : C.cream}
        fg={dark ? C.ink : C.cobalt}
        rotate={-3}
        top="74%"
        anim="sweep"
        delay={1150}
      />

      {captionFor(deck, 'volume') ? (
        <Caption
          text={captionFor(deck, 'volume')!}
          fg={C.cream}
          bg={dark ? `${C.cream}17` : `${C.ink}59`}
          accent={C.green}
          className="mt-auto"
          delay={1350}
        />
      ) : (
        <p
          className="relative z-10 mt-auto self-end text-[11px] font-bold"
          {...enter('rise', 1350, { color: C.cream })}
        >
          {duo
            ? 'Just the two of you'
            : `${telemetry.activeMembers} members • ${telemetry.departedMembers} escaped`}
        </p>
      )}
    </>
  );
}

function LeaderboardSlide({ deck, dark }: { deck: DeckJSON } & V) {
  const { leaderboard, telemetry } = deck;
  const top = leaderboard.slice(0, 5);
  const max = top[0]?.messages || 1;
  const P = dark
    ? {
        text: C.cream,
        accent: C.green,
        tagBg: C.cream,
        tagFg: C.ink,
        bar: C.green,
        pct: C.peri,
        muted: `${C.cream}80`,
        track: `${C.cream}1A`,
      }
    : {
        text: C.ink,
        accent: C.cobalt,
        tagBg: C.ink,
        tagFg: C.cream,
        bar: C.cobalt,
        pct: C.cobalt,
        muted: `${C.ink}99`,
        track: `${C.ink}1A`,
      };

  return (
    <>
      <Squiggle
        className="-right-24 -top-16 h-48 w-48 opacity-80"
        color={dark ? C.cobalt : C.green}
      />

      <StoryBar tone={dark ? 'light' : 'dark'} />

      <div className="relative z-10 mt-6">
        <h2 className="font-poster text-[46px] leading-[0.92]" style={{ color: P.text }}>
          <Letters text="Who never" />
          <br />
          <span style={{ color: P.accent }}>
            <Letters text="shuts up?" from={letterCount('Who never')} />
          </span>
        </h2>
      </div>

      <ol className="relative z-10 my-auto space-y-3 pt-4">
        {top.map((m, i) => {
          const first = i === 0;
          return (
            <li
              key={m.name}
              className="grid grid-cols-[34px_1fr_auto] items-center gap-3"
              {...enter('left', stagger(550, i, 120))}
            >
              <span className="font-poster text-3xl leading-none" style={{ color: P.text }}>
                {i + 1}
              </span>
              <div className="min-w-0">
                <span
                  className={`font-poster inline-block max-w-full truncate px-2 py-0.5 uppercase ${
                    first ? 'text-xl' : 'text-base'
                  }`}
                  style={{
                    background: first ? C.green : P.tagBg,
                    color: first ? C.ink : P.tagFg,
                    transform: `rotate(${i % 2 === 0 ? -1.5 : 1}deg)`,
                  }}
                >
                  {m.name}
                </span>
                <div className="mt-1.5 h-1.5 w-full rounded-full" style={{ background: P.track }}>
                  <div
                    className="h-full rounded-full"
                    {...enter('grow-x', stagger(700, i, 120), {
                      width: `${Math.max(6, Math.round((m.messages / max) * 100))}%`,
                      background: P.bar,
                    })}
                  />
                </div>
              </div>
              <div className="text-right">
                <p className="font-poster text-xl leading-none" style={{ color: P.pct }}>
                  {m.pct}%
                </p>
                <p className="font-mono-code text-[10px] font-bold" style={{ color: P.muted }}>
                  {m.messages.toLocaleString()}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {captionFor(deck, 'leaderboard') ? (
        <Caption
          text={captionFor(deck, 'leaderboard')!}
          fg={P.text}
          bg={dark ? `${C.cream}17` : `${C.ink}12`}
          accent={P.accent}
          delay={1250}
        />
      ) : (
        <div
          className="relative z-10 flex items-center justify-between gap-3"
          {...enter('rise', 1250)}
        >
          <span
            className="rounded-full border px-4 py-1.5 text-[11px] font-bold"
            style={{ borderColor: P.text, color: P.text }}
          >
            {telemetry.totalMessages.toLocaleString()} msgs total
          </span>
          <span className="text-[11px] font-bold" style={{ color: P.muted }}>
            % of all messages
          </span>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Surfaces & palettes                                                 */
/* ------------------------------------------------------------------ */

type SurfaceKey = 'navy' | 'ink' | 'cobalt' | 'green' | 'cream' | 'grid' | 'gridDark';

const SURFACES: Record<SurfaceKey, { className: string; style?: CSSProperties; light: boolean }> = {
  navy: { className: '', style: { background: C.navy }, light: false },
  ink: { className: '', style: { background: C.ink }, light: false },
  cobalt: { className: '', style: { background: C.cobalt }, light: false },
  green: { className: '', style: { background: C.green }, light: true },
  cream: { className: '', style: { background: C.cream }, light: true },
  grid: { className: 'poster-grid', light: true },
  gridDark: { className: 'poster-grid-dark', light: false },
};

// Background per slide, chosen so neighbouring slides never share a surface.
const LAYOUT: Record<'light' | 'dark', Record<SlideId, SurfaceKey>> = {
  light: {
    cover: 'navy',
    volume: 'cobalt',
    months: 'grid',
    clock: 'navy',
    week: 'cobalt',
    loudest: 'green',
    days: 'navy',
    leaderboard: 'grid',
    versus: 'grid',
    mvp: 'cobalt',
    cast: 'navy',
    duos: 'cobalt',
    emoji: 'cream',
    lore: 'navy',
    highlights: 'cobalt',
    awards: 'green',
    awardsMore: 'navy',
    receipt: 'cobalt',
  },
  dark: {
    cover: 'ink',
    volume: 'navy',
    months: 'gridDark',
    clock: 'navy',
    week: 'gridDark',
    loudest: 'ink',
    days: 'navy',
    leaderboard: 'gridDark',
    versus: 'gridDark',
    mvp: 'cobalt',
    cast: 'navy',
    duos: 'ink',
    emoji: 'navy',
    lore: 'gridDark',
    highlights: 'navy',
    awards: 'ink',
    awardsMore: 'navy',
    receipt: 'cobalt',
  },
};

interface Palette {
  light: boolean;
  fg: string;
  accent: string;
  hi: string;
  hiFg: string;
  tagBg: string;
  tagFg: string;
  bar: string;
  muted: string;
  track: string;
}

function paletteFor(key: SurfaceKey): Palette {
  if (SURFACES[key].light) {
    const onGreen = key === 'green';
    return {
      light: true,
      fg: C.ink,
      accent: C.cobalt,
      hi: onGreen ? C.cobalt : C.green,
      hiFg: onGreen ? C.cream : C.ink,
      tagBg: C.ink,
      tagFg: C.cream,
      bar: C.cobalt,
      muted: `${C.ink}99`,
      track: `${C.ink}1A`,
    };
  }
  return {
    light: false,
    fg: C.cream,
    accent: C.green,
    hi: C.green,
    hiFg: C.ink,
    tagBg: C.cream,
    tagFg: C.ink,
    bar: C.green,
    muted: `${C.cream}99`,
    track: `${C.cream}1F`,
  };
}

type SP = { deck: DeckJSON; p: Palette };

function Title({ p, top, bottom }: { p: Palette; top: string; bottom: string }) {
  return (
    <h2
      className="font-poster relative z-10 mt-6 text-[44px] leading-[0.92]"
      style={{ color: p.fg }}
    >
      <Letters text={top} />
      <br />
      <span style={{ color: p.accent }}>
        <Letters text={bottom} from={letterCount(top)} />
      </span>
    </h2>
  );
}

function Pill({ p, children }: { p: Palette; children: ReactNode }) {
  return (
    <span
      className="rounded-full border px-4 py-1.5 text-[11px] font-bold"
      style={{ borderColor: p.fg, color: p.fg }}
    >
      {children}
    </span>
  );
}

function Tag({
  bg,
  fg,
  rotate = 0,
  className = '',
  anim,
  delay = 0,
  children,
}: {
  bg: string;
  fg: string;
  rotate?: number;
  className?: string;
  anim?: string;
  delay?: number;
  children: ReactNode;
}) {
  const style = {
    background: bg,
    color: fg,
    transform: `rotate(${rotate}deg)`,
  };
  return (
    <span
      className={`font-poster inline-block max-w-full truncate px-2 py-0.5 uppercase ${className}`}
      {...(anim ? enter(anim, delay, style) : { style })}
    >
      {children}
    </span>
  );
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function splitDate(raw: string): { big: string; small?: string } {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (!m) return { big: raw };
  return {
    big: `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? ''}`.trim(),
    small: m[1],
  };
}

/* ------------------------------------------------------------------ */
/* Slides 2–4, 6–9                                                     */
/* ------------------------------------------------------------------ */

function MonthsSlide({ deck, p }: SP) {
  const months = deck.telemetry.monthly.slice(-8);
  const max = Math.max(1, ...months.map((m) => m.count));
  const peak = months.reduce((a, b) => (b.count > a.count ? b : a), months[0]);
  const hotCount = deck.telemetry.monthly.filter((m) => m.hot).length;

  return (
    <>
      <StoryBar tone={p.light ? 'dark' : 'light'} />
      <Title p={p} top="When it" bottom="kicked off" />

      <Starburst
        fill={p.hi}
        className="right-4 top-[34%] z-10 h-20 w-20"
        style={{ transform: 'rotate(8deg)' }}
        anim="pop"
        delay={1000}
      >
        <span className="font-poster text-xl leading-none" style={{ color: p.hiFg }}>
          {hotCount}
        </span>
        <span className="text-[7px] font-black uppercase tracking-wider" style={{ color: p.hiFg }}>
          hot months
        </span>
      </Starburst>

      <div className="relative z-10 mt-auto flex h-[230px] items-stretch gap-2">
        {months.map((m, i) => {
          const isPeak = peak && m.key === peak.key;
          return (
            <div key={m.key} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="relative flex w-full flex-1 items-end">
                <div
                  className="relative w-full rounded-t-full"
                  {...enter('grow-y', stagger(450, i, 60), {
                    height: `${Math.max(6, Math.round((m.count / max) * 100))}%`,
                    background: m.hot ? p.accent : p.fg,
                    opacity: m.hot ? 1 : 0.85,
                  })}
                >
                  {isPeak && (
                    <span
                      className="font-poster absolute -top-6 left-1/2 -translate-x-1/2 text-xs"
                      style={{ color: p.fg }}
                    >
                      {m.count}
                    </span>
                  )}
                </div>
              </div>
              <span
                className="font-mono-code text-[9px] font-bold uppercase"
                style={{ color: p.muted }}
              >
                {m.month.slice(0, 3)}
              </span>
            </div>
          );
        })}
      </div>

      {captionFor(deck, 'months') ? (
        <PCaption p={p} text={captionFor(deck, 'months')!} className="mt-5" delay={1100} />
      ) : (
        <div
          className="relative z-10 mt-5 flex items-center justify-between gap-3"
          {...enter('rise', 1100)}
        >
          {peak && (
            <Pill p={p}>
              Peak: {peak.month} • {peak.count.toLocaleString()} msgs
            </Pill>
          )}
          <span className="text-[10px] font-bold" style={{ color: p.muted }}>
            colour = 85%+ of peak
          </span>
        </div>
      )}
    </>
  );
}

// Round SVG coords so server and client render identical attribute strings.
const round2 = (n: number) => Math.round(n * 100) / 100;

function ClockSlide({ deck, p }: SP) {
  const { hourly, totalMessages } = deck.telemetry;
  const caption = captionFor(deck, 'clock');
  const maxHour = Math.max(1, ...hourly);
  const peak = hourly.indexOf(Math.max(...hourly));
  const night = hourly.slice(0, 5).reduce((a, b) => a + b, 0);
  const nightPct = totalMessages > 0 ? Math.round((night / totalMessages) * 100) : 0;
  const cx = 150;
  const r0 = 62;
  const maxLen = 64;

  return (
    <>
      <Orbits className="-right-24 top-10 h-[250px] w-[250px] opacity-40" anim="fade" />
      <StoryBar tone={p.light ? 'dark' : 'light'} />
      <Title p={p} top="When it all" bottom="goes down" />

      <div
        className={`relative z-10 mx-auto my-auto w-full ${caption ? 'max-w-[235px]' : 'max-w-[290px]'}`}
      >
        <svg viewBox="0 0 300 300" className="w-full" aria-hidden {...enter('pop', 450)}>
          {hourly.map((v, h) => {
            const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
            const len = 6 + (v / maxHour) * maxLen;
            const color = h === peak ? p.hi : h < 5 ? C.peri : p.fg;
            return (
              <line
                key={h}
                x1={round2(cx + r0 * Math.cos(a))}
                y1={round2(cx + r0 * Math.sin(a))}
                x2={round2(cx + (r0 + len) * Math.cos(a))}
                y2={round2(cx + (r0 + len) * Math.sin(a))}
                stroke={color}
                strokeOpacity={h === peak || h < 5 ? 1 : 0.6}
                strokeWidth={10}
                strokeLinecap="round"
              />
            );
          })}
          {[
            ['00', 0],
            ['06', 6],
            ['12', 12],
            ['18', 18],
          ].map(([label, h]) => {
            const a = ((h as number) / 24) * Math.PI * 2 - Math.PI / 2;
            return (
              <text
                key={label}
                x={round2(cx + 144 * Math.cos(a))}
                y={round2(cx + 144 * Math.sin(a) + 4)}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill={p.muted}
                className="font-mono-code"
              >
                {label}
              </text>
            );
          })}
          <text
            x={cx}
            y={cx + 6}
            textAnchor="middle"
            fontSize="30"
            fill={p.fg}
            className="font-poster"
          >
            {String(peak).padStart(2, '0')}:00
          </text>
          <text
            x={cx}
            y={cx + 26}
            textAnchor="middle"
            fontSize="10"
            fontWeight="800"
            fill={p.muted}
            letterSpacing="2"
          >
            PEAK HOUR
          </text>
        </svg>
      </div>

      <div className="relative z-10 flex items-end gap-3">
        <Tag bg={p.hi} fg={p.hiFg} rotate={-2} className="text-3xl" anim="slam" delay={850}>
          <CountUp value={nightPct} suffix="%" />
        </Tag>
        <p
          className="pb-1 text-xs font-bold leading-snug"
          {...enter('rise', 1000, { color: p.fg })}
        >
          of messages sent between
          <br />
          <span style={{ color: C.peri }}>midnight &amp; 5am</span>
        </p>
      </div>
      {caption && <PCaption p={p} text={caption} className="mt-3" delay={1150} />}
    </>
  );
}

function LoudestSlide({ deck, p }: SP) {
  const { loudestDay, loudestHour } = deck.telemetry;
  const lead = isDuoDeck(deck) ? 'The day you two' : 'The day the group';
  const d = splitDate(loudestDay.date);
  const bandBg = p.light ? C.ink : C.cobalt;
  const bandFg = p.light ? C.green : C.cream;

  return (
    <>
      <Squiggle
        className="-right-28 top-8 h-60 w-60 opacity-90"
        color={p.light ? C.ink : C.green}
      />
      <StoryBar tone={p.light ? 'dark' : 'light'} />

      <div className="relative z-10 mt-6">
        <p className="font-poster text-xl leading-tight" style={{ color: p.accent }}>
          <Letters text={lead} />
          <br />
          <Letters text="lost it" from={letterCount(lead)} />
        </p>
        <h2
          className="font-poster mt-3 origin-left text-[72px] leading-[0.88]"
          {...enter('slam', 650, { color: p.fg })}
        >
          {d.big}
        </h2>
        {d.small && (
          <p
            className="font-mono-code text-sm font-bold"
            {...enter('rise', 900, { color: p.muted })}
          >
            {d.small}
          </p>
        )}
        <p className="font-poster mt-3 text-xl" {...enter('rise', 1000, { color: p.fg })}>
          <Tag bg={p.tagBg} fg={p.tagFg} className="text-xl normal-case">
            <CountUp value={loudestDay.count} />
          </Tag>{' '}
          messages in 24h
        </p>
      </div>

      {captionFor(deck, 'loudest') ? (
        <PCaption
          p={p}
          text={captionFor(deck, 'loudest')!}
          className="mt-5 max-w-[92%]"
          delay={1150}
        />
      ) : (
        loudestDay.sample && (
          <div className="relative z-10 mt-5 max-w-[92%]" {...enter('rise', 1150)}>
            <p
              className="line-clamp-4 rounded-2xl rounded-bl-none p-4 text-sm font-semibold leading-snug"
              style={{ background: p.tagBg, color: p.tagFg }}
            >
              &ldquo;{loudestDay.sample}&rdquo;
            </p>
          </div>
        )
      )}

      <div className="mt-auto h-16" />
      <TapeBand
        text={`WORST HOUR ${loudestHour.hour} • ${loudestHour.count} MESSAGES IN 60 MINUTES •`}
        bg={bandBg}
        fg={bandFg}
        rotate={-6}
        top="85%"
        anim="sweep"
        delay={1300}
      />
    </>
  );
}

function DuosSlide({ deck, p }: SP) {
  const caption = captionFor(deck, 'duos');
  const [hero, ...more] = deck.duos.slice(0, 5);
  const rest = caption ? more.slice(0, 3) : more;
  const nicknames = deck.narrative.story?.duoNicknames ?? [];
  const nickname = (a: string, b: string) =>
    nicknames.find((n) => (n.a === a && n.b === b) || (n.a === b && n.b === a))?.nickname;

  return (
    <>
      <Orbits className="-left-28 bottom-[-60px] h-[300px] w-[300px] opacity-40" anim="fade" />
      <StoryBar tone={p.light ? 'dark' : 'light'} />
      <Title p={p} top="Can't stop" bottom="replying" />

      {hero ? (
        <>
          <div className="relative z-10 mt-8">
            <Tag bg={p.hi} fg={p.hiFg} rotate={-3} className="text-3xl" anim="left" delay={500}>
              {hero.a}
            </Tag>
            <div className="ml-6 mt-2 flex items-center gap-3">
              <span
                className="font-poster text-4xl leading-none"
                {...enter('pop', 700, { color: p.accent })}
              >
                ×
              </span>
              <Tag
                bg={p.tagBg}
                fg={p.tagFg}
                rotate={2}
                className="text-3xl"
                anim="right"
                delay={800}
              >
                {hero.b}
              </Tag>
            </div>
            {nickname(hero.a, hero.b) && (
              <p
                className="font-poster mt-3 text-lg leading-tight"
                {...enter('rise', 950, { color: p.accent })}
              >
                &ldquo;{nickname(hero.a, hero.b)}&rdquo;
              </p>
            )}
            <p className="font-poster mt-3 text-2xl" {...enter('rise', 1050, { color: p.fg })}>
              {hero.interactions.toLocaleString()}{' '}
              <span className="text-base" style={{ color: p.muted }}>
                back-to-back replies
              </span>
            </p>
          </div>

          <ol className="relative z-10 mt-auto">
            {rest.map((d, i) => (
              <li
                key={`${d.a}-${d.b}`}
                className="flex items-center justify-between gap-3 border-t py-2.5"
                {...enter('rise', stagger(1150, i, 90), {
                  borderColor: p.track,
                })}
              >
                <span className="min-w-0">
                  <span className="font-poster block truncate text-base" style={{ color: p.fg }}>
                    <span className="mr-2 font-mono-code text-[10px]" style={{ color: p.muted }}>
                      0{i + 2}
                    </span>
                    {d.a} <span style={{ color: p.accent }}>×</span> {d.b}
                  </span>
                  {nickname(d.a, d.b) && (
                    <span
                      className="block truncate text-[10px] font-bold"
                      style={{ color: p.muted }}
                    >
                      {nickname(d.a, d.b)}
                    </span>
                  )}
                </span>
                <span className="font-mono-code text-xs font-bold" style={{ color: p.muted }}>
                  {d.interactions}
                </span>
              </li>
            ))}
          </ol>
          {caption ? (
            <PCaption p={p} text={caption} className="mt-2" delay={1450} />
          ) : (
            <p
              className="relative z-10 mt-2 text-[10px] font-bold"
              {...enter('rise', 1450, { color: p.muted })}
            >
              Replies within 5 minutes of each other.
            </p>
          )}
        </>
      ) : (
        <p className="relative z-10 my-auto text-lg font-bold" style={{ color: p.fg }}>
          Not enough rapid-fire replies to crown a duo. Suspiciously peaceful.
        </p>
      )}
    </>
  );
}

function LexiconSlide({ deck, p }: SP) {
  const [topEmoji, ...emojis] = deck.lexicon.topEmojis.slice(0, 6);
  const words = deck.lexicon.topWords.slice(0, 9);
  const styles = [
    { bg: p.tagBg, fg: p.tagFg },
    { bg: p.hi, fg: p.hiFg },
    { bg: 'transparent', fg: p.fg },
  ];
  const rot = [-2, 1.5, -1, 2, -1.5, 1];

  return (
    <>
      <StoryBar tone={p.light ? 'dark' : 'light'} />
      <Title p={p} top="Say it with" bottom="your chest" />

      {topEmoji && (
        <div className="relative z-10 mt-5 flex items-center gap-4">
          <span className="relative shrink-0" {...enter('pop', 500)}>
            <Starburst
              fill={p.light ? C.green : C.cobalt}
              className="-inset-5"
              style={{ transform: 'rotate(-8deg)' }}
            />
            <EmojiArt
              char={topEmoji.emoji}
              size={92}
              className="relative -rotate-6 drop-shadow-xl"
            />
          </span>
          <div>
            <Tag
              bg={p.hi}
              fg={p.hiFg}
              rotate={-3}
              className="text-2xl normal-case"
              anim="slam"
              delay={750}
            >
              ×<CountUp value={topEmoji.count} />
            </Tag>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
              {emojis.map((e, i) => (
                <span
                  key={e.emoji}
                  className="inline-flex items-center gap-1 text-sm font-bold"
                  {...enter('pop', stagger(900, i, 60), { color: p.muted })}
                >
                  <EmojiArt char={e.emoji} size={22} /> {e.count}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {captionFor(deck, 'emoji') && (
        <PCaption p={p} text={captionFor(deck, 'emoji')!} className="mt-4" delay={1100} />
      )}

      <div className="relative z-10 mt-auto">
        <p
          className="mb-3 text-[10px] font-black uppercase tracking-widest"
          {...enter('rise', 1150, { color: p.muted })}
        >
          Most said
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5">
          {words.map((w, i) => {
            const st = styles[i % styles.length];
            const size = i < 2 ? 'text-2xl' : i < 5 ? 'text-lg' : 'text-sm';
            return (
              <span
                key={w.word}
                className={`font-poster inline-block px-2 py-0.5 uppercase ${size}`}
                {...enter('pop', stagger(1250, i, 70), {
                  background: st.bg,
                  color: st.fg,
                  border: st.bg === 'transparent' ? `2px solid ${p.fg}` : undefined,
                  transform: `rotate(${rot[i % rot.length]}deg)`,
                })}
              >
                {w.word}
              </span>
            );
          })}
          {words.length === 0 && (
            <span className="text-sm font-bold" style={{ color: p.muted }}>
              Mostly vibes, no words.
            </span>
          )}
        </div>
      </div>
    </>
  );
}

/** Font size (px) that fits the longest name on one line (Archivo Black caps ≈ 0.74em per char). */
function nameSize(longest: number): number {
  const usable = 288; // slide content width minus tag padding
  return Math.round(Math.max(18, Math.min(38, usable / (Math.max(1, longest) * 0.74))));
}

/** Old group name, struck through with a strip of tape. */
function StruckName({ name, size, rotate }: { name: string; size: number; rotate: number }) {
  return (
    <span
      className="font-poster relative inline-block max-w-full uppercase leading-[1.1]"
      style={{ fontSize: size }}
    >
      <span className="block truncate" style={{ color: `${C.cream}A6` }}>
        {name}
      </span>
      <span
        aria-hidden
        className="absolute left-[-3%] top-[50%] h-[0.13em] w-[106%] rounded-full"
        style={{ background: C.cobalt, transform: `rotate(${rotate}deg)` }}
      />
    </span>
  );
}

function LoreSlide({ deck, p }: SP) {
  const { renames, polls, narrative, telemetry } = deck;
  const poll = polls[0];
  // Skip quotes already shown on the loudest-day slide.
  const sample = telemetry.loudestDay.sample.toLowerCase();
  const quote = narrative.quotes.find((q) => !sample.includes(q.text.toLowerCase()));

  // Name history, oldest → current (last few changes only).
  const chain =
    renames.length > 0 ? [renames[0].from, ...renames.map((r) => r.to)].filter(Boolean) : [];
  const names = (chain as string[]).slice(-4);
  const current = names[names.length - 1];
  const previous = names.slice(0, -1);
  const size = nameSize(Math.max(0, ...names.map((n) => n.length)));
  const lastRename = renames[renames.length - 1];

  const options = poll ? [...poll.options].sort((a, b) => b.votes - a.votes).slice(0, 3) : [];

  return (
    <>
      {(renames.length > 0 || polls.length > 0) && (
        <Starburst
          fill={C.green}
          className="right-4 top-[11%] z-10 h-20 w-20"
          style={{ transform: 'rotate(10deg)' }}
          anim="pop"
          delay={600}
        >
          <span className="font-poster text-2xl leading-none" style={{ color: C.ink }}>
            {renames.length || polls.length}
          </span>
          <span className="text-[7px] font-black uppercase tracking-wider" style={{ color: C.ink }}>
            {renames.length
              ? renames.length === 1
                ? 'rename'
                : 'renames'
              : polls.length === 1
                ? 'poll'
                : 'polls'}
          </span>
        </Starburst>
      )}

      <StoryBar tone={p.light ? 'dark' : 'light'} />
      <Title p={p} top={isDuoDeck(deck) ? 'Your' : 'Group'} bottom="lore" />

      {names.length > 1 && (
        <div className="relative z-10 mt-5">
          <p
            className="mb-1.5 text-[10px] font-black uppercase tracking-widest"
            style={{ color: p.muted }}
          >
            Previously known as
          </p>
          <div className="flex flex-col items-start gap-0.5">
            {previous.map((n, i) => (
              <span key={`${n}-${i}`} className="max-w-full" {...enter('left', stagger(450, i))}>
                <StruckName name={n} size={size} rotate={i % 2 ? 1.5 : -2} />
              </span>
            ))}
            <span
              className="mt-1.5 max-w-full"
              {...enter('pop', stagger(550, previous.length), {
                fontSize: size,
              })}
            >
              <Tag bg={C.green} fg={C.ink} rotate={-2} className="leading-[1.1]">
                {current}
              </Tag>
            </span>
          </div>
          {lastRename && (
            <p className="mt-2 text-[11px] font-bold" style={{ color: p.muted }}>
              Last renamed by {lastRename.actor}
            </p>
          )}
        </div>
      )}

      {poll ? (
        <div
          className={`relative z-10 ${names.length > 1 ? 'mt-auto' : 'my-auto'}`}
          {...enter('rise', names.length > 1 ? 1000 : 500)}
        >
          <p
            className="mb-1 text-[10px] font-black uppercase tracking-widest"
            style={{ color: p.muted }}
          >
            Top poll • {poll.totalVotes} votes
          </p>
          <p
            className={`font-poster leading-tight ${names.length > 1 ? 'text-lg' : 'text-3xl'}`}
            style={{ color: p.fg }}
          >
            {poll.question}
          </p>
          <ol className="mt-2.5 space-y-1">
            {options.map((o, i) => (
              <li key={o.label} className="flex min-w-0 items-baseline gap-3">
                <span
                  className="font-poster w-9 shrink-0 text-3xl leading-none"
                  style={{ color: i === 0 ? C.green : `${C.cream}66` }}
                >
                  {o.votes}
                </span>
                <span
                  className="truncate text-sm font-bold"
                  style={{ color: i === 0 ? p.fg : p.muted }}
                >
                  {o.label}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : quote ? (
        <div
          className={`relative z-10 ${names.length > 1 ? 'mt-auto' : 'my-auto'}`}
          {...enter('rise', names.length > 1 ? 1000 : 500)}
        >
          <span className="font-poster block text-7xl leading-[0.6]" style={{ color: C.green }}>
            &ldquo;
          </span>
          <p
            className={`font-poster line-clamp-5 leading-tight ${
              names.length > 1 ? 'text-xl' : quote.text.length > 80 ? 'text-2xl' : 'text-3xl'
            }`}
            style={{ color: p.fg }}
          >
            {quote.text}
          </p>
          <Tag bg={p.tagBg} fg={p.tagFg} rotate={-1.5} className="mt-3 text-sm">
            {quote.author}
          </Tag>
        </div>
      ) : (
        names.length <= 1 && (
          <p
            className="font-poster relative z-10 my-auto text-3xl leading-tight"
            {...enter('rise', 500, { color: p.fg })}
          >
            {isDuoDeck(deck)
              ? 'No polls, no drama on record. Suspiciously well-behaved, you two.'
              : 'No renames, no polls. Suspiciously well-behaved group.'}
          </p>
        )
      )}
      {captionFor(deck, 'lore') && (
        <PCaption p={p} text={captionFor(deck, 'lore')!} className="mt-3" delay={1200} />
      )}
    </>
  );
}

function CastSlide({ deck, p }: SP) {
  const cast = deck.narrative.dossiers.slice(0, 4);
  const extra = deck.narrative.dossiers.length - cast.length;
  const rot = [-2, 1.5, -1, 2];
  return (
    <>
      <Orbits className="-bottom-24 -right-24 h-[260px] w-[260px] opacity-35" anim="fade" />
      <StoryBar tone={p.light ? 'dark' : 'light'} />
      {isDuoDeck(deck) ? (
        <Title p={p} top="The two" bottom="of you" />
      ) : (
        <Title p={p} top="Meet the" bottom="cast" />
      )}

      <ol className="relative z-10 my-auto space-y-3.5 pt-4">
        {cast.map((d, i) => (
          <li key={d.name} className="min-w-0" {...enter('left', stagger(450, i, 140))}>
            <div className="flex min-w-0 items-center gap-2">
              <Tag
                bg={i === 0 ? p.hi : p.tagBg}
                fg={i === 0 ? p.hiFg : p.tagFg}
                rotate={rot[i % rot.length]}
                className="shrink text-base"
              >
                {d.name}
              </Tag>
              {d.badge && (
                <span
                  className="shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-widest"
                  style={{ borderColor: p.accent, color: p.accent }}
                >
                  {d.badge}
                </span>
              )}
            </div>
            <p className="font-poster mt-1 text-xl leading-tight" style={{ color: p.fg }}>
              {d.archetype}
            </p>
            {d.quote ? (
              <p
                className="line-clamp-2 text-[11px] font-semibold italic leading-snug"
                style={{ color: p.muted }}
              >
                &ldquo;{d.quote}&rdquo;
                {d.words && d.words.length > 0 && (
                  <span className="not-italic" style={{ color: p.accent }}>
                    {' '}
                    · {d.words.slice(0, 3).join(' · ')}
                  </span>
                )}
              </p>
            ) : (
              <p
                className="line-clamp-2 text-[11px] font-semibold leading-snug"
                style={{ color: p.muted }}
              >
                {d.bio}
              </p>
            )}
          </li>
        ))}
      </ol>

      {extra > 0 && (
        <p
          className="relative z-10 text-[11px] font-bold"
          {...enter('rise', stagger(450, cast.length, 140), { color: p.muted })}
        >
          + {extra} more in the group
        </p>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Pro story layer                                                     */
/* ------------------------------------------------------------------ */

/** The AI caption for a stat slide ("the replay"), if this deck has the story layer. */
function captionFor(deck: DeckJSON, key: CaptionSlide): string | undefined {
  return deck.narrative.story?.captions?.[key] || undefined;
}

function Caption({
  text,
  fg,
  bg,
  accent,
  className = '',
  delay = 1000,
}: {
  text: string;
  fg: string;
  bg: string;
  accent: string;
  className?: string;
  delay?: number;
}) {
  return (
    <div
      className={`relative z-10 rounded-2xl px-3.5 py-2.5 ${className}`}
      {...enter('rise', delay, { background: bg })}
    >
      <p className="text-[8px] font-black uppercase tracking-[0.2em]" style={{ color: accent }}>
        The replay
      </p>
      <p
        className="mt-0.5 line-clamp-3 text-[12px] font-semibold leading-snug"
        style={{ color: fg }}
      >
        {text}
      </p>
    </div>
  );
}

function PCaption({
  p,
  text,
  className,
  delay,
}: {
  p: Palette;
  text: string;
  className?: string;
  delay?: number;
}) {
  return (
    <Caption
      text={text}
      fg={p.fg}
      bg={p.light ? `${C.ink}12` : `${C.cream}17`}
      accent={p.accent}
      className={className}
      delay={delay}
    />
  );
}

/** The rows of the head-to-head slide: label, each side's value, and who wins it. */
const VERSUS_ROWS: {
  id: VersusStat;
  label: string;
  value: (m: LeaderboardEntry) => number | undefined;
  show: (v: number) => string;
  /** Lower wins (reply time). */
  low?: boolean;
}[] = [
  { id: 'first', label: 'Texts first', value: (m) => m.starts, show: (v) => v.toLocaleString() },
  {
    id: 'reply',
    label: 'Replies in',
    value: (m) => m.replyMins,
    show: (v) => (v < 1 ? '<1 min' : formatMins(v).replace(' hours', 'h').replace(' hour', 'h')),
    low: true,
  },
  {
    id: 'double',
    label: 'Double texts',
    value: (m) => m.doubleTexts,
    show: (v) => v.toLocaleString(),
  },
  { id: 'night', label: 'After midnight', value: (m) => m.night, show: (v) => v.toLocaleString() },
  {
    id: 'length',
    label: 'Chars a message',
    value: (m) => m.avgLength,
    show: (v) => String(Math.round(v)),
  },
  { id: 'media', label: 'Media sent', value: (m) => m.media, show: (v) => v.toLocaleString() },
];

/**
 * "Head to head" for a one-to-one chat: the message split, then who texts first, replies
 * faster, double-texts and so on. The numbers are free; with a Pro roast each row also
 * gets the AI's one-line verdict, and the bottom gets its "main character" call.
 */
function VersusSlide({ deck, p }: SP) {
  const [aName, bName] = duoPair(deck);
  const a = deck.leaderboard.find((m) => m.name === aName)!;
  const b = deck.leaderboard.find((m) => m.name === bName)!;
  if (!a || !b) return null;
  const verdicts = new Map((deck.narrative.story?.versus ?? []).map((v) => [v.id, v.line]));
  const rows = VERSUS_ROWS.map((r) => ({ ...r, x: r.value(a), y: r.value(b) }))
    .filter((r) => r.x !== undefined && r.y !== undefined && (r.x > 0 || r.y > 0))
    .slice(0, verdicts.size > 0 ? 4 : 5);
  const mvp = deck.narrative.story?.mvp;
  const caption = captionFor(deck, 'leaderboard');
  const aPct = Math.round((a.messages / Math.max(1, a.messages + b.messages)) * 100);

  return (
    <>
      <StoryBar tone={p.light ? 'dark' : 'light'} />
      <Title p={p} top="Head to" bottom="head" />

      {/* The split: one bar, two names */}
      <div className="relative z-10 mt-5" {...enter('rise', 450)}>
        <div className="flex items-end justify-between gap-2">
          <Tag bg={p.hi} fg={p.hiFg} rotate={-2} className="max-w-[48%] text-lg">
            {a.name}
          </Tag>
          <Tag bg={p.tagBg} fg={p.tagFg} rotate={2} className="max-w-[48%] text-lg">
            {b.name}
          </Tag>
        </div>
        <div className="mt-2 flex h-3 overflow-hidden rounded-full" style={{ background: p.track }}>
          <div
            className="h-full"
            {...enter('grow-x', 600, { width: `${aPct}%`, background: p.hi })}
          />
        </div>
        <div className="mt-1 flex justify-between font-poster text-xl leading-none">
          <span style={{ color: p.fg }}>{aPct}%</span>
          <span
            className="self-center text-[9px] font-black uppercase tracking-widest"
            style={{ color: p.muted }}
          >
            of the messages
          </span>
          <span style={{ color: p.fg }}>{100 - aPct}%</span>
        </div>
      </div>

      <ol className="relative z-10 my-auto pt-3">
        {rows.map((r, i) => {
          const aWins = r.x !== r.y && (r.low ? r.x! < r.y! : r.x! > r.y!);
          const bWins = r.x !== r.y && !aWins;
          const verdict = verdicts.get(r.id);
          return (
            <li
              key={r.id}
              className="border-t py-2.5"
              {...enter('rise', stagger(750, i, 110), { borderColor: p.track })}
            >
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <span
                  className="font-poster text-2xl leading-none"
                  style={{ color: aWins ? p.accent : `${p.fg}66` }}
                >
                  {r.show(r.x!)}
                </span>
                <span
                  className="text-center text-[9px] font-black uppercase tracking-widest"
                  style={{ color: p.muted }}
                >
                  {r.label}
                </span>
                <span
                  className="font-poster text-right text-2xl leading-none"
                  style={{ color: bWins ? p.accent : `${p.fg}66` }}
                >
                  {r.show(r.y!)}
                </span>
              </div>
              {verdict && (
                <p
                  className="mt-0.5 line-clamp-1 text-center text-[10px] font-semibold italic"
                  style={{ color: p.fg }}
                >
                  {verdict}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      {mvp ? (
        <div
          className="relative z-10 rounded-2xl px-3.5 py-2.5"
          {...enter('rise', stagger(800, rows.length, 110), {
            background: p.light ? `${C.ink}12` : `${C.cream}17`,
          })}
        >
          <p
            className="text-[8px] font-black uppercase tracking-[0.2em]"
            style={{ color: p.accent }}
          >
            Main character: {mvp.name}
          </p>
          <p
            className="mt-0.5 line-clamp-2 text-[12px] font-semibold leading-snug"
            style={{ color: p.fg }}
          >
            {mvp.headline}
          </p>
        </div>
      ) : caption ? (
        <PCaption p={p} text={caption} delay={stagger(800, rows.length, 110)} />
      ) : (
        <p
          className="relative z-10 text-[10px] font-bold"
          {...enter('rise', stagger(800, rows.length, 110), { color: p.muted })}
        >
          The brighter number wins the round. Replies count within 12 hours.
        </p>
      )}
    </>
  );
}

function DaysSlide({ deck, p }: SP) {
  const counts = new Map((deck.telemetry.topDays ?? []).map((d) => [d.date, d.count]));
  const days = (deck.narrative.story?.loudestDays ?? []).slice(0, 5);
  const total = days.reduce((sum, d) => sum + (counts.get(d.date) ?? 0), 0);
  return (
    <>
      <Starburst
        fill={p.light ? C.green : C.cobalt}
        className="-right-10 -top-10 h-36 w-36 opacity-90"
        style={{ transform: 'rotate(14deg)' }}
        anim="pop"
        delay={200}
      />
      <StoryBar tone={p.light ? 'dark' : 'light'} />
      <Title p={p} top="The loudest" bottom="days" />

      <ol className="relative z-10 my-auto space-y-2.5 pt-3">
        {days.map((d, i) => {
          const date = splitDate(d.date);
          const count = counts.get(d.date);
          return (
            <li
              key={d.date}
              className="grid grid-cols-[38px_1fr] gap-2.5"
              {...enter('left', stagger(500, i, 120))}
            >
              <span
                className="font-poster text-3xl leading-none"
                style={{ color: i === 0 ? p.hi : `${p.fg}59` }}
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-poster text-sm uppercase" style={{ color: p.accent }}>
                    {date.big}
                  </span>
                  {count !== undefined && (
                    <span
                      className="font-mono-code rounded-full px-1.5 text-[10px] font-bold"
                      style={{ background: p.tagBg, color: p.tagFg }}
                    >
                      {count.toLocaleString()} msgs
                    </span>
                  )}
                </div>
                <p className="font-poster truncate text-base leading-tight" style={{ color: p.fg }}>
                  {d.title}
                </p>
                <p
                  className="line-clamp-2 text-[11px] font-semibold leading-snug"
                  style={{ color: p.muted }}
                >
                  {d.summary}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="h-12 shrink-0" />
      <TapeBand
        text={`${days.length} DAYS • ${total.toLocaleString()} MESSAGES • NOBODY SLEPT •`}
        bg={p.light ? C.ink : C.green}
        fg={p.light ? C.green : C.ink}
        rotate={-4}
        top="92.5%"
        anim="sweep"
        delay={stagger(600, days.length, 120)}
      />
    </>
  );
}

function MvpSlide({ deck, p }: SP) {
  const mvp = deck.narrative.story?.mvp;
  const member =
    deck.leaderboard.find((m) => m.name.toLowerCase() === mvp?.name.toLowerCase()) ??
    deck.leaderboard[0];
  if (!mvp || !member) return null;
  const tiles = [
    { label: 'Messages', value: member.messages.toLocaleString() },
    { label: 'Stickers', value: member.stickers.toLocaleString() },
    { label: 'Active days', value: String(member.activeDays) },
    { label: 'Chars / msg', value: String(Math.round(member.avgLength)) },
  ];
  return (
    <>
      <Starburst
        fill={C.green}
        className="bottom-[27%] right-5 z-10 h-24 w-24"
        style={{ transform: 'rotate(10deg)' }}
        anim="pop"
        delay={1250}
      >
        <span className="font-poster text-2xl leading-none" style={{ color: C.ink }}>
          <CountUp value={Math.round(member.pct)} suffix="%" />
        </span>
        <span className="text-[7px] font-black uppercase tracking-wider" style={{ color: C.ink }}>
          of the chat
        </span>
      </Starburst>
      <StoryBar tone={p.light ? 'dark' : 'light'} />

      <div className="relative z-10 mt-8">
        <p className="font-poster text-xl leading-none" style={{ color: p.accent }}>
          <Letters text="Your #1 chatter" />
        </p>
        <Tag
          bg={C.green}
          fg={C.ink}
          rotate={-3}
          className="mt-3 max-w-[85%] origin-left text-[40px] leading-[1.05]"
          anim="slam"
          delay={600}
        >
          {member.name}
        </Tag>
        <p
          className="font-poster mt-5 line-clamp-4 text-xl leading-tight"
          {...enter('rise', 900, { color: p.fg })}
        >
          {mvp.headline}
        </p>
      </div>

      <div className="relative z-10 mt-auto grid grid-cols-2 gap-2.5">
        {tiles.map((t, i) => (
          <div
            key={t.label}
            className="rounded-2xl px-3 py-2.5"
            {...enter('pop', stagger(1000, i, 80), {
              background: p.light ? `${C.ink}12` : `${C.cream}17`,
            })}
          >
            <p className="font-poster text-2xl leading-none" style={{ color: p.fg }}>
              {t.value}
            </p>
            <p
              className="mt-1 text-[9px] font-black uppercase tracking-widest"
              style={{ color: p.muted }}
            >
              {t.label}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}

function ChaosFilesSlide({ deck, p }: SP) {
  const files = deck.narrative.chaosHighlights.slice(0, 5);
  const [open, setOpen] = useState<number | null>(null);
  // Hold the story while a file is open, so it never moves on mid-read.
  const setReading = useContext(PlaybackContext)?.setReading;
  useEffect(() => {
    if (!setReading) return;
    setReading(open !== null);
    return () => setReading(false);
  }, [open, setReading]);
  return (
    <>
      <span
        aria-hidden
        className="font-poster pointer-events-none absolute -right-6 top-24 rounded-xl border-[5px] px-3 py-1 text-[44px] leading-none"
        {...enter('slam', 1200, {
          borderColor: p.light ? `${C.ink}26` : `${C.cream}26`,
          color: p.light ? `${C.ink}26` : `${C.cream}26`,
          transform: 'rotate(-14deg)',
        })}
      >
        TOP SECRET
      </span>
      <StoryBar tone={p.light ? 'dark' : 'light'} />
      <Title p={p} top="The chaos" bottom="files" />
      <p
        className="relative z-10 mt-2 text-[10px] font-black uppercase tracking-widest"
        {...enter('rise', 450, { color: p.muted })}
      >
        Tap a folder to declassify
      </p>

      <ol className="relative z-10 my-auto space-y-2 pt-3">
        {files.map((f, i) => {
          const isOpen = open === i;
          return (
            <li key={f.title} {...enter(i % 2 ? 'right' : 'left', stagger(550, i, 110))}>
              <button
                type="button"
                data-interactive
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="relative block w-full rounded-xl rounded-tl-none px-3 py-2.5 text-left transition-transform active:scale-[0.98]"
                style={{
                  background: p.tagBg,
                  color: p.tagFg,
                  transform: `rotate(${i % 2 ? 0.6 : -0.6}deg)`,
                }}
              >
                {/* folder tab */}
                <span
                  aria-hidden
                  className="absolute -top-2 left-0 h-2.5 w-16 rounded-t-md"
                  style={{ background: p.tagBg }}
                />
                <span className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[9px] font-bold opacity-60">
                    FILE {String(i + 1).padStart(2, '0')}
                    {f.date ? ` · ${f.date}` : ''}
                  </span>
                  <span
                    className="rounded border-2 px-1.5 text-[8px] font-black uppercase tracking-widest"
                    style={{
                      borderColor: isOpen ? C.green : C.cobalt,
                      color: isOpen ? C.green : C.cobalt,
                      transform: 'rotate(-4deg)',
                    }}
                  >
                    {isOpen ? 'Declassified' : 'Classified'}
                  </span>
                </span>
                <span className="font-poster mt-0.5 block text-sm uppercase leading-tight">
                  {f.title}
                </span>
                {isOpen && (
                  <span className="mt-1.5 block text-[11px] font-semibold leading-snug opacity-80">
                    {f.description}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="h-12 shrink-0" />
      <TapeBand
        text="CLASSIFIED • DO NOT FORWARD • CLASSIFIED • SCREENSHOTS WILL BE PROSECUTED •"
        bg={p.light ? C.ink : C.cream}
        fg={p.light ? C.cream : C.ink}
        rotate={4}
        top="89%"
        anim="sweep"
        delay={1100}
      />
    </>
  );
}

function AwardsSlide({ deck, p, more = false }: SP & { more?: boolean }) {
  const awards = more ? deck.narrative.awards.slice(4, 8) : deck.narrative.awards.slice(0, 4);
  const hasMore = !more && storySlides(deck).includes('awardsMore');
  return (
    <>
      <Starburst
        fill={p.light ? C.cream : C.cobalt}
        className="-right-8 -top-8 h-40 w-40 opacity-90"
        style={{ transform: 'rotate(12deg)' }}
        anim="pop"
        delay={200}
      />
      <StoryBar tone={p.light ? 'dark' : 'light'} />
      <Title p={p} top={more ? 'And the' : 'Hall of'} bottom={more ? 'rest' : 'fame'} />

      <ol className="relative z-10 my-auto space-y-3.5 pt-4">
        {awards.map((a, i) => (
          <li
            key={a.award}
            className="grid grid-cols-[44px_1fr] items-start gap-3"
            {...enter('left', stagger(500, i, 150))}
          >
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full"
              {...enter('pop', stagger(600, i, 150), {
                background: p.light ? C.cream : `${C.cream}1F`,
              })}
            >
              <AwardIcon
                emoji={a.emoji}
                award={a.award}
                className="h-5 w-5"
                color={p.light ? C.ink : C.green}
              />
            </span>
            <div className="min-w-0">
              <p
                className="text-[10px] font-black uppercase tracking-widest"
                style={{ color: p.muted }}
              >
                {a.award}
              </p>
              <Tag
                bg={i === 0 ? (p.light ? C.cobalt : p.hi) : p.tagBg}
                fg={i === 0 ? (p.light ? C.cream : p.hiFg) : p.tagFg}
                rotate={i % 2 === 0 ? -1 : 1}
                className="mt-0.5 text-base"
              >
                {a.winner}
              </Tag>
              <p
                className="mt-1 line-clamp-2 text-[11px] font-semibold leading-snug"
                style={{ color: p.fg }}
              >
                {a.reason}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div
        className="relative z-10 flex items-center justify-between gap-3"
        {...enter('rise', stagger(600, awards.length, 150))}
      >
        <Pill p={p}>{hasMore ? 'More awards →' : 'Next: your receipt →'}</Pill>
        <Send className="h-5 w-5" style={{ color: p.fg }} aria-hidden />
      </div>
    </>
  );
}

const WEEKDAYS: Record<string, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};
const WEEK_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** "9 days" / "14 hours": how long the chat went quiet. */
function silenceLength(hours: number): { value: number; unit: string } {
  if (hours >= 48) {
    const days = Math.round(hours / 24);
    return { value: days, unit: days === 1 ? 'day' : 'days' };
  }
  const h = Math.max(1, Math.round(hours));
  return { value: h, unit: h === 1 ? 'hour' : 'hours' };
}

function WeekSlide({ deck, p }: SP) {
  const { dayOfWeek, longestSilence } = deck.telemetry;
  const byDay = new Map(dayOfWeek.map((d) => [d.day, d.count]));
  const week = WEEK_ORDER.map((day) => ({ day, count: byDay.get(day) ?? 0 }));
  const max = Math.max(1, ...week.map((d) => d.count));
  const busiest = week.reduce((a, b) => (b.count > a.count ? b : a), week[0]);
  const quietest = week.reduce((a, b) => (b.count < a.count ? b : a), week[0]);
  const silence = longestSilence && longestSilence.hours >= 1 ? longestSilence : undefined;
  const gap = silence ? silenceLength(silence.hours) : null;

  return (
    <>
      <Orbits className="-left-32 -top-10 h-[280px] w-[280px] opacity-30" anim="fade" />
      <StoryBar tone={p.light ? 'dark' : 'light'} />
      <Title p={p} top="The weekly" bottom="rhythm" />

      <Starburst
        fill={C.green}
        className="right-3 top-[17%] z-10 h-24 w-24"
        style={{ transform: 'rotate(-9deg)' }}
        anim="pop"
        delay={950}
      >
        <span className="font-poster text-lg leading-none" style={{ color: C.ink }}>
          {busiest.day.toUpperCase()}
        </span>
        <span className="text-[7px] font-black uppercase tracking-wider" style={{ color: C.ink }}>
          busiest day
        </span>
      </Starburst>

      <div className="relative z-10 mt-8 flex h-[170px] items-stretch gap-2">
        {week.map((d, i) => {
          const top = d.day === busiest.day;
          return (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="flex w-full flex-1 items-end">
                <div
                  className="w-full rounded-full"
                  {...enter('grow-y', stagger(450, i, 60), {
                    height: `${Math.max(8, Math.round((d.count / max) * 100))}%`,
                    background: top ? C.green : p.fg,
                    opacity: top ? 1 : 0.8,
                  })}
                />
              </div>
              <span
                className="font-mono-code text-[10px] font-bold uppercase"
                style={{ color: top ? p.fg : p.muted }}
              >
                {d.day.slice(0, 2)}
              </span>
            </div>
          );
        })}
      </div>
      <p
        className="relative z-10 mt-3 text-xs font-bold leading-snug"
        {...enter('rise', 950, { color: p.fg })}
      >
        {WEEKDAYS[busiest.day]}s go off. {WEEKDAYS[quietest.day]}s are for recovery.
      </p>

      {silence && gap ? (
        <div
          className="relative z-10 mt-auto rounded-2xl px-4 py-3"
          {...enter('rise', 1100, {
            background: p.light ? `${C.ink}12` : `${C.cream}17`,
          })}
        >
          <p
            className="text-[9px] font-black uppercase tracking-[0.2em]"
            style={{ color: p.light ? C.cobalt : C.green }}
          >
            The longest silence
          </p>
          <p className="font-poster mt-1 text-[40px] leading-none" style={{ color: p.fg }}>
            <CountUp value={gap.value} /> <span className="text-xl">{gap.unit}</span>
          </p>
          <p className="mt-1.5 text-[11px] font-bold leading-snug" style={{ color: p.muted }}>
            {splitDate(silence.from).big} → {splitDate(silence.to).big}. Broken by{' '}
            <span style={{ color: p.fg }}>{silence.brokenBy}</span>.
          </p>
        </div>
      ) : (
        <div className="mt-auto" />
      )}
    </>
  );
}

/** Deterministic barcode stripes, so the same chat always prints the same receipt. */
function barcode(seed: string): number[] {
  let h = 2166136261;
  const bars: number[] = [];
  for (let i = 0; i < 46; i++) {
    h ^= seed.charCodeAt(i % Math.max(1, seed.length)) + i;
    h = Math.imul(h, 16777619) >>> 0;
    bars.push(1 + (h % 3));
  }
  return bars;
}

/** Zig-zag torn edge for the receipt paper (top and bottom). */
function zigzag(teeth: number, depth: number): string {
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= teeth; i++) {
    const x = (i / teeth) * 100;
    top.push(`${x.toFixed(2)}% ${i % 2 ? depth : 0}px`);
    bottom.push(`${(100 - x).toFixed(2)}% calc(100% - ${i % 2 ? depth : 0}px)`);
  }
  return `polygon(${[...top, ...bottom].join(', ')})`;
}

function ReceiptSlide({ deck }: { deck: DeckJSON }) {
  const { meta, telemetry, leaderboard, narrative, lexicon } = deck;
  const busiest = [...telemetry.dayOfWeek].sort((a, b) => b.count - a.count)[0];
  const peakHour = telemetry.hourly.indexOf(Math.max(...telemetry.hourly));
  const silence = telemetry.longestSilence;
  const gap = silence && silence.hours >= 1 ? silenceLength(silence.hours) : null;
  const n = (v: number) => v.toLocaleString();

  const lines: [string, string][] = [
    ['MESSAGES', n(telemetry.totalMessages)],
    ['MEDIA + STICKERS', n(telemetry.totalMedia)],
    ['DELETED (SUS)', n(telemetry.deletedCount)],
    ['ACTIVE DAYS', n(telemetry.activeDays)],
    ['BUSIEST DAY', (WEEKDAYS[busiest?.day ?? ''] ?? '-').toUpperCase()],
    ['PEAK HOUR', `${String(peakHour).padStart(2, '0')}:00`],
    ['TOP TALKER', (leaderboard[0]?.name ?? '-').toUpperCase()],
    ['TOP WORD', (lexicon.topWords[0]?.word ?? '-').toUpperCase()],
  ];
  if (gap) lines.push(['LONGEST SILENCE', `${gap.value} ${gap.unit}`.toUpperCase()]);

  const ink = C.ink;
  const dashed = { borderTop: `1.5px dashed ${ink}59` };

  return (
    <>
      <Orbits className="-left-32 top-1/3 h-[340px] w-[340px] opacity-40" anim="fade" />
      <StoryBar tone="light" />
      <div
        className="font-mono-code relative z-10 mx-auto mt-4 w-full max-w-[290px] rotate-[-1.5deg] px-5 pb-6 pt-6 text-[11px] font-bold shadow-2xl"
        {...enter('rise', 150, {
          background: C.cream,
          color: ink,
          clipPath: zigzag(36, 6),
        })}
      >
        <p className="font-poster text-center text-lg leading-none">LETSRECAP</p>
        <p className="mt-1 text-center text-[9px] tracking-widest opacity-60">
          {isDuoDeck(deck) ? 'CHAT RECEIPT' : 'GROUP CHAT RECEIPT'}
        </p>
        <p className="mt-2 truncate text-center text-[10px] uppercase">{deckTitle(deck)}</p>
        <p className="text-center text-[9px] opacity-60">
          {meta.dateRange.start} → {meta.dateRange.end}
        </p>

        <div className="mt-3 space-y-[3px] pt-2.5" style={dashed}>
          {lines.map(([label, value], i) => (
            <div
              key={label}
              className="flex items-baseline gap-1"
              {...enter('fade', stagger(450, i, 90))}
            >
              <span className="shrink-0">{label}</span>
              <span className="min-w-0 flex-1 overflow-hidden whitespace-nowrap opacity-30">
                ................................................
              </span>
              <span className="max-w-[45%] shrink-0 truncate text-right">{value}</span>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-baseline justify-between pt-2.5" style={dashed}>
          <span className="font-poster text-base">CHAOS TOTAL</span>
          <span
            className="font-poster inline-block origin-right text-2xl"
            {...enter('slam', stagger(500, lines.length, 90))}
          >
            <CountUp value={narrative.chaosScore} />
            <span className="text-xs">/100</span>
          </span>
        </div>
        <p className="mt-1 truncate text-right text-[10px] uppercase" style={{ color: C.cobalt }}>
          {narrative.chaosRank}
        </p>

        <div
          className="mt-3 flex h-10 items-stretch justify-center gap-[2px] pt-2.5"
          style={dashed}
        >
          {barcode(`${meta.groupName}|${telemetry.totalMessages}`).map((w, i) => (
            <span key={i} style={{ width: w, background: i % 2 ? 'transparent' : ink }} />
          ))}
        </div>
        <p className="mt-2 text-center text-[10px] tracking-widest">THANKS FOR PRESSING PLAY</p>
        <p className="text-center text-[9px] opacity-60">NO REFUNDS ON WHAT WAS SAID</p>
      </div>

      <div
        className="relative z-10 mt-auto flex items-center justify-between gap-3 pt-3"
        {...enter('rise', stagger(700, lines.length, 90))}
      >
        <span
          className="rounded-full border px-4 py-1.5 text-[11px] font-bold"
          style={{ borderColor: C.cream, color: C.cream }}
        >
          Share the receipts →
        </span>
        <Send className="h-5 w-5" style={{ color: C.cream }} aria-hidden />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */

export function PosterSlide({ deck: rawDeck, slideId, dark = false }: Props) {
  // Emoji only appear on the emoji slide; everything else renders emoji-free text.
  const deck = useMemo(() => sanitizeDeckForDisplay(rawDeck), [rawDeck]);
  const key = LAYOUT[dark ? 'dark' : 'light'][slideId] ?? 'navy';
  const surface = SURFACES[key];
  const p = paletteFor(key);
  return (
    <OnCobaltContext.Provider value={key === 'cobalt'}>
      <div
        className={`relative flex h-full w-full flex-col overflow-hidden rounded-2xl p-6 ${surface.className}`}
        style={surface.style}
      >
        {slideId === 'cover' && <CoverSlide deck={deck} dark={dark} />}
        {slideId === 'volume' && <VolumeSlide deck={deck} dark={dark} />}
        {slideId === 'months' && <MonthsSlide deck={deck} p={p} />}
        {slideId === 'clock' && <ClockSlide deck={deck} p={p} />}
        {slideId === 'week' && <WeekSlide deck={deck} p={p} />}
        {slideId === 'loudest' && <LoudestSlide deck={deck} p={p} />}
        {slideId === 'leaderboard' && <LeaderboardSlide deck={deck} dark={dark} />}
        {slideId === 'versus' && <VersusSlide deck={deck} p={p} />}
        {slideId === 'cast' && <CastSlide deck={deck} p={p} />}
        {slideId === 'duos' && <DuosSlide deck={deck} p={p} />}
        {slideId === 'emoji' && <LexiconSlide deck={deck} p={p} />}
        {slideId === 'lore' && <LoreSlide deck={deck} p={p} />}
        {slideId === 'days' && <DaysSlide deck={deck} p={p} />}
        {slideId === 'mvp' && <MvpSlide deck={deck} p={p} />}
        {slideId === 'highlights' && <ChaosFilesSlide deck={deck} p={p} />}
        {slideId === 'awards' && <AwardsSlide deck={deck} p={p} />}
        {slideId === 'awardsMore' && <AwardsSlide deck={deck} p={p} more />}
        {slideId === 'receipt' && <ReceiptSlide deck={deck} />}
      </div>
    </OnCobaltContext.Provider>
  );
}
