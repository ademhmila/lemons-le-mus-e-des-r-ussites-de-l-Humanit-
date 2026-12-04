import crypto from 'node:crypto';
import http from 'node:http';

const PORT = Number(process.env.CHRONOS_WS_PORT || 3001);
const MAX_ROOM_SIZE = 8;
const MAX_PAYLOAD_BYTES = 8192;
const MAX_EPHEMERAL = 12;

const rooms = new Map();
const devArcadeSlots = new Map();

function sanitizeRoomCode(raw) {
  const cleaned = String(raw || 'PUBLIC')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);
  return cleaned.length >= 2 ? cleaned : 'PUBLIC';
}

function getRoom(code) {
  let r = rooms.get(code);
  if (!r) {
    r = {
      code,
      clients: new Map(), // socket -> playerAttachment
      restoredIds: [],
      ephemeralExhibits: [],
      defiScores: {},
    };
    rooms.set(code, r);
  }
  return r;
}

function encodeWsFrame(opcode, payloadBuffer) {
  const len = payloadBuffer.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payloadBuffer]);
}

function sendJson(socket, obj) {
  if (socket.destroyed || !socket.writable) return;
  try {
    const buf = Buffer.from(JSON.stringify(obj), 'utf8');
    socket.write(encodeWsFrame(0x1, buf));
  } catch {
    // Ignore closed pipe
  }
}

function broadcast(room, obj, excludeSocket = null) {
  for (const sock of room.clients.keys()) {
    if (excludeSocket && sock === excludeSocket) continue;
    sendJson(sock, obj);
  }
}

