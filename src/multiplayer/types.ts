import type { Locale } from '@/i18n/config';

export type SquadConnectionMode = 'disconnected' | 'connecting' | 'cloudflare-ws' | 'local-broadcast';

export type TacticalPingKind = 'come_here' | 'restore_hall' | 'join_portals' | 'join_defi';

export interface SquadPlayerState {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  sprint: boolean;
  airborne: boolean;
  seated: boolean;
  zone: string;
  activeDefi: string | null;
  viewMode: '3d' | '2d';
  locale: Locale;
  updatedAt: number;
}

export interface TacticalPing {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  kind: TacticalPingKind;
  hallId?: string;
  portalSlug?: string;
  x: number;
  z: number;
  timestamp: number;
}

export interface DefiScoreEntry {
  playerId: string;
  name: string;
  color: string;
  score: number;
  updatedAt: number;
}

export interface DefiSquadEvent {
  slug: string;
  senderId: string;
  senderName: string;
  eventType: string;
  payload: Record<string, unknown>;
}

/**
 * Optional non-breaking multiplayer contract passed to 5-Défis plugins via DefiPluginProps.
 * Plugins that do not use multiplayer work unmodified; Co-Op plugins read peers/scores or send events.
 */
export interface SquadDefiBridge {
  connected: boolean;
  connectionMode: SquadConnectionMode;
  roomCode: string | null;
  localPlayer: SquadPlayerState;
  peers: SquadPlayerState[];
  scores: DefiScoreEntry[];
  sendEvent: (eventType: string, payload?: Record<string, unknown>) => void;
  submitScore: (score: number) => void;
  subscribe: (listener: (ev: DefiSquadEvent) => void) => () => void;
}

export const SUIT_COLORS = [
  { hex: '#5C9EFF', label: 'Indigo' },
  { hex: '#00BFA5', label: 'Emerald' },
  { hex: '#FF6B9D', label: 'Rose' },
  { hex: '#F9AB00', label: 'Amber' },
  { hex: '#C084FC', label: 'Violet' },
  { hex: '#38BDF8', label: 'Cyan' },
] as const;
