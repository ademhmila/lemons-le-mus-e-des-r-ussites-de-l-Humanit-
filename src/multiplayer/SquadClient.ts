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
 * Resilient 3-Tier Co-Op Client:
 * 1) Same-origin Edge WebSocket (`/api/ws?room=CODE` on Cloudflare Workers / Wrangler).
 * 2) Local Dev WebSocket Relay (`ws://<hostname>:3001/api/ws?room=CODE` during `next dev` & LAN).
 * 3) Offline/Static Fallback (`BroadcastChannel` across tabs).
 * Includes trailing move flush + 2.5s heartbeat so stop/exit states never go stale.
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
  private pendingMovePose: SquadPlayerState | null = null;
  private flushTimerId: number | null = null;
  private heartbeatTimerId: number | null = null;
  private connectTimeoutId: number | null = null;
  private reconnectTimerId: number | null = null;
  private closedExplicitly = false;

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

    const candidates: string[] = [];
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    candidates.push(`${proto}//${window.location.host}/api/ws?room=${encodeURIComponent(roomCode)}`);

    if (window.location.protocol === 'http:' && window.location.port !== '3001') {
      candidates.push(`ws://${window.location.hostname}:3001/api/ws?room=${encodeURIComponent(roomCode)}`);
    }

    this.tryCandidate(candidates, 0, roomCode);
  }

  private tryCandidate(candidates: string[], index: number, roomCode: string) {
    if (this.closedExplicitly) return;
    if (index >= candidates.length) {
      this.startLocalBroadcastFallback(roomCode);
      return;
    }

    const wsUrl = candidates[index];
    let settled = false;

    try {
      const sock = new WebSocket(wsUrl);
      this.ws = sock;

      const failOver = () => {
        if (settled || this.closedExplicitly) return;
        settled = true;
        if (this.connectTimeoutId !== null) {
          clearTimeout(this.connectTimeoutId);
          this.connectTimeoutId = null;
        }
        try {
          sock.close();
        } catch {
          // Ignore
        }
        if (this.ws === sock) this.ws = null;
        this.tryCandidate(candidates, index + 1, roomCode);
      };

      this.connectTimeoutId = window.setTimeout(failOver, 1150);

      sock.addEventListener('open', () => {
        if (this.closedExplicitly) {
          sock.close();
          return;
        }
        settled = true;
        if (this.connectTimeoutId !== null) {
          clearTimeout(this.connectTimeoutId);
          this.connectTimeoutId = null;
        }
        this.setMode('cloudflare-ws');
        this.sendRaw({ type: 'join', player: this.localPlayer });
        this.startHeartbeat();
      });

      sock.addEventListener('message', (ev) => {
        if (typeof ev.data !== 'string') return;
        this.handleIncomingJson(ev.data);
      });

      sock.addEventListener('error', failOver);

      sock.addEventListener('close', () => {
        if (!settled) {
          failOver();
        } else if (!this.closedExplicitly && this.mode === 'cloudflare-ws') {
          this.stopHeartbeat();
          this.setMode('disconnected');
          if (this.reconnectTimerId === null && this.roomCode && this.localPlayer && typeof window !== 'undefined') {
            this.reconnectTimerId = window.setTimeout(() => {
              this.reconnectTimerId = null;
              if (!this.closedExplicitly && this.roomCode && this.localPlayer) {
                this.connect(this.roomCode, this.localPlayer);
              }
            }, 2500);
          }
        }
      });
    } catch {
      this.tryCandidate(candidates, index + 1, roomCode);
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
    this.startHeartbeat();

    channel.onmessage = (ev) => {
      const msg = ev.data as Record<string, unknown> | null;
      if (!msg || typeof msg !== 'object') return;
      if (msg._sender === this.localPlayer?.id) return;

      if (msg.type === 'bc_hello' && msg.player) {
        const remote = msg.player as SquadPlayerState;
        this.handlers.onPlayerJoined?.(remote);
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

  private startHeartbeat() {
    this.stopHeartbeat();
    if (typeof window === 'undefined') return;
    this.heartbeatTimerId = window.setInterval(() => {
      if (!this.localPlayer || this.closedExplicitly) return;
      this.dispatchPose(this.localPlayer);
    }, 2500);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimerId !== null) {
      clearInterval(this.heartbeatTimerId);
      this.heartbeatTimerId = null;
    }
  }

  public disconnect() {
    this.closedExplicitly = true;
    this.stopHeartbeat();
    if (this.reconnectTimerId !== null) {
      clearTimeout(this.reconnectTimerId);
      this.reconnectTimerId = null;
    }
    if (this.connectTimeoutId !== null) {
      clearTimeout(this.connectTimeoutId);
      this.connectTimeoutId = null;
    }
    if (this.flushTimerId !== null) {
      clearTimeout(this.flushTimerId);
      this.flushTimerId = null;
    }
    this.pendingMovePose = null;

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

  private poseKey(pose: SquadPlayerState): string {
    return `${pose.x.toFixed(2)},${pose.y.toFixed(2)},${pose.z.toFixed(2)},${pose.yaw.toFixed(2)},${pose.sprint ? 1 : 0},${pose.airborne ? 1 : 0},${pose.seated ? 1 : 0},${pose.zone},${pose.activeDefi ?? ''},${pose.viewMode},${pose.name},${pose.color},${pose.archetype},${pose.locale}`;
  }

  public sendMove(pose: SquadPlayerState) {
    this.localPlayer = pose;
    if (this.mode === 'disconnected' || this.mode === 'connecting') return;

    const key = this.poseKey(pose);
    if (key === this.lastPoseKey) return;

    const now = performance.now();
    const elapsed = now - this.lastMoveSentAt;
    if (elapsed < 85) {
      // Queue trailing pose so stop / activeDefi:null / archetype changes are NEVER dropped
      this.pendingMovePose = pose;
      if (this.flushTimerId === null && typeof window !== 'undefined') {
        this.flushTimerId = window.setTimeout(() => {
          this.flushTimerId = null;
          if (this.pendingMovePose) {
            const toFlush = this.pendingMovePose;
            this.pendingMovePose = null;
            this.lastMoveSentAt = performance.now();
            this.lastPoseKey = this.poseKey(toFlush);
            this.dispatchPose(toFlush);
          }
        }, 90 - elapsed);
      }
      return;
    }

    this.pendingMovePose = null;
    this.lastMoveSentAt = now;
    this.lastPoseKey = key;
    this.dispatchPose(pose);
  }

  private dispatchPose(pose: SquadPlayerState) {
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
