import {
  DurableObject,
  type CfWebSocket,
  type DurableObjectNamespace,
  type DurableObjectState,
  type Fetcher,
} from 'cloudflare:workers';

export interface Env {
  SQUAD_ROOM: DurableObjectNamespace<ChronosSquadRoom>;
  ASSETS: Fetcher;
}

interface StoredPlayerAttachment {
  id: string;
  name: string;
  color: string;
  archetype: 'chrono' | 'nova' | 'titan' | 'echo';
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
  locale: 'fr' | 'en' | 'ar';
  updatedAt: number;
}

interface StoredDefiScore {
  playerId: string;
  name: string;
  color: string;
  score: number;
  updatedAt: number;
}

interface StoredRoomData {
  restoredIds: string[];
  ephemeralExhibits: unknown[];
  defiScores: Record<string, StoredDefiScore[]>;
}

const MAX_ROOM_SIZE = 8;
const MAX_PAYLOAD_BYTES = 8192;
const MAX_EPHEMERAL = 12;

function sanitizeRoomCode(raw: string | null): string {
  const cleaned = (raw ?? 'PUBLIC').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16);
  return cleaned.length >= 2 ? cleaned : 'PUBLIC';
}

function clampNum(v: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.max(min, Math.min(max, n));
}

function safeStr(v: unknown, maxLen: number, fallback = ''): string {
  if (typeof v !== 'string') return fallback;
  return v.trim().slice(0, maxLen) || fallback;
}

function safeArchetype(v: unknown): 'chrono' | 'nova' | 'titan' | 'echo' {
  return v === 'nova' || v === 'titan' || v === 'echo' ? v : 'chrono';
}

/**
 * Cloudflare Durable Object with WebSocket Hibernation API (`acceptWebSocket`).
 * Handles up to 8 concurrent explorers per room, persisting shared 2046 memories,
 * ephemeral exhibits, and 5-Défis squad scores in SQLite-backed DO storage.
 */
export class ChronosSquadRoom extends DurableObject<Env> {
  private roomData: StoredRoomData | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  private async getRoomData(): Promise<StoredRoomData> {
    if (this.roomData) return this.roomData;
    const saved = await this.ctx.storage.get<StoredRoomData>('room_state_v1');
    this.roomData = saved ?? {
      restoredIds: [],
      ephemeralExhibits: [],
      defiScores: {},
    };
    return this.roomData;
  }

  private async saveRoomData(data: StoredRoomData): Promise<void> {
    this.roomData = data;
    await this.ctx.storage.put('room_state_v1', data);
  }

  private listPlayers(): StoredPlayerAttachment[] {
    const list: StoredPlayerAttachment[] = [];
    for (const sock of this.ctx.getWebSockets()) {
      const att = sock.deserializeAttachment() as StoredPlayerAttachment | null;
      if (att?.id) list.push(att);
    }
    return list;
  }

