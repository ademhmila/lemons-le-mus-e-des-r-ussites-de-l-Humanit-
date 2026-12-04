'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ExhibitItem } from '@/data/types';
import type { Locale } from '@/i18n/config';
import { useMuseum } from '@/store/MuseumContext';
import { SquadClient } from './SquadClient';
import {
  CHARACTER_ARCHETYPES,
  SUIT_COLORS,
  normalizeArchetype,
  type CharacterArchetype,
  type DefiScoreEntry,
  type DefiSquadEvent,
  type SquadConnectionMode,
  type SquadDefiBridge,
  type SquadPlayerState,
  type TacticalPing,
  type TacticalPingKind,
} from './types';

interface SquadContextValue {
  connectionMode: SquadConnectionMode;
  roomCode: string | null;
  localPlayer: SquadPlayerState;
  peers: SquadPlayerState[];
  activePing: TacticalPing | null;
  lastRemoteEmote: { playerId: string; emote: string; seq: number } | null;
  defiScores: Record<string, DefiScoreEntry[]>;
  setLocalIdentity: (name: string, color: string, archetype?: CharacterArchetype) => void;
  connectRoom: (code: string) => void;
  disconnectRoom: () => void;
  updateLocalPose: (partial: {
    x?: number;
    y?: number;
    z?: number;
    yaw?: number;
    sprint?: boolean;
    airborne?: boolean;
    seated?: boolean;
    zone?: string;
    activeDefi?: string | null;
    viewMode?: '3d' | '2d';
  }) => void;
  sendTacticalPing: (
    kind: TacticalPingKind,
    opts?: { hallId?: string; portalSlug?: string; x?: number; z?: number },
  ) => void;
  clearActivePing: () => void;
  sendEmote: (emote: string) => void;
  broadcastMemoryRestored: (exhibitId: string) => void;
  broadcastEphemeralCreated: (exhibit: ExhibitItem) => void;
  getDefiBridge: (slug: string) => SquadDefiBridge;
}

const SquadContext = createContext<SquadContextValue | null>(null);

const PROFILE_KEY = 'chronos2046_squad_profile_v1';
const ROOM_KEY = 'chronos2046_squad_room_v1';

function createRandomId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().slice(0, 12);
  }
  return `exp_${Math.random().toString(36).slice(2, 10)}`;
}

