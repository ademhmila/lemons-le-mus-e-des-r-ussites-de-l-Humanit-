import type { HallId } from '@/data/types';

export type QualityTier = 'high' | 'balanced' | 'eco';
export type ThemeMode = 'dark' | 'light';

export type DoorControlMode = 'auto' | 'button';

export type InteractableTarget =
  | {
      kind: 'exhibit';
      id: string;
      label: string;
      accentColor: string;
      position: [number, number, number];
    }
  | {
      kind: 'door';
      hallId: HallId;
      isOpen: boolean;
      label: string;
      accentColor: string;
      position: [number, number, number];
    }
  | {
      kind: 'portal';
      slug: string;
      label: string;
      accentColor: string;
      position: [number, number, number];
    }
  | {
      kind: 'ephemeral-kiosk';
      id: 'ephemeral-kiosk';
      label: string;
      accentColor: string;
      position: [number, number, number];
    }
  | {
      kind: 'monolith-oracle';
      id: 'monolith-oracle';
      label: string;
      accentColor: string;
      position: [number, number, number];
    }
  | {
      kind: 'command-chair';
      id: 'command-chair';
      label: string;
      accentColor: string;
      position: [number, number, number];
    };

export interface InputState {
  /** Normalized horizontal input (-1 left, +1 right) */
  moveX: number;
  /** Normalized forward/back input (-1 forward, +1 backward) */
  moveZ: number;
  sprint: boolean;
}

export interface EngineCallbacks {
  onZoneChange?: (zone: HallId | 'rotunda') => void;
  onNearestTargetChange?: (target: InteractableTarget | null) => void;
  onActivateTarget?: (target: InteractableTarget) => void;
  onDoorAction?: (hallId: HallId) => void;
  onPlayerMove?: (
    x: number,
    z: number,
    yaw: number,
    y?: number,
    sprinting?: boolean,
    seated?: boolean,
  ) => void;
}