  private broadcast(payload: unknown, exclude?: WebSocket) {
    const encoded = JSON.stringify(payload);
    for (const sock of this.ctx.getWebSockets()) {
      if (exclude && sock === exclude) continue;
      try {
        sock.send(encoded);
      } catch {
        // Closed socket will be cleaned up by runtime
      }
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/internal/status') {
      return Response.json({
        activeCount: this.ctx.getWebSockets().length,
        maxCount: MAX_ROOM_SIZE,
      });
    }

    if (url.pathname === '/internal/arcade') {
      return this.handleArcadeInternal(request, url);
    }

    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426 });
    }

    if (this.ctx.getWebSockets().length >= MAX_ROOM_SIZE) {
      return Response.json({ error: 'Room full', maxCount: MAX_ROOM_SIZE }, { status: 429 });
    }

    const pair = new WebSocketPair();
    const [client, server] = pair;

    this.ctx.acceptWebSocket(server);
    (server as CfWebSocket).serializeAttachment({
      id: '',
      name: 'Explorer',
      color: '#5C9EFF',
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
      locale: 'fr',
      updatedAt: Date.now(),
    } satisfies StoredPlayerAttachment);

    return new Response(null, {
      status: 101,
      webSocket: client,
    } as ResponseInit & { webSocket: WebSocket });
  }

  private async handleArcadeInternal(request: Request, url: URL): Promise<Response> {
    const saved = (await this.ctx.storage.get<Record<string, unknown>[]>('arcade_slots_v1')) ?? [];
    const bySlot = new Map<number, Record<string, unknown>>();
    for (const entry of saved) {
      const s = Number(entry?.slot);
      if (s >= 1 && s <= 5) bySlot.set(s, entry);
    }

    if (request.method === 'GET') {
      return Response.json({ ok: true, slots: Array.from(bySlot.values()) });
    }

    if (request.method === 'DELETE') {
      const slotParam = Number(url.searchParams.get('slot'));
      if (slotParam >= 1 && slotParam <= 5) {
        bySlot.delete(slotParam);
        const nextList = Array.from(bySlot.values());
        await this.ctx.storage.put('arcade_slots_v1', nextList);
        return Response.json({ ok: true, slots: nextList });
      }
      return Response.json({ ok: false, error: 'Invalid slot' }, { status: 400 });
    }

    if (request.method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return Response.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
      }
      const slotNum = Number(body.slot);
      if (!Number.isInteger(slotNum) || slotNum < 1 || slotNum > 5) {
        return Response.json({ ok: false, error: 'Slot must be 1..5' }, { status: 400 });
      }
      const rawUrl = safeStr(body.vercelUrl, 300);
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
        if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
          throw new Error('protocol');
        }
      } catch {
        return Response.json({ ok: false, error: 'Invalid Vercel URL' }, { status: 400 });
      }

      const cleanOriginUrl = parsedUrl.origin + (parsedUrl.pathname === '/' ? '' : parsedUrl.pathname.replace(/\/+$/, ''));
      let remoteMeta: Record<string, unknown> | null = null;
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3500);
        const metaRes = await fetch(new URL('/chronos-arcade.json', parsedUrl.origin).toString(), {
          signal: ctrl.signal,
        });
        clearTimeout(timer);
        if (metaRes.ok) {
          remoteMeta = (await metaRes.json()) as Record<string, unknown>;
        }
      } catch {
        // Optional manifest
      }

      const host = parsedUrl.hostname;
      const bodyTitle = (body.title ?? {}) as Record<string, unknown>;
      const metaTitle = (remoteMeta?.title ?? {}) as Record<string, unknown>;
      const bodySub = (body.subtitle ?? {}) as Record<string, unknown>;
      const metaSub = (remoteMeta?.subtitle ?? {}) as Record<string, unknown>;

      const pickStr = (a: unknown, b: unknown, fallback: string, max = 64) =>
        safeStr(a, max, '') || safeStr(b, max, '') || fallback;

      const entry: Record<string, unknown> = {
        slot: slotNum,
        slug: `arcade-${slotNum}`,
        status: 'online',
        vercelUrl: cleanOriginUrl,
        title: {
          fr: pickStr(bodyTitle.fr, metaTitle.fr, host),
          en: pickStr(bodyTitle.en, metaTitle.en, host),
          ar: pickStr(bodyTitle.ar, metaTitle.ar, host),
        },
        subtitle: {
          fr: pickStr(bodySub.fr, metaSub.fr, `Jeu en ligne • ${host}`),
          en: pickStr(bodySub.en, metaSub.en, `Live game • ${host}`),
          ar: pickStr(bodySub.ar, metaSub.ar, `لعبة مباشرة • ${host}`),
        },
        sponsor: pickStr(body.sponsor, remoteMeta?.sponsor, host, 48),
        accentColor: pickStr(body.accentColor, remoteMeta?.accentColor, '', 16),
        controlsHint: pickStr(body.controlsHint, remoteMeta?.controlsHint, 'WASD / Arrows + Space', 48),
        entryPath: pickStr(body.entryPath, remoteMeta?.entryPath, '/', 120),
        updatedAt: Date.now(),
      };

      bySlot.set(slotNum, entry);
      const nextList = Array.from(bySlot.values());
      await this.ctx.storage.put('arcade_slots_v1', nextList);
      return Response.json({ ok: true, slots: nextList });
    }

    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405 });
  }

  async webSocketMessage(ws: CfWebSocket, message: ArrayBuffer | string): Promise<void> {
    const raw = typeof message === 'string' ? message : new TextDecoder().decode(message);
    if (raw.length > MAX_PAYLOAD_BYTES) return;

    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = typeof msg.type === 'string' ? msg.type : '';
    const current = (ws.deserializeAttachment() as StoredPlayerAttachment | null) ?? {
      id: '',
      name: 'Explorer',
      color: '#5C9EFF',
      archetype: 'chrono' as const,
      x: 0,
      y: 0,
      z: 7.2,
      yaw: Math.PI,
      sprint: false,
      airborne: false,
      seated: false,
      zone: 'rotunda',
      activeDefi: null,
      viewMode: '3d' as const,
      locale: 'fr' as const,
      updatedAt: Date.now(),
    };

    if (type === 'join') {
      const playerObj = (msg.player ?? {}) as Record<string, unknown>;
      const nextPlayer: StoredPlayerAttachment = {
        id: safeStr(playerObj.id, 36, `exp_${Date.now()}`),
        name: safeStr(playerObj.name, 24, 'Explorer'),
        color: safeStr(playerObj.color, 16, '#5C9EFF'),
        archetype: safeArchetype(playerObj.archetype),
        x: clampNum(playerObj.x, -60, 60, 0),
        y: clampNum(playerObj.y, 0, 5, 0),
        z: clampNum(playerObj.z, -60, 60, 7.2),
        yaw: clampNum(playerObj.yaw, -10, 10, Math.PI),
        sprint: Boolean(playerObj.sprint),
        airborne: Boolean(playerObj.airborne),
        seated: Boolean(playerObj.seated),
        zone: safeStr(playerObj.zone, 24, 'rotunda'),
        activeDefi: typeof playerObj.activeDefi === 'string' ? safeStr(playerObj.activeDefi, 32) : null,
        viewMode: playerObj.viewMode === '2d' ? '2d' : '3d',
        locale: playerObj.locale === 'ar' || playerObj.locale === 'en' ? playerObj.locale : 'fr',
        updatedAt: Date.now(),
      };
      ws.serializeAttachment(nextPlayer);

      const roomData = await this.getRoomData();
      ws.send(
        JSON.stringify({
          type: 'room_snapshot',
          players: this.listPlayers().filter((p) => p.id !== nextPlayer.id),
          restoredIds: roomData.restoredIds,
          ephemeralExhibits: roomData.ephemeralExhibits,
          defiScores: roomData.defiScores,
        }),
      );
      this.broadcast({ type: 'player_joined', player: nextPlayer }, ws);
      return;
    }

    if (!current.id) return;

    if (type === 'move') {
      const pose = (msg.pose ?? msg) as Record<string, unknown>;
      const updated: StoredPlayerAttachment = {
        ...current,
        name: pose.name ? safeStr(pose.name, 24, current.name) : current.name,
        color: pose.color ? safeStr(pose.color, 16, current.color) : current.color,
        archetype: pose.archetype ? safeArchetype(pose.archetype) : current.archetype ?? 'chrono',
        x: clampNum(pose.x, -60, 60, current.x),
        y: clampNum(pose.y, 0, 5, current.y),
        z: clampNum(pose.z, -60, 60, current.z),
        yaw: clampNum(pose.yaw, -10, 10, current.yaw),
        sprint: Boolean(pose.sprint),
        airborne: Boolean(pose.airborne),
        seated: Boolean(pose.seated),
        zone: safeStr(pose.zone, 24, current.zone),
        activeDefi: typeof pose.activeDefi === 'string' ? safeStr(pose.activeDefi, 32) : null,
        viewMode: pose.viewMode === '2d' ? '2d' : '3d',
        updatedAt: Date.now(),
      };
      ws.serializeAttachment(updated);
      this.broadcast({ type: 'player_moved', player: updated }, ws);
      return;
    }

    if (type === 'ping') {
      const ping = (msg.ping ?? {}) as Record<string, unknown>;
      this.broadcast({
        type: 'tactical_ping',
        ping: {
          id: safeStr(ping.id, 40, `ping_${Date.now()}`),
          senderId: current.id,
          senderName: current.name,
          senderColor: current.color,
          kind: safeStr(ping.kind, 32, 'come_here'),
          hallId: typeof ping.hallId === 'string' ? safeStr(ping.hallId, 24) : undefined,
          portalSlug: typeof ping.portalSlug === 'string' ? safeStr(ping.portalSlug, 32) : undefined,
          x: clampNum(ping.x, -60, 60, current.x),
          z: clampNum(ping.z, -60, 60, current.z),
          timestamp: Date.now(),
        },
      });
      return;
    }

    if (type === 'emote') {
      this.broadcast(
        {
          type: 'player_emote',
          playerId: current.id,
          emote: safeStr(msg.emote, 24, 'wave'),
        },
        ws,
      );
      return;
    }

    if (type === 'restore') {
      const exhibitId = safeStr(msg.exhibitId, 64);
      if (!exhibitId) return;
      const roomData = await this.getRoomData();
      if (!roomData.restoredIds.includes(exhibitId)) {
        roomData.restoredIds.push(exhibitId);
        await this.saveRoomData(roomData);
      }
      this.broadcast({ type: 'memory_restored', exhibitId, byPlayerName: current.name }, ws);
      return;
    }

    if (type === 'ephemeral' && msg.exhibit && typeof msg.exhibit === 'object') {
      const raw = msg.exhibit as Record<string, unknown>;
      const id = safeStr(raw.id, 64);
      if (!id) return;
      const pos = Array.isArray(raw.position) ? raw.position : [0, 0, 0];
      const safeLocalized = (field: unknown) => {
        const obj = (field && typeof field === 'object' ? field : {}) as Record<string, unknown>;
        const fr = safeStr(obj.fr, 340, safeStr(obj.en, 340, 'Invention 2046'));
        return {
          fr,
          en: safeStr(obj.en, 340, fr),
          ar: safeStr(obj.ar, 340, fr),
        };
      };
      const cleanExhibit = {
        id,
        year: Math.round(clampNum(raw.year, 2027, 2046, 2035)),
        era: 'ephemeral' as const,
        hallId:
          raw.hallId === 'climate' || raw.hallId === 'health' || raw.hallId === 'insolite'
            ? raw.hallId
            : ('tech' as const),
        sculptureType: 'hologram' as const,
        position: [
          clampNum(pos[0], -60, 60, -11.3),
          0,
          clampNum(pos[2], -60, 60, 5.5),
        ] as [number, number, number],
        accentColor: safeStr(raw.accentColor, 16, '#53DBC9'),
        author: safeStr(raw.author, 48, current.name),
        title: safeLocalized(raw.title),
        tagline: safeLocalized(raw.tagline),
        story: safeLocalized(raw.story),
        impact: safeLocalized(raw.impact),
      };
      const roomData = await this.getRoomData();
      roomData.ephemeralExhibits = [cleanExhibit, ...roomData.ephemeralExhibits].slice(0, MAX_EPHEMERAL);
      await this.saveRoomData(roomData);
      this.broadcast({ type: 'ephemeral_added', exhibit: cleanExhibit, byPlayerName: current.name }, ws);
      return;
    }

    if (type === 'defi_event') {
      const slug = safeStr(msg.slug, 32);
      if (!slug) return;
      const payload = (msg.payload ?? {}) as Record<string, unknown>;
      if (typeof payload.score === 'number' && Number.isFinite(payload.score)) {
        const roomData = await this.getRoomData();
        const existing = roomData.defiScores[slug] ?? [];
        const clampedScore = Math.max(0, Math.min(999999, Math.round(payload.score)));
        const idx = existing.findIndex((s) => s.playerId === current.id);
        const entry: StoredDefiScore = {
          playerId: current.id,
          name: current.name,
          color: current.color,
          score: idx >= 0 ? Math.max(existing[idx].score, clampedScore) : clampedScore,
          updatedAt: Date.now(),
        };
        if (idx >= 0) existing[idx] = entry;
        else existing.push(entry);
        existing.sort((a, b) => b.score - a.score);
        roomData.defiScores[slug] = existing.slice(0, MAX_ROOM_SIZE);
        await this.saveRoomData(roomData);
        this.broadcast({ type: 'defi_scores', slug, scores: roomData.defiScores[slug] });
      }
      this.broadcast(
        {
          type: 'defi_event',
          slug,
          senderId: current.id,
          senderName: current.name,
          eventType: safeStr(msg.eventType, 32, 'sync'),
          payload,
        },
        ws,
      );
    }
  }

  async webSocketClose(ws: CfWebSocket): Promise<void> {
    const current = ws.deserializeAttachment() as StoredPlayerAttachment | null;
    if (current?.id) {
      this.broadcast({ type: 'player_left', playerId: current.id }, ws);
    }
  }

  async webSocketError(ws: CfWebSocket): Promise<void> {
    const current = ws.deserializeAttachment() as StoredPlayerAttachment | null;
    if (current?.id) {
      this.broadcast({ type: 'player_left', playerId: current.id }, ws);
    }
  }
}

