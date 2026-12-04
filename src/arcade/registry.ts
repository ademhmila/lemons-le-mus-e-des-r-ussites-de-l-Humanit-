import type { ArcadeRegistrationInput, ArcadeSlotConfig, LocalizedText } from './types';

const STORAGE_KEY = 'chronos2046_arcade_slots_v5';
export const ARCADE_UPDATED_EVENT = 'chronos:arcade_updated';

export const ARCADE_DEFAULT_SLOTS: ArcadeSlotConfig[] = [
  {
    slot: 1,
    slug: 'arcade-1',
    status: 'online',
    title: {
      fr: 'Casse-Site : Dino Breaker',
      en: 'Site-Breaker: Dino Breaker',
      ar: 'كاسّر الموقع: دينو بريكر',
    },
    subtitle: {
      fr: "Pulvérise les briques du web, fissures le sol et brise l'écran !",
      en: 'Smash web bricks, crack the floor, and shatter the screen!',
      ar: 'حطّم طوب الويب، شقّق الأرضية وكسّر الشاشة!',
    },
    sponsor: 'Lemons Studio',
    accentColor: '#facc15',
    icon: 'sports_esports',
    controlsHint: 'Arrows / WASD + Space + Shift (or Touch)',
    vercelUrl: 'https://lemons-casse-site.vercel.app',
    entryPath: '/',
    updatedAt: 1,
  },
  {
    slot: 2,
    slug: 'arcade-2',
    status: 'online',
    title: {
      fr: 'ChronoMuseum 2006–2046 : Cyber Escape',
      en: 'ChronoMuseum 2006–2046: Cyber Escape',
      ar: 'متحف كرونوس 2006–2046: هروب السايبر',
    },
    subtitle: {
      fr: 'Salle 3D cryptographique — 3 verrous temporels Base64, César & SHA-256',
      en: '3D Cryptography Escape Room — 3 temporal vault locks: Base64, Caesar & SHA-256',
      ar: 'غرفة هروب ثلاثية الأبعاد للتشفير — 3 أقفال زمنية: Base64 وقيصر وSHA-256',
    },
    sponsor: 'AMAN Technologies / SupNum',
    accentColor: '#00E5FF',
    icon: 'gamepad',
    controlsHint: 'WASD / D-Pad + E + Labs (1/2/3)',
    vercelUrl: 'https://cryptography-cyber.vercel.app',
    entryPath: '/cyber-escape-challenge',
    updatedAt: 1,
  },
  {
    slot: 3,
    slug: 'arcade-3',
    status: 'online',
    title: {
      fr: 'Le Musée Mystique — Génie Citron 3D',
      en: 'The Mystic Museum — 3D Lemon Genie',
      ar: 'المتحف الغامض — جني الليمون ثلاثي الأبعاد',
    },
    subtitle: {
      fr: "Explorez la rotonde 3D et survivez à l'interrogatoire de Turing du Seigneur Citron.",
      en: "Explore the 3D rotunda and survive Lord Lemon's Turing interrogation.",
      ar: 'استكشف القاعة ثلاثية الأبعاد واجتز استجواب تورينغ مع سيد الليمون.',
    },
    sponsor: "Team Chronos — Nuit de l'Info 2026",
    accentColor: '#FFE866',
    icon: 'bolt',
    controlsHint: 'WASD / Arrows + Space + E (Talk)',
    vercelUrl: 'https://museum-genie.vercel.app',
    entryPath: '/',
    updatedAt: 1,
  },
  {
    slot: 4,
    slug: 'arcade-4',
    status: 'online',
    title: {
      fr: 'Dédale du Musée 2046',
      en: 'Museum Maze 2046',
      ar: 'متاهة متحف 2046',
    },
    subtitle: {
      fr: 'Labyrinthe néon multijoueur : tirez, esquivez, atteignez la sortie',
      en: 'Neon multiplayer maze: shoot, dodge, reach the exit',
      ar: 'متاهة نيون متعددة اللاعبين: أطلق النار، تفادَ، واصل إلى المخرج',
    },
    sponsor: 'Équipe Dédale du Musée 2046',
    accentColor: '#00E5FF',
    icon: 'extension',
    controlsHint: 'WASD/Flèches + Souris pour viser/tirer',
    vercelUrl: 'https://dedale-du-musee-2046.vercel.app',
    entryPath: '/',
    updatedAt: 1,
  },
  {
    slot: 5,
    slug: 'arcade-5',
    status: 'online',
    title: {
      fr: 'Terminal IA & Serveur MCP',
      en: 'AI Terminal & MCP Server',
      ar: 'محطة الذكاء الاصطناعي وخادم MCP',
    },
    subtitle: {
      fr: 'Défi IA qu’à demander — Connectez Claude/ChatGPT au musée & lancez des visites 3D',
      en: 'MCP Challenge — Connect Claude/ChatGPT to the museum & launch 3D tours',
      ar: 'تحدي MCP — اربط Claude أو ChatGPT بالمتحف وأطلق جولات ثلاثية الأبعاد',
    },
    sponsor: 'Cyberg — IA qu’à demander (Lemons)',
    accentColor: '#C084FC',
    icon: 'terminal',
    controlsHint: 'Claude / ChatGPT / Cursor + Mouse',
    vercelUrl: 'https://musee-mcp.onrender.com',
    entryPath: '/',
    updatedAt: 1,
  },
];

