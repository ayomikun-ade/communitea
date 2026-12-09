import type { CSSProperties } from 'react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import {
  Album02Icon,
  Alert02Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowLeft02Icon,
  ArrowRight01Icon,
  ArrowRight02Icon,
  Award01Icon,
  ChampionIcon,
  CloudUploadIcon,
  Copy01Icon,
  CrownIcon,
  Delete02Icon,
  Download04Icon,
  File01Icon,
  FireIcon,
  FlashIcon,
  Forward02Icon,
  GhostIcon,
  Globe02Icon,
  LaughingIcon,
  MaskTheater01Icon,
  Moon02Icon,
  PauseIcon,
  PencilEdit02Icon,
  PlayIcon,
  RotateLeft01Icon,
  ScrollIcon,
  SecurityCheckIcon,
  SentIcon,
  SparklesIcon,
  SquareLock02Icon,
  StickerIcon,
  Sun03Icon,
  Tick02Icon,
  VolumeHighIcon,
  VolumeMute02Icon,
} from '@hugeicons/core-free-icons';

/**
 * The app's icon set (Hugeicons, free stroke set). Each export is a small component, so
 * call sites read like `<Lock className="h-4 w-4" />`. Size comes from the className;
 * colour follows the text colour (currentColor) unless `style.color` is set.
 */
export interface IconProps {
  className?: string;
  style?: CSSProperties;
  strokeWidth?: number;
  'aria-hidden'?: boolean;
  'aria-label'?: string;
}

export type IconComponent = (props: IconProps) => React.JSX.Element;

function make(icon: IconSvgElement, name: string): IconComponent {
  function Icon({ className, style, strokeWidth = 1.8, ...aria }: IconProps) {
    return (
      <HugeiconsIcon
        icon={icon}
        size={24}
        color="currentColor"
        strokeWidth={strokeWidth}
        className={className}
        style={style}
        aria-hidden={aria['aria-label'] ? undefined : true}
        {...aria}
      />
    );
  }
  Icon.displayName = name;
  return Icon;
}

export const AlertTriangle = make(Alert02Icon, 'AlertTriangle');
export const ArrowLeft = make(ArrowLeft02Icon, 'ArrowLeft');
export const ArrowRight = make(ArrowRight02Icon, 'ArrowRight');
export const Award = make(Award01Icon, 'Award');
export const Check = make(Tick02Icon, 'Check');
export const ChevronDown = make(ArrowDown01Icon, 'ChevronDown');
export const ChevronLeft = make(ArrowLeft01Icon, 'ChevronLeft');
export const ChevronRight = make(ArrowRight01Icon, 'ChevronRight');
export const Copy = make(Copy01Icon, 'Copy');
export const Crown = make(CrownIcon, 'Crown');
export const Download = make(Download04Icon, 'Download');
export const Drama = make(MaskTheater01Icon, 'Drama');
export const FastForward = make(Forward02Icon, 'FastForward');
export const FileText = make(File01Icon, 'FileText');
export const Flame = make(FireIcon, 'Flame');
export const Ghost = make(GhostIcon, 'Ghost');
export const Globe = make(Globe02Icon, 'Globe');
export const Images = make(Album02Icon, 'Images');
export const Laugh = make(LaughingIcon, 'Laugh');
export const Lock = make(SquareLock02Icon, 'Lock');
export const Moon = make(Moon02Icon, 'Moon');
export const Pause = make(PauseIcon, 'Pause');
export const Pencil = make(PencilEdit02Icon, 'Pencil');
export const Play = make(PlayIcon, 'Play');
export const RotateCcw = make(RotateLeft01Icon, 'RotateCcw');
export const ScrollText = make(ScrollIcon, 'ScrollText');
export const Send = make(SentIcon, 'Send');
export const ShieldCheck = make(SecurityCheckIcon, 'ShieldCheck');
export const Sparkles = make(SparklesIcon, 'Sparkles');
export const Sticker = make(StickerIcon, 'Sticker');
export const Sun = make(Sun03Icon, 'Sun');
export const Trash2 = make(Delete02Icon, 'Trash2');
export const Trophy = make(ChampionIcon, 'Trophy');
export const Upload = make(CloudUploadIcon, 'Upload');
export const Volume2 = make(VolumeHighIcon, 'Volume2');
export const VolumeX = make(VolumeMute02Icon, 'VolumeX');
export const Zap = make(FlashIcon, 'Zap');
