'use client';

import { createContext, useContext } from 'react';
import { LogoMark } from '@/components/brand/LogoMark';
import { C } from './motifs';

/** Where the current slide sits in the story, for the "07/12" counter. */
export const SlidePositionContext = createContext<{ index: number; total: number }>({
  index: 0,
  total: 1,
});

/** True when the slide background is cobalt, where the cobalt logo would disappear. */
export const OnCobaltContext = createContext(false);

const pad = (n: number) => String(n).padStart(2, '0');

/** Instagram-style header on every slide: logo, name and position in the story. */
export function StoryBar({ tone }: { tone: 'light' | 'dark' }) {
  const { index, total } = useContext(SlidePositionContext);
  const onCobalt = useContext(OnCobaltContext);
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
      <span className="text-sm font-black tracking-widest opacity-80">•••</span>
    </div>
  );
}