export function cloneDefaultSlots(): ArcadeSlotConfig[] {
  return ARCADE_DEFAULT_SLOTS.map((s) => ({
    ...s,
    title: { ...s.title },
    subtitle: { ...s.subtitle },
  }));
}

export function getDefaultSlotBySlug(slug: string): ArcadeSlotConfig | undefined {
  return ARCADE_DEFAULT_SLOTS.find((s) => s.slug === slug);
}

export function sanitizeVercelUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    return u.origin + (u.pathname === '/' ? '' : u.pathname.replace(/\/+$/, ''));
  } catch {
    return null;
  }
}

export function buildIframeUrl(slot: ArcadeSlotConfig, locale: string, theme: 'light' | 'dark'): string | null {
  if (!slot.vercelUrl) return null;
  try {
    const base = new URL(slot.vercelUrl);
    const path = slot.entryPath && slot.entryPath.startsWith('/') ? slot.entryPath : `/${slot.entryPath || ''}`;
    const full = new URL(path === '/' && base.pathname !== '/' ? base.pathname : path, base.origin);
    full.searchParams.set('locale', locale);
    full.searchParams.set('theme', theme);
    full.searchParams.set('chronosSlot', String(slot.slot));
    if (typeof window !== 'undefined') {
      full.searchParams.set('chronosOrigin', window.location.origin);
    }
    return full.toString();
  } catch {
    return null;
  }
}

function normalizeColor(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim())) {
    return raw.trim();
  }
  return fallback;
}

function mergeLocalized(raw: unknown, fallback: LocalizedText): LocalizedText {
  if (!raw || typeof raw !== 'object') return fallback;
  const r = raw as Record<string, unknown>;
  return {
    fr: typeof r.fr === 'string' && r.fr.trim() ? r.fr.trim().slice(0, 64) : fallback.fr,
    en: typeof r.en === 'string' && r.en.trim() ? r.en.trim().slice(0, 64) : fallback.en,
    ar: typeof r.ar === 'string' && r.ar.trim() ? r.ar.trim().slice(0, 64) : fallback.ar,
  };
}