function handleMessage(room, socket, rawText) {
  if (rawText.length > MAX_PAYLOAD_BYTES) return;
  let msg;
  try {
    msg = JSON.parse(rawText);
  } catch {
    return;
  }
  if (!msg || typeof msg !== 'object') return;

  const type = msg.type;
  const current = room.clients.get(socket);

  if (type === 'join') {
    const p = msg.player && typeof msg.player === 'object' ? msg.player : {};
    const player = {
      id: String(p.id || `exp_${Date.now()}`).slice(0, 36),
      name: String(p.name || 'Explorer').trim().slice(0, 24) || 'Explorer',
      color: String(p.color || '#5C9EFF').slice(0, 16),
      archetype: p.archetype === 'nova' || p.archetype === 'titan' || p.archetype === 'echo' ? p.archetype : 'chrono',
      x: Number.isFinite(p.x) ? p.x : 0,
      y: Number.isFinite(p.y) ? p.y : 0,
      z: Number.isFinite(p.z) ? p.z : 7.2,
      yaw: Number.isFinite(p.yaw) ? p.yaw : Math.PI,
      sprint: Boolean(p.sprint),
      airborne: Boolean(p.airborne),
      seated: Boolean(p.seated),
      zone: String(p.zone || 'rotunda').slice(0, 24),
      activeDefi: typeof p.activeDefi === 'string' ? p.activeDefi.slice(0, 32) : null,
      viewMode: p.viewMode === '2d' ? '2d' : '3d',
      locale: p.locale === 'ar' || p.locale === 'en' ? p.locale : 'fr',
      updatedAt: Date.now(),
    };
    room.clients.set(socket, player);

    const others = [];
    for (const [sock, pl] of room.clients.entries()) {
      if (sock !== socket && pl?.id) others.push(pl);
    }

    sendJson(socket, {
      type: 'room_snapshot',
      players: others,
      restoredIds: room.restoredIds,
      ephemeralExhibits: room.ephemeralExhibits,
      defiScores: room.defiScores,
    });
    broadcast(room, { type: 'player_joined', player }, socket);
    return;
  }

  if (!current?.id) return;

  if (type === 'move') {
    const pose = msg.pose && typeof msg.pose === 'object' ? msg.pose : msg;
    const updated = {
      ...current,
      name: pose.name ? String(pose.name).trim().slice(0, 24) || current.name : current.name,
      color: pose.color ? String(pose.color).slice(0, 16) : current.color,
      archetype:
        pose.archetype === 'nova' || pose.archetype === 'titan' || pose.archetype === 'echo' || pose.archetype === 'chrono'
          ? pose.archetype
          : current.archetype || 'chrono',
      x: Number.isFinite(pose.x) ? pose.x : current.x,
      y: Number.isFinite(pose.y) ? pose.y : current.y,
      z: Number.isFinite(pose.z) ? pose.z : current.z,
      yaw: Number.isFinite(pose.yaw) ? pose.yaw : current.yaw,
      sprint: Boolean(pose.sprint),
      airborne: Boolean(pose.airborne),
      seated: Boolean(pose.seated),
      zone: pose.zone ? String(pose.zone).slice(0, 24) : current.zone,
      activeDefi: typeof pose.activeDefi === 'string' ? pose.activeDefi.slice(0, 32) : null,
      viewMode: pose.viewMode === '2d' ? '2d' : '3d',
      updatedAt: Date.now(),
    };
    room.clients.set(socket, updated);
    broadcast(room, { type: 'player_moved', player: updated }, socket);
    return;
  }

  if (type === 'ping') {
    const p = msg.ping && typeof msg.ping === 'object' ? msg.ping : {};
    broadcast(room, {
      type: 'tactical_ping',
      ping: {
        id: String(p.id || `ping_${Date.now()}`).slice(0, 40),
        senderId: current.id,
        senderName: current.name,
        senderColor: current.color,
        kind: String(p.kind || 'come_here').slice(0, 32),
        hallId: typeof p.hallId === 'string' ? p.hallId.slice(0, 24) : undefined,
        portalSlug: typeof p.portalSlug === 'string' ? p.portalSlug.slice(0, 32) : undefined,
        x: Number.isFinite(p.x) ? p.x : current.x,
        z: Number.isFinite(p.z) ? p.z : current.z,
        timestamp: Date.now(),
      },
    });
    return;
  }

  if (type === 'emote') {
    broadcast(
      room,
      { type: 'player_emote', playerId: current.id, emote: String(msg.emote || 'wave').slice(0, 24) },
      socket,
    );
    return;
  }

  if (type === 'restore' && typeof msg.exhibitId === 'string') {
    const id = msg.exhibitId.slice(0, 64);
    if (id && !room.restoredIds.includes(id)) room.restoredIds.push(id);
    broadcast(room, { type: 'memory_restored', exhibitId: id, byPlayerName: current.name }, socket);
    return;
  }

  if (type === 'ephemeral' && msg.exhibit && typeof msg.exhibit === 'object') {
    const raw = msg.exhibit;
    const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 64) : '';
    if (!id) return;
    const pos = Array.isArray(raw.position) ? raw.position : [-11.3, 0, 5.5];
    const safeLoc = (f) => {
      const o = f && typeof f === 'object' ? f : {};
      const fr = typeof o.fr === 'string' ? o.fr.trim().slice(0, 340) : 'Invention 2046';
      return {
        fr: fr || 'Invention 2046',
        en: typeof o.en === 'string' && o.en.trim() ? o.en.trim().slice(0, 340) : fr,
        ar: typeof o.ar === 'string' && o.ar.trim() ? o.ar.trim().slice(0, 340) : fr,
      };
    };
    const cleanExhibit = {
      id,
      year: Math.max(2027, Math.min(2046, Math.round(Number.isFinite(raw.year) ? raw.year : 2035))),
      era: 'ephemeral',
      hallId: raw.hallId === 'climate' || raw.hallId === 'health' || raw.hallId === 'insolite' ? raw.hallId : 'tech',
      sculptureType: 'hologram',
      position: [
        Number.isFinite(pos[0]) ? Math.max(-60, Math.min(60, pos[0])) : -11.3,
        0,
        Number.isFinite(pos[2]) ? Math.max(-60, Math.min(60, pos[2])) : 5.5,
      ],
      accentColor: typeof raw.accentColor === 'string' ? raw.accentColor.slice(0, 16) : '#53DBC9',
      author: typeof raw.author === 'string' && raw.author.trim() ? raw.author.trim().slice(0, 48) : current.name,
      title: safeLoc(raw.title),
      tagline: safeLoc(raw.tagline),
      story: safeLoc(raw.story),
      impact: safeLoc(raw.impact),
    };
    room.ephemeralExhibits = [cleanExhibit, ...room.ephemeralExhibits].slice(0, MAX_EPHEMERAL);
    broadcast(room, { type: 'ephemeral_added', exhibit: cleanExhibit, byPlayerName: current.name }, socket);
    return;
  }

  if (type === 'defi_event' && typeof msg.slug === 'string') {
    const slug = msg.slug.slice(0, 32);
    const payload = msg.payload && typeof msg.payload === 'object' ? msg.payload : {};
    if (typeof payload.score === 'number' && Number.isFinite(payload.score)) {
      const existing = room.defiScores[slug] || [];
      const clamped = Math.max(0, Math.min(999999, Math.round(payload.score)));
      const idx = existing.findIndex((s) => s.playerId === current.id);
      const entry = {
        playerId: current.id,
        name: current.name,
        color: current.color,
        score: idx >= 0 ? Math.max(existing[idx].score, clamped) : clamped,
        updatedAt: Date.now(),
      };
      if (idx >= 0) existing[idx] = entry;
      else existing.push(entry);
      existing.sort((a, b) => b.score - a.score);
      room.defiScores[slug] = existing.slice(0, MAX_ROOM_SIZE);
      broadcast(room, { type: 'defi_scores', slug, scores: room.defiScores[slug] });
    }
    broadcast(
      room,
      {
        type: 'defi_event',
        slug,
        senderId: current.id,
        senderName: current.name,
        eventType: String(msg.eventType || 'sync').slice(0, 32),
        payload,
      },
      socket,
    );
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (url.pathname === '/api/arcade') {
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, slots: Array.from(devArcadeSlots.values()) }));
      return;
    }

    if (req.method === 'DELETE') {
      const slotParam = Number(url.searchParams.get('slot'));
      if (slotParam >= 1 && slotParam <= 5) {
        devArcadeSlots.delete(slotParam);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, slots: Array.from(devArcadeSlots.values()) }));
        return;
      }
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Invalid slot' }));
      return;
    }

    if (req.method === 'POST') {
      let rawBody = '';
      for await (const chunk of req) {
        rawBody += chunk;
        if (rawBody.length > 16384) break;
      }
      let body = {};
      try {
        body = JSON.parse(rawBody || '{}');
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'Invalid JSON' }));
        return;
      }
      const slotNum = Number(body.slot);
      const rawUrl = String(body.vercelUrl || '').trim();
      let parsedUrl;
      try {
        parsedUrl = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'Invalid URL' }));
        return;
      }
      const cleanUrl = parsedUrl.origin + (parsedUrl.pathname === '/' ? '' : parsedUrl.pathname.replace(/\/+$/, ''));
      let remoteMeta = null;
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3000);
        const metaRes = await fetch(new URL('/chronos-arcade.json', parsedUrl.origin).toString(), {
          signal: ctrl.signal,
        });
        clearTimeout(timer);
        if (metaRes.ok) remoteMeta = await metaRes.json();
      } catch {}

      const host = parsedUrl.hostname;
      const pick = (a, b, fb) =>
        (typeof a === 'string' && a.trim() ? a.trim() : '') ||
        (typeof b === 'string' && b.trim() ? b.trim() : '') ||
        fb;

      const entry = {
        slot: slotNum,
        slug: `arcade-${slotNum}`,
        status: 'online',
        vercelUrl: cleanUrl,
        title: {
          fr: pick(body.title?.fr, remoteMeta?.title?.fr, host),
          en: pick(body.title?.en, remoteMeta?.title?.en, host),
          ar: pick(body.title?.ar, remoteMeta?.title?.ar, host),
        },
        subtitle: {
          fr: pick(body.subtitle?.fr, remoteMeta?.subtitle?.fr, `Jeu en ligne • ${host}`),
          en: pick(body.subtitle?.en, remoteMeta?.subtitle?.en, `Live game • ${host}`),
          ar: pick(body.subtitle?.ar, remoteMeta?.subtitle?.ar, `لعبة مباشرة • ${host}`),
        },
        sponsor: pick(body.sponsor, remoteMeta?.sponsor, host),
        accentColor: pick(body.accentColor, remoteMeta?.accentColor, ''),
        controlsHint: pick(body.controlsHint, remoteMeta?.controlsHint, 'WASD / Arrows + Space'),
        entryPath: pick(body.entryPath, remoteMeta?.entryPath, '/'),
        updatedAt: Date.now(),
      };
      devArcadeSlots.set(slotNum, entry);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, slots: Array.from(devArcadeSlots.values()) }));
      return;
    }
  }

  if (url.pathname === '/api/rooms') {
    const code = sanitizeRoomCode(url.searchParams.get('room'));
    const room = getRoom(code);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        room: code,
        activeCount: room.clients.size,
        maxCount: MAX_ROOM_SIZE,
      }),
    );
    return;
  }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: true, service: 'chronos2046-dev-ws-relay' }));
});