export function SquadProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const { viewMode, activeHallId, restoreMemory, addEphemeralExhibit, ephemeralExhibits, announce } =
    useMuseum();

  const [connectionMode, setConnectionMode] = useState<SquadConnectionMode>('disconnected');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [peersMap, setPeersMap] = useState<Record<string, SquadPlayerState>>({});
  const [activePing, setActivePing] = useState<TacticalPing | null>(null);
  const [lastRemoteEmote, setLastRemoteEmote] = useState<{
    playerId: string;
    emote: string;
    seq: number;
  } | null>(null);
  const [defiScores, setDefiScores] = useState<Record<string, DefiScoreEntry[]>>({});

  const [localPlayer, setLocalPlayer] = useState<SquadPlayerState>(() => ({
    id: 'local_pending',
    name: 'Nuitudiant',
    color: SUIT_COLORS[0].hex,
    archetype: 'chrono',
    x: 0,
    y: 0,
    z: 7.2,
    yaw: Math.PI,
    sprint: false,
    airborne: false,
    seated: false,
    zone: 'rotunda',
    activeDefi: null,
    viewMode: '3d',
    locale,
    updatedAt: 0,
  }));

  const localPlayerRef = useRef(localPlayer);
  localPlayerRef.current = localPlayer;

  const clientRef = useRef<SquadClient | null>(null);
  const ephemeralIdsRef = useRef<Set<string>>(new Set());
  ephemeralIdsRef.current = new Set(ephemeralExhibits.map((e) => e.id));

  const defiListenersRef = useRef<Set<(ev: DefiSquadEvent) => void>>(new Set());
  const pingTimeoutRef = useRef<number | null>(null);

  // Always generate a unique in-memory instance ID per tab so Duplicate Tab / window.open never collide
  useEffect(() => {
    const instanceId = createRandomId();
    let isGuestTest = false;
    let qRoom: string | null = null;
    try {
      const params = new URLSearchParams(window.location.search);
      isGuestTest = params.get('guest') === '1';
      qRoom = params.get('room');
    } catch {
      // Ignore
    }

    const shortCode = instanceId.replace(/-/g, '').slice(-4).toUpperCase();
    let savedName = isGuestTest ? `Ami-${shortCode}` : `Nuit-${shortCode}`;
    let savedColor: string = SUIT_COLORS[(instanceId.charCodeAt(0) + (isGuestTest ? 2 : 0)) % SUIT_COLORS.length].hex;
    let savedArchetype: CharacterArchetype = isGuestTest
      ? CHARACTER_ARCHETYPES[1 + (instanceId.charCodeAt(0) % (CHARACTER_ARCHETYPES.length - 1))].id
      : 'chrono';

    if (!isGuestTest) {
      try {
        const raw = localStorage.getItem(PROFILE_KEY);
        if (raw) {
          const p = JSON.parse(raw) as { name?: string; color?: string; archetype?: unknown };
          if (p.name) savedName = p.name;
          if (p.color) savedColor = p.color;
          if (p.archetype) savedArchetype = normalizeArchetype(p.archetype);
        }
      } catch {
        // Ignore
      }
    }

    // Spread players slightly around the Rotunda entrance so spawning never stacks avatars on exact (0, 7.2)
    const hashSeed = (instanceId.charCodeAt(0) * 31 + instanceId.charCodeAt(1)) % 7;
    const spawnOffsetX = Number(((hashSeed - 3) * 0.55).toFixed(2));

    const hydratedPlayer: SquadPlayerState = {
      ...localPlayerRef.current,
      id: instanceId,
      name: savedName,
      color: savedColor,
      archetype: savedArchetype,
      x: spawnOffsetX,
      z: 7.2,
      locale,
      updatedAt: Date.now(),
    };
    localPlayerRef.current = hydratedPlayer;
    setLocalPlayer(hydratedPlayer);

    const client = new SquadClient({
      onStatusChange: (mode) => setConnectionMode(mode),
      onSnapshot: (snap) => {
        const nextMap: Record<string, SquadPlayerState> = {};
        for (const pl of snap.players) {
          if (pl.id !== localPlayerRef.current.id) nextMap[pl.id] = pl;
        }
        setPeersMap(nextMap);
        for (const memId of snap.restoredIds) {
          restoreMemory(memId);
        }
        for (const eph of snap.ephemeralExhibits) {
          if (!ephemeralIdsRef.current.has(eph.id)) {
            addEphemeralExhibit(eph);
          }
        }
        setDefiScores(snap.defiScores);
      },
      onPlayerJoined: (player) => {
        if (player.id === localPlayerRef.current.id) return;
        setPeersMap((prev) => ({ ...prev, [player.id]: player }));
      },
      onPlayerMoved: (player) => {
        if (player.id === localPlayerRef.current.id) return;
        setPeersMap((prev) => ({ ...prev, [player.id]: player }));
      },
      onPlayerLeft: (playerId) => {
        setPeersMap((prev) => {
          if (!(playerId in prev)) return prev;
          const copy = { ...prev };
          delete copy[playerId];
          return copy;
        });
      },
      onTacticalPing: (ping) => {
        setActivePing(ping);
        if (pingTimeoutRef.current !== null) clearTimeout(pingTimeoutRef.current);
        pingTimeoutRef.current = window.setTimeout(() => setActivePing(null), 9500);
      },
      onEmote: (playerId, emote) => {
        setLastRemoteEmote({ playerId, emote, seq: Date.now() });
      },
      onMemoryRestored: (exhibitId, byName) => {
        restoreMemory(exhibitId);
        announce(`${byName} -> ${exhibitId}`);
      },
      onEphemeralAdded: (exhibit) => {
        if (!ephemeralIdsRef.current.has(exhibit.id)) {
          addEphemeralExhibit(exhibit);
        }
      },
      onDefiScores: (slug, scores) => {
        setDefiScores((prev) => ({ ...prev, [slug]: scores }));
      },
      onDefiEvent: (ev) => {
        // Local fallback leaderboard update when running BroadcastChannel
        if (typeof ev.payload.score === 'number') {
          const scoreVal = Math.max(0, Math.min(999999, Math.round(ev.payload.score)));
          setDefiScores((prev) => {
            const list = [...(prev[ev.slug] ?? [])];
            const idx = list.findIndex((s) => s.playerId === ev.senderId);
            const entry: DefiScoreEntry = {
              playerId: ev.senderId,
              name: ev.senderName,
              color: '#5C9EFF',
              score: idx >= 0 ? Math.max(list[idx].score, scoreVal) : scoreVal,
              updatedAt: Date.now(),
            };
            if (idx >= 0) list[idx] = entry;
            else list.push(entry);
            list.sort((a, b) => b.score - a.score);
            return { ...prev, [ev.slug]: list };
          });
        }
        for (const fn of defiListenersRef.current) fn(ev);
      },
    });
    clientRef.current = client;

    // Auto-join ?room=CODE if present in URL or saved in session
    let autoRoom: string | null = null;
    try {
      if (qRoom) {
        autoRoom = qRoom.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16);
        sessionStorage.setItem(ROOM_KEY, autoRoom);
      } else {
        autoRoom = sessionStorage.getItem(ROOM_KEY);
      }
    } catch {
      // Ignore
    }

    if (autoRoom) {
      setRoomCode(autoRoom);
      client.connect(autoRoom, hydratedPlayer);
    }

    return () => {
      if (pingTimeoutRef.current !== null) clearTimeout(pingTimeoutRef.current);
      client.disconnect();
      clientRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep locale, viewMode & zone synced automatically using latest ref (never overwriting x/z!)
  useEffect(() => {
    const next: SquadPlayerState = {
      ...localPlayerRef.current,
      locale,
      viewMode,
      zone: activeHallId,
      updatedAt: Date.now(),
    };
    localPlayerRef.current = next;
    setLocalPlayer(next);
    clientRef.current?.sendMove(next);
  }, [locale, viewMode, activeHallId]);

  const setLocalIdentity = useCallback(
    (name: string, color: string, archetype?: CharacterArchetype) => {
      const cleanName = name.trim().slice(0, 24) || 'Explorer';
      const nextArch = archetype ?? localPlayerRef.current.archetype ?? 'chrono';
      try {
        localStorage.setItem(
          PROFILE_KEY,
          JSON.stringify({ name: cleanName, color, archetype: nextArch }),
        );
      } catch {
        // Ignore
      }
      const next: SquadPlayerState = {
        ...localPlayerRef.current,
        name: cleanName,
        color,
        archetype: nextArch,
        updatedAt: Date.now(),
      };
      localPlayerRef.current = next;
      setLocalPlayer(next);
      clientRef.current?.sendMove(next);
    },
    [],
  );

  const connectRoom = useCallback((rawCode: string) => {
    const clean = rawCode.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16) || 'PUBLIC';
    setPeersMap({});
    setActivePing(null);
    setRoomCode(clean);
    try {
      sessionStorage.setItem(ROOM_KEY, clean);
    } catch {
      // Ignore
    }
    clientRef.current?.connect(clean, localPlayerRef.current);
  }, []);

  const disconnectRoom = useCallback(() => {
    setRoomCode(null);
    setPeersMap({});
    setActivePing(null);
    try {
      sessionStorage.removeItem(ROOM_KEY);
    } catch {
      // Ignore
    }
    clientRef.current?.disconnect();
  }, []);

  const updateLocalPose = useCallback(
    (partial: {
      x?: number;
      y?: number;
      z?: number;
      yaw?: number;
      sprint?: boolean;
      airborne?: boolean;
      seated?: boolean;
      zone?: string;
      activeDefi?: string | null;
      viewMode?: '3d' | '2d';
    }) => {
      const next: SquadPlayerState = {
        ...localPlayerRef.current,
        ...partial,
        updatedAt: Date.now(),
      };
      localPlayerRef.current = next;
      clientRef.current?.sendMove(next);
    },
    [],
  );

  const sendTacticalPing = useCallback(
    (
      kind: TacticalPingKind,
      opts?: { hallId?: string; portalSlug?: string; x?: number; z?: number },
    ) => {
      const p = localPlayerRef.current;
      const ping: TacticalPing = {
        id: `ping_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderId: p.id,
        senderName: p.name,
        senderColor: p.color,
        kind,
        hallId: opts?.hallId ?? p.zone,
        portalSlug: opts?.portalSlug,
        x: opts?.x ?? p.x,
        z: opts?.z ?? p.z,
        timestamp: Date.now(),
      };
      clientRef.current?.sendPing(ping);
    },
    [],
  );

  const sendEmote = useCallback((emote: string) => {
    clientRef.current?.sendEmote(emote);
  }, []);

  const broadcastMemoryRestored = useCallback((exhibitId: string) => {
    clientRef.current?.sendMemoryRestored(exhibitId);
  }, []);

  const broadcastEphemeralCreated = useCallback((exhibit: ExhibitItem) => {
    clientRef.current?.sendEphemeralCreated(exhibit);
  }, []);

  const peers = useMemo(() => Object.values(peersMap), [peersMap]);

  const getDefiBridge = useCallback(
    (slug: string): SquadDefiBridge => ({
      connected: connectionMode === 'cloudflare-ws' || connectionMode === 'local-broadcast',
      connectionMode,
      roomCode,
      localPlayer: localPlayerRef.current,
      peers,
      scores: defiScores[slug] ?? [],
      sendEvent: (eventType, payload = {}) => {
        clientRef.current?.sendDefiEvent(slug, eventType, payload);
      },
      submitScore: (score: number) => {
        const lp = localPlayerRef.current;
        const cleanScore = Math.max(0, Math.round(score));
        setDefiScores((prev) => {
          const list = [...(prev[slug] ?? [])];
          const idx = list.findIndex((s) => s.playerId === lp.id);
          const entry: DefiScoreEntry = {
            playerId: lp.id,
            name: lp.name,
            color: lp.color,
            score: idx >= 0 ? Math.max(list[idx].score, cleanScore) : cleanScore,
            updatedAt: Date.now(),
          };
          if (idx >= 0) list[idx] = entry;
          else list.push(entry);
          list.sort((a, b) => b.score - a.score);
          return { ...prev, [slug]: list };
        });
        clientRef.current?.sendDefiEvent(slug, 'score_submit', { score: cleanScore });
      },
      subscribe: (listener) => {
        defiListenersRef.current.add(listener);
        return () => {
          defiListenersRef.current.delete(listener);
        };
      },
    }),
    [connectionMode, roomCode, peers, defiScores],
  );

  const value: SquadContextValue = {
    connectionMode,
    roomCode,
    localPlayer,
    peers,
    activePing,
    lastRemoteEmote,
    defiScores,
    setLocalIdentity,
    connectRoom,
    disconnectRoom,
    updateLocalPose,
    sendTacticalPing,
    clearActivePing: () => setActivePing(null),
    sendEmote,
    broadcastMemoryRestored,
    broadcastEphemeralCreated,
    getDefiBridge,
  };

  return <SquadContext.Provider value={value}>{children}</SquadContext.Provider>;
}

export function useSquad() {
  const ctx = useContext(SquadContext);
  if (!ctx) {
    throw new Error('useSquad must be used within SquadProvider');
  }
  return ctx;
}