export function mergeSlotsWithDefaults(incoming: unknown): ArcadeSlotConfig[] {
  const base = cloneDefaultSlots();
  if (!Array.isArray(incoming)) return base;

  for (const item of incoming) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const slotNum = Number(rec.slot);
    const idx = base.findIndex((b) => b.slot === slotNum || b.slug === rec.slug);
    if (idx < 0) continue;
    const def = base[idx];
    const cleanUrl = typeof rec.vercelUrl === 'string' ? sanitizeVercelUrl(rec.vercelUrl) : null;
    const resolvedUrl = cleanUrl ?? def.vercelUrl;
    base[idx] = {
      ...def,
      status: resolvedUrl ? 'online' : 'unconfigured',
      vercelUrl: resolvedUrl,
      title: mergeLocalized(rec.title, def.title),
      subtitle: mergeLocalized(rec.subtitle, def.subtitle),
      sponsor: typeof rec.sponsor === 'string' && rec.sponsor.trim() ? rec.sponsor.trim().slice(0, 48) : def.sponsor,
      accentColor: normalizeColor(rec.accentColor, def.accentColor),
      controlsHint:
        typeof rec.controlsHint === 'string' && rec.controlsHint.trim()
          ? rec.controlsHint.trim().slice(0, 48)
          : def.controlsHint,
      entryPath:
        typeof rec.entryPath === 'string' && rec.entryPath.startsWith('/')
          ? rec.entryPath.slice(0, 120)
          : def.entryPath,
      updatedAt: typeof rec.updatedAt === 'number' ? rec.updatedAt : Date.now(),
    };
  }
  return base;
}

function readLocalSlots(): ArcadeSlotConfig[] {
  if (typeof window === 'undefined') return cloneDefaultSlots();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaultSlots();
    return mergeSlotsWithDefaults(JSON.parse(raw));
  } catch {
    return cloneDefaultSlots();
  }
}

function writeLocalSlots(slots: ArcadeSlotConfig[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slots));
    window.dispatchEvent(new CustomEvent(ARCADE_UPDATED_EVENT, { detail: slots }));
  } catch {
    // Ignore storage quota errors
  }
}

function getApiCandidateUrls(): string[] {
  if (typeof window === 'undefined') return [];
  const sameOrigin = `${window.location.origin}/api/arcade`;
  if (window.location.protocol === 'http:' && window.location.port !== '3001') {
    const relayUrl = `http://${window.location.hostname}:3001/api/arcade`;
    // In `next dev` (port 3000), prefer the dev relay first to avoid 404 console noise
    return window.location.port === '3000' ? [relayUrl, sameOrigin] : [sameOrigin, relayUrl];
  }
  return [sameOrigin];
}

async function fetchJsonWithTimeout(url: string, init?: RequestInit, ms = 3500): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchArcadeSlots(): Promise<ArcadeSlotConfig[]> {
  const urls = getApiCandidateUrls();
  for (const endpoint of urls) {
    try {
      const res = await fetchJsonWithTimeout(endpoint, { cache: 'no-store' }, 2000);
      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) continue;
      const data = (await res.json()) as { ok?: boolean; slots?: unknown };
      if (data?.ok && Array.isArray(data.slots)) {
        const current = readLocalSlots();
        const apiSlots = mergeSlotsWithDefaults(data.slots);
        const combined = apiSlots.map((apiSlot, idx) =>
          apiSlot.vercelUrl ? apiSlot : (current[idx] ?? apiSlot),
        );
        writeLocalSlots(combined);
        return combined;
      }
    } catch {
      // Try next candidate
    }
  }
  return readLocalSlots();
}

