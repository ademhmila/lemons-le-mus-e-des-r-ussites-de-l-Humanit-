import type { ExhibitItem } from '@/data/types';
import type {
  DefiScoreEntry,
  DefiSquadEvent,
  SquadConnectionMode,
  SquadPlayerState,
  TacticalPing,
} from './types';

export interface SquadClientHandlers {
  onStatusChange?: (mode: SquadConnectionMode) => void;
  onSnapshot?: (snapshot: {
    players: SquadPlayerState[];
    restoredIds: string[];
    ephemeralExhibits: ExhibitItem[];
    defiScores: Record<string, DefiScoreEntry[]>;
  }) => void;
  onPlayerJoined?: (player: SquadPlayerState) => void;
  onPlayerMoved?: (player: SquadPlayerState) => void;
  onPlayerLeft?: (playerId: string) => void;
  onTacticalPing?: (ping: TacticalPing) => void;
  onEmote?: (playerId: string, emote: string) => void;
  onMemoryRestored?: (exhibitId: string, byPlayerName: string) => void;
  onEphemeralAdded?: (exhibit: ExhibitItem, byPlayerName: string) => void;
  onDefiScores?: (slug: string, scores: DefiScoreEntry[]) => void;
  onDefiEvent?: (ev: DefiSquadEvent) => void;
}

/**
 * Dual-transport Co-Op client:
 * 1) Primary: Cloudflare Workers + Durable Objects WebSocket (`/api/ws?room=CODE`).
 * 2) Automatic Fallback: `BroadcastChannel` multi-tab sync when running Next.js dev/offline.
 */
export class SquadClient {
  private ws: WebSocket | null = null;
  private bc: BroadcastChannel | null = null;
  private mode: SquadConnectionMode = 'disconnected';
  private roomCode: string | null = null;
  private localPlayer: SquadPlayerState | null = null;
  private handlers: SquadClientHandlers;
  private lastMoveSentAt = 0;
  private lastPoseKey = '';
  private closedExplicitly = false;
  private connectTimeoutId: number | null = null;

  constructor(handlers: SquadClientHandlers) {
    this.handlers = handlers;
  }

  public getMode() {
    return this.mode;
  }

