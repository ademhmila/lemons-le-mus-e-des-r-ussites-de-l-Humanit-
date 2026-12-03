import type { ComponentType } from 'react';
import type { Locale } from '@/i18n/config';
import type { M3IconName } from '@/components/m3/M3Icon';
import type { SquadDefiBridge } from '@/multiplayer/types';

export interface LocalizedText {
  fr: string;
  en: string;
  ar: string;
}

export interface DefiPluginProps {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  theme: 'light' | 'dark';
  reducedMotion: boolean;
  onReturnToMuseum: () => void;
  /** Optional live Co-Op Squad bridge for multiplayer-ready challenges */
  multiplayer?: SquadDefiBridge;
}

export interface DefiPluginManifest {
  /** Unique URL slug (e.g. "defi-1" or "ergonomie-nuit") */
  slug: string;
  /** Portal slot in the 3D Rotunda (1..5 or higher) */
  slot: number;
  /** 'active' displays live badge; 'placeholder' indicates slot ready for drop-in */
  status: 'active' | 'placeholder';
  title: LocalizedText;
  subtitle: LocalizedText;
  sponsor?: string;
  /** Hex accent color for the 3D glowing portal & M3 card tint */
  portalColor: string;
  icon: M3IconName;
  /**
   * 'embedded': React component mounted inside M3 header chrome
   * 'fullscreen': React component takes full viewport with floating Return FAB
   * 'iframe': Loads standalone static app from iframeSrc (e.g. /defis/slug/index.html)
   */
  renderMode: 'embedded' | 'fullscreen' | 'iframe';
  iframeSrc?: string;
  /** Lazy React component loader for code-splitting */
  loader?: () => Promise<{ default: ComponentType<DefiPluginProps> }>;
}