async function resolvePublicRoom(env: Env, requestedCode: string): Promise<string> {
  if (requestedCode !== 'PUBLIC') return requestedCode;
  for (let shard = 1; shard <= 9; shard++) {
    const candidate = shard === 1 ? 'PUBLIC' : `PUBLIC-${shard}`;
    const stub = env.SQUAD_ROOM.get(env.SQUAD_ROOM.idFromName(candidate));
    const res = await stub.fetch('https://internal/internal/status');
    const info = (await res.json()) as { activeCount: number; maxCount: number };
    if (info.activeCount < info.maxCount) return candidate;
  }
  return 'PUBLIC';
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/ws') {
      const requested = sanitizeRoomCode(url.searchParams.get('room'));
      const roomCode = await resolvePublicRoom(env, requested);
      const stub = env.SQUAD_ROOM.get(env.SQUAD_ROOM.idFromName(roomCode));
      return stub.fetch(request);
    }

    if (url.pathname === '/api/rooms') {
      const requested = sanitizeRoomCode(url.searchParams.get('room'));
      const stub = env.SQUAD_ROOM.get(env.SQUAD_ROOM.idFromName(requested));
      const res = await stub.fetch('https://internal/internal/status');
      const info = (await res.json()) as { activeCount: number; maxCount: number };
      return Response.json({ ok: true, room: requested, ...info });
    }

    if (url.pathname === '/api/arcade') {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          },
        });
      }
      const stub = env.SQUAD_ROOM.get(env.SQUAD_ROOM.idFromName('__ARCADE_REGISTRY__'));
      const internalReq = new Request(new URL(`/internal/arcade${url.search}`, 'https://internal'), request);
      const resp = await stub.fetch(internalReq);
      const headers = new Headers(resp.headers);
      headers.set('Access-Control-Allow-Origin', '*');
      return new Response(resp.body, { status: resp.status, headers });
    }

    return env.ASSETS.fetch(request);
  },
};

export default worker;