export async function registerArcadeSlot(input: ArcadeRegistrationInput): Promise<{
  ok: boolean;
  slots: ArcadeSlotConfig[];
  source: 'api' | 'local';
  error?: string;
}> {
  const cleanUrl = sanitizeVercelUrl(input.vercelUrl);
  if (!cleanUrl) {
    return { ok: false, slots: readLocalSlots(), source: 'local', error: 'Invalid URL' };
  }

  // Try remote /api/arcade (Cloudflare DO or local dev relay)
  for (const endpoint of getApiCandidateUrls()) {
    try {
      const res = await fetchJsonWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...input, vercelUrl: cleanUrl }),
        },
        5000,
      );
      if (!res.ok) continue;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) continue;
      const data = (await res.json()) as { ok?: boolean; slots?: unknown };
      if (data?.ok && Array.isArray(data.slots)) {
        const merged = mergeSlotsWithDefaults(data.slots);
        writeLocalSlots(merged);
        return { ok: true, slots: merged, source: 'api' };
      }
    } catch {
      // Fallback to next candidate
    }
  }

  // Offline / pure static fallback: attempt direct browser fetch of /chronos-arcade.json
  const current = readLocalSlots();
  const idx = current.findIndex((s) => s.slot === input.slot);
  if (idx < 0) {
    return { ok: false, slots: current, source: 'local', error: 'Unknown slot' };
  }

  let remoteMeta: Record<string, unknown> | null = null;
  try {
    const manifestUrl = new URL('/chronos-arcade.json', cleanUrl).toString();
    const res = await fetchJsonWithTimeout(manifestUrl, { mode: 'cors' }, 3000);
    if (res.ok) {
      remoteMeta = (await res.json()) as Record<string, unknown>;
    }
  } catch {
    // Manifest optional
  }

  const def = current[idx];
  const hostLabel = new URL(cleanUrl).hostname;
  const fallbackTitle: LocalizedText = {
    fr: input.title?.fr || hostLabel,
    en: input.title?.en || hostLabel,
    ar: input.title?.ar || hostLabel,
  };
  const fallbackSub: LocalizedText = {
    fr: input.subtitle?.fr || `Connecté via ${hostLabel}`,
    en: input.subtitle?.en || `Connected via ${hostLabel}`,
    ar: input.subtitle?.ar || `متصل عبر ${hostLabel}`,
  };

  current[idx] = {
    ...def,
    status: 'online',
    vercelUrl: cleanUrl,
    title: mergeLocalized(remoteMeta?.title, fallbackTitle),
    subtitle: mergeLocalized(remoteMeta?.subtitle, fallbackSub),
    sponsor:
      input.sponsor ||
      (typeof remoteMeta?.sponsor === 'string' ? remoteMeta.sponsor : hostLabel),
    accentColor: normalizeColor(input.accentColor ?? remoteMeta?.accentColor, def.accentColor),
    controlsHint:
      input.controlsHint ||
      (typeof remoteMeta?.controlsHint === 'string' ? remoteMeta.controlsHint : def.controlsHint),
    entryPath:
      input.entryPath ||
      (typeof remoteMeta?.entryPath === 'string' ? remoteMeta.entryPath : def.entryPath),
    updatedAt: Date.now(),
  };
  writeLocalSlots(current);
  return { ok: true, slots: current, source: 'local' };
}

export async function clearArcadeSlot(slot: number): Promise<ArcadeSlotConfig[]> {
  for (const endpoint of getApiCandidateUrls()) {
    try {
      const res = await fetchJsonWithTimeout(
        `${endpoint}?slot=${encodeURIComponent(String(slot))}`,
        { method: 'DELETE' },
        3500,
      );
      if (!res.ok) continue;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) continue;
      const data = (await res.json()) as { ok?: boolean; slots?: unknown };
      if (data?.ok && Array.isArray(data.slots)) {
        const current = readLocalSlots();
        const def = cloneDefaultSlots().find((s) => s.slot === slot);
        const apiSlots = mergeSlotsWithDefaults(data.slots);
        const combined = apiSlots.map((apiSlot, idx) =>
          apiSlot.slot === slot ? (def ?? apiSlot) : apiSlot.vercelUrl ? apiSlot : (current[idx] ?? apiSlot),
        );
        writeLocalSlots(combined);
        return combined;
      }
    } catch {
      // Fallback
    }
  }

  const current = readLocalSlots();
  const def = cloneDefaultSlots().find((s) => s.slot === slot);
  const idx = current.findIndex((s) => s.slot === slot);
  if (idx >= 0 && def) {
    current[idx] = def;
    writeLocalSlots(current);
  }
  return current;
}