  public connect(roomCode: string, localPlayer: SquadPlayerState) {
    this.disconnect();
    this.closedExplicitly = false;
    this.roomCode = roomCode;
    this.localPlayer = localPlayer;
    this.setMode('connecting');

    if (typeof window === 'undefined') return;

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/api/ws?room=${encodeURIComponent(roomCode)}`;

    let opened = false;
    try {
      const sock = new WebSocket(wsUrl);
      this.ws = sock;

      this.connectTimeoutId = window.setTimeout(() => {
        if (!opened && !this.closedExplicitly) {
          try {
            sock.close();
          } catch {
            // Ignore
          }
          this.ws = null;
          this.startLocalBroadcastFallback(roomCode);
        }
      }, 2400);

      sock.addEventListener('open', () => {
        if (this.closedExplicitly) {
          sock.close();
          return;
        }
        opened = true;
        if (this.connectTimeoutId !== null) {
          clearTimeout(this.connectTimeoutId);
          this.connectTimeoutId = null;
        }
        this.setMode('cloudflare-ws');
        this.sendRaw({ type: 'join', player: this.localPlayer });
      });

      sock.addEventListener('message', (ev) => {
        if (typeof ev.data !== 'string') return;
        this.handleIncomingJson(ev.data);
      });

      sock.addEventListener('error', () => {
        if (!opened && !this.closedExplicitly) {
          if (this.connectTimeoutId !== null) {
            clearTimeout(this.connectTimeoutId);
            this.connectTimeoutId = null;
          }
          this.ws = null;
          this.startLocalBroadcastFallback(roomCode);
        }
      });

      sock.addEventListener('close', () => {
        if (!opened && !this.closedExplicitly && this.mode === 'connecting') {
          this.startLocalBroadcastFallback(roomCode);
        } else if (!this.closedExplicitly && this.mode === 'cloudflare-ws') {
          this.setMode('disconnected');
        }
      });
    } catch {
      this.startLocalBroadcastFallback(roomCode);
    }
  }

  private startLocalBroadcastFallback(roomCode: string) {
    if (this.closedExplicitly) return;
    if (typeof BroadcastChannel === 'undefined') {
      this.setMode('disconnected');
      return;
    }
    if (this.bc) return;

    const channel = new BroadcastChannel(`chronos2046_squad_${roomCode}`);
    this.bc = channel;
    this.setMode('local-broadcast');

    channel.onmessage = (ev) => {
      const msg = ev.data as Record<string, unknown> | null;
      if (!msg || typeof msg !== 'object') return;
      if (msg._sender === this.localPlayer?.id) return;

      if (msg.type === 'bc_hello' && msg.player) {
        const remote = msg.player as SquadPlayerState;
        this.handlers.onPlayerJoined?.(remote);
        // Reply with our current pose so the newcomer sees us immediately
        if (this.localPlayer) {
          channel.postMessage({
            _sender: this.localPlayer.id,
            type: 'player_joined',
            player: this.localPlayer,
          });
        }
        return;
      }

      this.dispatchParsed(msg);
    };

    if (this.localPlayer) {
      channel.postMessage({
        _sender: this.localPlayer.id,
        type: 'bc_hello',
        player: this.localPlayer,
      });
    }
  }

  public disconnect() {
    this.closedExplicitly = true;
    if (this.connectTimeoutId !== null) {
      clearTimeout(this.connectTimeoutId);
      this.connectTimeoutId = null;
    }
    if (this.ws) {
      try {
        this.ws.close(1000, 'leave');
      } catch {
        // Ignore
      }
      this.ws = null;
    }
    if (this.bc) {
      if (this.localPlayer) {
        try {
          this.bc.postMessage({
            _sender: this.localPlayer.id,
            type: 'player_left',
            playerId: this.localPlayer.id,
          });
        } catch {
          // Ignore
        }
      }
      this.bc.close();
      this.bc = null;
    }
    this.lastPoseKey = '';
    this.setMode('disconnected');
  }

  public sendMove(pose: SquadPlayerState) {
    this.localPlayer = pose;
    if (this.mode === 'disconnected' || this.mode === 'connecting') return;

    const key = `${pose.x.toFixed(2)},${pose.y.toFixed(2)},${pose.z.toFixed(2)},${pose.yaw.toFixed(2)},${pose.sprint ? 1 : 0},${pose.airborne ? 1 : 0},${pose.seated ? 1 : 0},${pose.zone},${pose.activeDefi ?? ''},${pose.viewMode},${pose.name},${pose.color}`;
    if (key === this.lastPoseKey) return;

    const now = performance.now();
    if (now - this.lastMoveSentAt < 85) return;

    this.lastMoveSentAt = now;
    this.lastPoseKey = key;

    if (this.mode === 'cloudflare-ws') {
      this.sendRaw({ type: 'move', pose });
    } else if (this.bc && this.localPlayer) {
      this.bc.postMessage({ _sender: this.localPlayer.id, type: 'player_moved', player: pose });
    }
  }

  public sendPing(ping: TacticalPing) {
    if (this.mode === 'cloudflare-ws') {
      this.sendRaw({ type: 'ping', ping });
    } else if (this.bc && this.localPlayer) {
      this.handlers.onTacticalPing?.(ping);
      this.bc.postMessage({ _sender: this.localPlayer.id, type: 'tactical_ping', ping });
    }
  }

  public sendEmote(emote: string) {
    if (!this.localPlayer) return;
    if (this.mode === 'cloudflare-ws') {
      this.sendRaw({ type: 'emote', emote });
    } else if (this.bc) {
      this.bc.postMessage({
        _sender: this.localPlayer.id,
        type: 'player_emote',
        playerId: this.localPlayer.id,
        emote,
      });
    }
  }

  public sendMemoryRestored(exhibitId: string) {
    if (!this.localPlayer) return;
    if (this.mode === 'cloudflare-ws') {
      this.sendRaw({ type: 'restore', exhibitId });
    } else if (this.bc) {
      this.bc.postMessage({
        _sender: this.localPlayer.id,
        type: 'memory_restored',
        exhibitId,
        byPlayerName: this.localPlayer.name,
      });
    }
  }

  public sendEphemeralCreated(exhibit: ExhibitItem) {
    if (!this.localPlayer) return;
    if (this.mode === 'cloudflare-ws') {
      this.sendRaw({ type: 'ephemeral', exhibit });
    } else if (this.bc) {
      this.bc.postMessage({
        _sender: this.localPlayer.id,
        type: 'ephemeral_added',
        exhibit,
        byPlayerName: this.localPlayer.name,
      });
    }
  }

  public sendDefiEvent(slug: string, eventType: string, payload: Record<string, unknown>) {
    if (!this.localPlayer) return;
    if (this.mode === 'cloudflare-ws') {
      this.sendRaw({ type: 'defi_event', slug, eventType, payload });
    } else if (this.bc) {
      this.bc.postMessage({
        _sender: this.localPlayer.id,
        type: 'defi_event',
        slug,
        senderId: this.localPlayer.id,
        senderName: this.localPlayer.name,
        eventType,
        payload,
      });
    }
  }

  private setMode(next: SquadConnectionMode) {
    if (this.mode === next) return;
    this.mode = next;
    this.handlers.onStatusChange?.(next);
  }

  private sendRaw(obj: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(obj));
      } catch {
        // Ignore send race
      }
    }
  }

  private handleIncomingJson(raw: string) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      this.dispatchParsed(parsed);
    } catch {
      // Ignore malformed JSON
    }
  }

  private dispatchParsed(msg: Record<string, unknown>) {
    switch (msg.type) {
      case 'room_snapshot':
        this.handlers.onSnapshot?.({
          players: Array.isArray(msg.players) ? (msg.players as SquadPlayerState[]) : [],
          restoredIds: Array.isArray(msg.restoredIds) ? (msg.restoredIds as string[]) : [],
          ephemeralExhibits: Array.isArray(msg.ephemeralExhibits)
            ? (msg.ephemeralExhibits as ExhibitItem[])
            : [],
          defiScores:
            msg.defiScores && typeof msg.defiScores === 'object'
              ? (msg.defiScores as Record<string, DefiScoreEntry[]>)
              : {},
        });
        break;
      case 'player_joined':
        if (msg.player) this.handlers.onPlayerJoined?.(msg.player as SquadPlayerState);
        break;
      case 'player_moved':
        if (msg.player) this.handlers.onPlayerMoved?.(msg.player as SquadPlayerState);
        break;
      case 'player_left':
        if (typeof msg.playerId === 'string') this.handlers.onPlayerLeft?.(msg.playerId);
        break;
      case 'tactical_ping':
        if (msg.ping) this.handlers.onTacticalPing?.(msg.ping as TacticalPing);
        break;
      case 'player_emote':
        if (typeof msg.playerId === 'string' && typeof msg.emote === 'string') {
          this.handlers.onEmote?.(msg.playerId, msg.emote);
        }
        break;
      case 'memory_restored':
        if (typeof msg.exhibitId === 'string') {
          this.handlers.onMemoryRestored?.(
            msg.exhibitId,
            typeof msg.byPlayerName === 'string' ? msg.byPlayerName : 'Explorer',
          );
        }
        break;
      case 'ephemeral_added':
        if (msg.exhibit) {
          this.handlers.onEphemeralAdded?.(
            msg.exhibit as ExhibitItem,
            typeof msg.byPlayerName === 'string' ? msg.byPlayerName : 'Explorer',
          );
        }
        break;
      case 'defi_scores':
        if (typeof msg.slug === 'string' && Array.isArray(msg.scores)) {
          this.handlers.onDefiScores?.(msg.slug, msg.scores as DefiScoreEntry[]);
        }
        break;
      case 'defi_event':
        if (typeof msg.slug === 'string') {
          this.handlers.onDefiEvent?.({
            slug: msg.slug,
            senderId: typeof msg.senderId === 'string' ? msg.senderId : '',
            senderName: typeof msg.senderName === 'string' ? msg.senderName : 'Explorer',
            eventType: typeof msg.eventType === 'string' ? msg.eventType : 'sync',
            payload:
              msg.payload && typeof msg.payload === 'object'
                ? (msg.payload as Record<string, unknown>)
                : {},
          });
        }
        break;
    }
  }
}
