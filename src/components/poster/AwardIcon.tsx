import {
  Award,
  Crown,
  Drama,
  Flame,
  Ghost,
  Laugh,
  Moon,
  ScrollText,
  Sticker,
  Trophy,
  Zap,
  type IconComponent,
} from '@/components/ui/icons';

// Awards carry an emoji in the data (from the deterministic engine or the AI).
// We render a matching line icon instead, so emoji only ever appear on the emoji slide.
const BY_EMOJI: Record<string, IconComponent> = {
  '👑': Crown,
  '🎭': Drama,
  '📜': ScrollText,
  '⚡': Zap,
  '👻': Ghost,
  '🔥': Flame,
  '😂': Laugh,
  '🌙': Moon,
  '🏆': Trophy,
};

const BY_KEYWORD: [RegExp, IconComponent][] = [
  [/mvp|king|queen|crown/i, Crown],
  [/sticker/i, Sticker],
  [/essay|thinkpiece|author|novel/i, ScrollText],
  [/duo|pair|inseparable/i, Zap],
  [/ghost|lurker|witness|stealth/i, Ghost],
  [/night|3am|2am|owl/i, Moon],
  [/chaos|fire|menace/i, Flame],
];

export function awardIconFor(emoji: string, award: string): IconComponent {
  const key = emoji.replace(/️/g, '');
  if (BY_EMOJI[key]) return BY_EMOJI[key];
  for (const [re, icon] of BY_KEYWORD) if (re.test(award)) return icon;
  return Award;
}

export function AwardIcon({
  emoji,
  award,
  className,
  color,
}: {
  emoji: string;
  award: string;
  className?: string;
  color?: string;
}) {
  const Icon = awardIconFor(emoji, award);
  return <Icon className={className} style={color ? { color } : undefined} strokeWidth={2.25} aria-hidden />;
}
