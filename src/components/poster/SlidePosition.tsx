'use client';

import { createContext, useContext } from 'react';
import { LogoMark } from '@/components/brand/LogoMark';
import { Pause, Play } from '@/components/ui/icons';
import { C } from './motifs';

/** Where the current slide sits in the story, for the "07/12" counter. */
export const SlidePositionContext = createContext<{ index: number; total: number }>({
  index: 0,
  total: 1,
});

/** True when the slide background is cobalt, where the cobalt logo would disappear. */
export const OnCobaltContext = createContext(false);

/**
 * Story playback controls, provided only by the live story player. Thumbnails, the share
 * card and PNG exports have none, so their slides show the plain decorative dots instead.
 */
export const PlaybackContext = createContext<{
  paused: boolean;
  togglePause: () => void;
  /** A slide asks to hold the story while someone reads something they opened. */
  setReading: (reading: boolean) => void;
} | null>(null);

const pad = (n: number) => String(n).padStart(2, '0');

/** Instagram-style header on every slide: logo, name and position in the story. */
export function StoryBar({ tone }: { tone: 'light' | 'dark' }) {
  const { index, total } = useContext(SlidePositionContext);
  const onCobalt = useContext(OnCobaltContext);
  const playback = useContext(PlaybackContext);
  const fg = tone === 'light' ? C.cream : C.ink;
  return (
    <div className="relative z-20 flex items-center justify-between" style={{ color: fg }}>
      <div className="flex items-center gap-2">
        <LogoMark size={24} inverse={onCobalt} />
        <span className="text-[11px] font-bold">CommuniTea</span>
        <span className="text-[11px] opacity-60">
          {pad(index + 1)}/{pad(total)}
        </span>
      </div>
      {playback ? (
        <button
          type="button"
          data-interactive
          onClick={playback.togglePause}
          aria-label={playback.paused ? 'Play story' : 'Pause story'}
          aria-pressed={playback.paused}
          className="-m-1.5 flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-current/10"
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full border-[1.5px]"
            style={{ borderColor: `${fg}66` }}
          >
            {playback.paused ? (
              <Play className="h-3.5 w-3.5" strokeWidth={2.4} />
            ) : (
              <Pause className="h-3.5 w-3.5" strokeWidth={2.4} />
            )}
          </span>
        </button>
      ) : (
        <span className="text-sm font-black tracking-widest opacity-80">•••</span>
      )}
    </div>
  );
}
