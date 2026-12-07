import type { DeckTheme } from '@/lib/schema/deck';

export interface ThemeConfig {
  id: DeckTheme;
  label: string;
  description: string;
  slideColors: string[];
  textClass: string;
  cardClass: string;
  innerCardClass: string;
  pillClass: string;
  accentHex: string;
}

export const THEME_REGISTRY: Record<DeckTheme, ThemeConfig> = {
  neobrutalism: {
    id: 'neobrutalism',
    label: 'Neobrutalism',
    description: 'Bold ink borders, hard shadows, and loud pop-zine colors',
    slideColors: [
      'bg-[#FACC15]',
      'bg-[#FB7185]',
      'bg-[#34D399]',
      'bg-[#38BDF8]',
      'bg-[#FDBA74]',
      'bg-[#A78BFA]',
      'bg-[#FDE047]',
      'bg-[#4ADE80]',
      'bg-[#F472B6]',
      'bg-[#E2E8F0]',
    ],
    textClass: 'text-zinc-950',
    cardClass: 'neo-card',
    innerCardClass: 'neo-card-sm bg-white text-zinc-950',
    pillClass: 'bg-zinc-950 text-white',
    accentHex: '#FACC15',
  },
  'glass-og': {
    id: 'glass-og',
    label: 'Glass OG',
    description: 'Sleek obsidian dark mode with frosted glass & emerald gradients',
    slideColors: [
      'bg-gradient-to-br from-zinc-900 via-zinc-950 to-emerald-950',
      'bg-gradient-to-br from-zinc-900 via-slate-950 to-rose-950',
      'bg-gradient-to-br from-zinc-900 via-zinc-950 to-teal-950',
      'bg-gradient-to-br from-zinc-900 via-zinc-950 to-sky-950',
      'bg-gradient-to-br from-zinc-900 via-zinc-950 to-amber-950',
      'bg-gradient-to-br from-zinc-900 via-zinc-950 to-violet-950',
      'bg-gradient-to-br from-zinc-900 via-zinc-950 to-emerald-950',
      'bg-gradient-to-br from-zinc-900 via-zinc-950 to-cyan-950',
      'bg-gradient-to-br from-zinc-900 via-zinc-950 to-fuchsia-950',
      'bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900',
    ],
    textClass: 'text-zinc-100',
    cardClass: 'border border-white/15 shadow-2xl shadow-black/60 backdrop-blur-xl',
    innerCardClass: 'border border-white/10 bg-white/10 text-zinc-100 rounded-xl',
    pillClass: 'bg-[#25D366] text-zinc-950 rounded-full',
    accentHex: '#25D366',
  },
  'retro-terminal': {
    id: 'retro-terminal',
    label: 'Retro Terminal',
    description: 'Phosphor green & amber CRT monospace logbook',
    slideColors: Array(10).fill('bg-[#07130B] font-mono-code'),
    textClass: 'text-[#4ADE80]',
    cardClass: 'border-2 border-[#4ADE80]/60 shadow-[0_0_24px_rgba(74,222,128,0.18)]',
    innerCardClass: 'border border-[#4ADE80]/40 bg-[#0D2114] text-[#86EFAC]',
    pillClass: 'bg-[#4ADE80] text-zinc-950',
    accentHex: '#4ADE80',
  },
  'y2k-receipt': {
    id: 'y2k-receipt',
    label: 'Y2K Receipt',
    description: 'Thermal paper roll & nostalgic Y2K sticker energy',
    slideColors: Array(10).fill('bg-[#FAF7F0] font-mono-code'),
    textClass: 'text-zinc-900',
    cardClass: 'border-2 border-dashed border-zinc-800 shadow-xl',
    innerCardClass: 'border border-dashed border-zinc-500 bg-white text-zinc-900',
    pillClass: 'bg-zinc-900 text-[#FAF7F0]',
    accentHex: '#FAF7F0',
  },
};

export const THEME_LIST: ThemeConfig[] = Object.values(THEME_REGISTRY);
