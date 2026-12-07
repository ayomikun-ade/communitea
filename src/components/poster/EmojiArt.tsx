'use client';

import { createContext, useContext, useMemo, useState } from 'react';

/**
 * Emoji artwork for the emoji slide. Every set below is openly licensed and served by a CDN
 * that allows cross-origin use (needed for PNG export). Apple's iOS set is deliberately not
 * here: its licence doesn't allow use outside Apple platforms.
 *
 * To change the set used across the app, change EMOJI_SET.
 */
export type EmojiSetId =
  | 'fluent-3d'
  | 'fluent-flat'
  | 'noto'
  | 'noto-animated'
  | 'twemoji'
  | 'openmoji'
  | 'native';

export const EMOJI_SET: EmojiSetId = 'noto';

export const EMOJI_SETS: Record<EmojiSetId, { label: string; licence: string }> = {
  'fluent-3d': { label: 'Fluent 3D (Microsoft)', licence: 'MIT' },
  'fluent-flat': { label: 'Fluent Flat (Microsoft)', licence: 'MIT' },
  noto: { label: 'Noto (Google)', licence: 'Apache 2.0' },
  'noto-animated': { label: 'Noto Animated (Google)', licence: 'CC BY 4.0, credit needed' },
  twemoji: { label: 'Twemoji (Twitter/X)', licence: 'CC BY 4.0, credit needed' },
  openmoji: { label: 'OpenMoji', licence: 'CC BY-SA 4.0, credit needed' },
  native: { label: "Device's own emoji", licence: 'n/a' },
};

/** Lets previews render a specific set; the app uses EMOJI_SET. */
export const EmojiSetContext = createContext<EmojiSetId>(EMOJI_SET);

function codepoints(char: string): string[] {
  return Array.from(char).map((c) => c.codePointAt(0)!.toString(16));
}

/** Candidate URLs, best first. Sets disagree on whether FE0F is part of the filename. */
function sources(set: EmojiSetId, char: string): string[] {
  const cps = codepoints(char);
  const noFe0f = cps.filter((c) => c !== 'fe0f');
  const isZwj = cps.includes('200d');
  const withFe0f = cps[cps.length - 1] === 'fe0f' ? cps : [...cps, 'fe0f'];
  // Twemoji/OpenMoji keep FE0F only inside ZWJ sequences.
  const twStyle = isZwj ? cps : noFe0f;

  const uniq = (list: string[]) => [...new Set(list)];
  switch (set) {
    case 'fluent-3d':
      return uniq([cps, withFe0f, noFe0f].map((c) => c.join('-'))).map(
        (c) => `https://cdn.jsdelivr.net/npm/@lobehub/fluent-emoji-3d@1.1.0/assets/${c}.webp`
      );
    case 'fluent-flat':
      return uniq([cps, withFe0f, noFe0f].map((c) => c.join('-'))).map(
        (c) => `https://cdn.jsdelivr.net/npm/@lobehub/fluent-emoji-flat@1.1.0/assets/${c}.svg`
      );
    case 'noto':
      return [`https://fonts.gstatic.com/s/e/notoemoji/latest/${noFe0f.join('_')}/emoji.svg`];
    case 'noto-animated':
      // Animated where Google has made one, otherwise the static Noto artwork.
      return [
        `https://fonts.gstatic.com/s/e/notoemoji/latest/${noFe0f.join('_')}/512.webp`,
        `https://fonts.gstatic.com/s/e/notoemoji/latest/${noFe0f.join('_')}/emoji.svg`,
      ];
    case 'twemoji':
      return uniq([twStyle, cps].map((c) => c.join('-'))).map(
        (c) => `https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/${c}.svg`
      );
    case 'openmoji':
      return uniq([twStyle, cps].map((c) => c.join('-').toUpperCase())).map(
        (c) => `https://cdn.jsdelivr.net/npm/openmoji@15.1.0/color/svg/${c}.svg`
      );
    case 'native':
      return [];
  }
}

export function EmojiArt({
  char,
  size,
  className = '',
  set: setOverride,
}: {
  char: string;
  size: number;
  className?: string;
  set?: EmojiSetId;
}) {
  const contextSet = useContext(EmojiSetContext);
  const set = setOverride ?? contextSet;
  const srcs = useMemo(() => sources(set, char), [set, char]);
  const [attempt, setAttempt] = useState(0);

  // Out of candidates (or the native set): fall back to the device's own emoji.
  if (attempt >= srcs.length) {
    return (
      <span
        className={`inline-flex items-center justify-center ${className}`}
        style={{ width: size, height: size, fontSize: size * 0.85, lineHeight: 1 }}
      >
        {char}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- remote CDN artwork, sized by us
    <img
      key={srcs[attempt]}
      src={srcs[attempt]}
      alt={char}
      width={size}
      height={size}
      draggable={false}
      crossOrigin="anonymous"
      onError={() => setAttempt((a) => a + 1)}
      className={`inline-block select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
