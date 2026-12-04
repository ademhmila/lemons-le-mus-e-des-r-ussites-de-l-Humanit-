import type { M3IconName } from '@/components/m3/M3Icon';

export interface LocalizedText {
  fr: string;
  en: string;
  ar: string;
}

export interface ArcadeSlotConfig {
  /** Cabinet slot 1..5 in the 3D Rotunda */
  slot: number;
  /** Stable slug: "arcade-1" .. "arcade-5" */
  slug: string;
  /** 'online' when a Vercel URL is mounted; 'unconfigured' when awaiting link */
  status: 'online' | 'unconfigured';
  title: LocalizedText;
  subtitle: LocalizedText;
  sponsor: string;
  accentColor: string;
  icon: M3IconName;
  controlsHint: string;
  /** Live Vercel app URL (e.g. https://team-game.vercel.app) */
  vercelUrl: string | null;
  /** Entry path appended to vercelUrl (defaults to "/") */
  entryPath: string;
  updatedAt: number;
}

export interface ArcadeRegistrationInput {
  slot: number;
  vercelUrl: string;
  title?: Partial<LocalizedText>;
  subtitle?: Partial<LocalizedText>;
  sponsor?: string;
  accentColor?: string;
  controlsHint?: string;
  entryPath?: string;
}