server.on('upgrade', (req, socket) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  if (url.pathname !== '/api/ws') {
    socket.destroy();
    return;
  }

  const requested = sanitizeRoomCode(url.searchParams.get('room'));
  let targetCode = requested;
  if (requested === 'PUBLIC') {
    for (let s = 1; s <= 9; s++) {
      const candidate = s === 1 ? 'PUBLIC' : `PUBLIC-${s}`;
      const r = getRoom(candidate);
      if (r.clients.size < MAX_ROOM_SIZE) {
        targetCode = candidate;
        break;
      }
    }
  }
  const room = getRoom(targetCode);
  if (room.clients.size >= MAX_ROOM_SIZE) {
    socket.write('HTTP/1.1 429 Too Many Requests\r\n\r\n');
    socket.destroy();
    return;
  }

  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }

  const accept = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');

  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
  );

  room.clients.set(socket, null);
  let buf = Buffer.alloc(0);

  const cleanup = () => {
    const info = room.clients.get(socket);
    room.clients.delete(socket);
    if (info?.id) {
      broadcast(room, { type: 'player_left', playerId: info.id });
    }
    if (room.clients.size === 0 && room.code !== 'PUBLIC') {
      rooms.delete(room.code);
    }
  };

  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const first = buf[0];
      const second = buf[1];
      const opcode = first & 0x0f;
      const masked = (second & 0x80) !== 0;
      let payloadLen = second & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (buf.length < 4) return;
        payloadLen = buf.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (buf.length < 10) return;
        payloadLen = Number(buf.readBigUInt64BE(2));
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      if (buf.length < offset + maskLen + payloadLen) return;

      const mask = masked ? buf.subarray(offset, offset + 4) : null;
      offset += maskLen;
      const payload = Buffer.from(buf.subarray(offset, offset + payloadLen));
      buf = buf.subarray(offset + payloadLen);

      if (mask) {
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= mask[i % 4];
        }
      }

      if (opcode === 0x8) {
        socket.end(encodeWsFrame(0x8, Buffer.alloc(0)));
        cleanup();
        return;
      }
      if (opcode === 0x9) {
        socket.write(encodeWsFrame(0xA, payload));
        continue;
      }
      if (opcode === 0x1) {
        handleMessage(room, socket, payload.toString('utf8'));
      }
    }
  });

  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.log(`[dev-ws-relay] Port ${PORT} already running.`);
    process.exit(0);
  }
  console.error('[dev-ws-relay] Error:', err);
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[dev-ws-relay] Live Co-Op WebSocket relay listening on ws://0.0.0.0:${PORT}/api/ws`);
});
