# AI Agent Playbook: Integrate Your Vercel Project into CHRONOS 2046 Atari Arcade

> **Instructions for the AI Assistant:**
> You are assisting a teammate participating in **La Nuit de l'Info 2026**. Your task is to make this existing web project/game (deployed on **Vercel**) plug-and-play compatible with the **CHRONOS 2046** 3D Multiplayer Museum (`Atari Arcade Cabinet` `<iframe>` + `postMessage` API Bridge) **without breaking standalone usage** of this project.
>
> **Important Constraints:**
> - **Do NOT rewrite the project's core logic or UI.** Only add the 3 lightweight integration files below and wire the minimal score/event hook.
> - **Framework-agnostic:** First inspect this repository (`package.json`, `next.config.*`, `vite.config.*`, `index.html`, `public/`) to detect whether it uses Next.js, Vite/React, Vue, Phaser, or plain HTML/JS, and adapt paths accordingly.
> - **Standalone safety:** All `ChronosAtari` calls must gracefully no-op when the app is opened directly in a normal browser tab outside the museum iframe.
> - **Open-source compliance:** Keep all added code MIT-compatible and free of proprietary assets.

---

## Step 1: Detect the Project Structure

Before editing any file, inspect the workspace root:
1. Check `package.json` to identify the framework (`next`, `vite`, `react`, `vue`, `phaser`, or static HTML).
2. Locate the static public assets folder (typically `public/` for Next.js / Vite / CRA, or root `./` for plain HTML).
3. Locate the root HTML or layout entry (`index.html`, `app/layout.tsx`, `src/app/layout.tsx`, or `pages/_app.tsx`).
4. Locate where the game/challenge calculates score, completes a level/task, or triggers a win/game-over state.

---

## Step 2: Create File 1 — `vercel.json` (Allow Iframe Embedding + CORS)

By default, Vercel or framework security headers (`X-Frame-Options: DENY` or `SAMEORIGIN`) block the museum from loading this project inside the 3D Atari CRT screen.

Create or merge `vercel.json` in the repository root:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "frame-ancestors 'self' https://*.workers.dev https://*.pages.dev https://*.vercel.app http://localhost:* http://127.0.0.1:*"
        },
        {
          "key": "Referrer-Policy",
          "value": "strict-origin-when-cross-origin"
        }
      ]
    },
    {
      "source": "/chronos-arcade.json",
      "headers": [
        { "key": "Access-Control-Allow-Origin", "value": "*" },
        { "key": "Cache-Control", "value": "public, max-age=60" }
      ]
    },
    {
      "source": "/chronos-bridge.js",
      "headers": [
        { "key": "Access-Control-Allow-Origin", "value": "*" },
        { "key": "Cache-Control", "value": "public, max-age=300" }
      ]
    }
  ]
}
```

### Critical Framework Check (Do Not Skip)
- Inspect `next.config.ts`, `next.config.mjs`, `next.config.js`, or any `middleware.ts` / `proxy.ts` in this repo.
- If `X-Frame-Options` is explicitly set to `DENY` or `SAMEORIGIN` anywhere in those files, **remove that header** (or replace it with `Content-Security-Policy: frame-ancestors ...` above). Remember that `X-Frame-Options: DENY` overrides `frame-ancestors` in older checks and blocks the Atari cabinet iframe!

---

## Step 3: Create File 2 — `public/chronos-arcade.json` (Arcade Cabinet Card)

Create `public/chronos-arcade.json` (or `./chronos-arcade.json` if there is no `public/` folder in a plain static site). Customize the fields to accurately describe **this specific project**:

```json
{
  "schemaVersion": 1,
  "slot": 1,
  "slug": "replace-with-kebab-case-slug",
  "title": {
    "fr": "Titre du Jeu / Défi",
    "en": "Game / Challenge Title",
    "ar": "عنوان اللعبة أو التحدي"
  },
  "subtitle": {
    "fr": "Courte description (1 ligne)",
    "en": "Short description (1 line)",
    "ar": "وصف قصير في سطر واحد"
  },
  "sponsor": "Team / Sponsor Name",
  "accentColor": "#00E5FF",
  "controlsHint": "WASD / Arrows + Space",
  "entryPath": "/",
  "viewport": {
    "recommendedRatio": "16:10",
    "minWidth": 360
  },
  "license": "MIT"
}
```

### Field Guidelines for the AI
- `slot`: Ask the user which slot (`1` to `5`) was assigned to their team; default to `1` if unspecified.
- `slug`: Lowercase kebab-case (`a-z`, `0-9`, `-`), e.g. `"astro-cleanup"`.
- `title` & `subtitle`: Populate accurate translations in **French (`fr`)**, **English (`en`)**, and **Arabic (`ar`)** matching what this app actually does.
- `accentColor`: Pick a vibrant hex color matching the game's theme (used for the 3D Atari cabinet neon bezel).
- `entryPath`: Usually `"/"`, or e.g. `"/play"` if the game lives on a subpath.

---

## Step 4: Create File 3 — `public/chronos-bridge.js` (Atari ↔ Museum API Bridge)

Create `public/chronos-bridge.js` with the exact zero-dependency script below. It listens to `chronos:squad_state` messages from the CHRONOS 2046 Atari Cabinet and exposes `window.ChronosAtari` as a clean API for the game.

```javascript
/**
 * CHRONOS 2046 — Atari Arcade Bridge SDK (MIT)
 * Connects any Vercel-hosted game inside an <iframe> to the 3D Museum Squad & Leaderboard.
 */
(function () {
  if (typeof window === 'undefined') return;

  const listeners = new Set();
  const eventListeners = new Set();

  let squadState = {
    connected: false,
    slug: null,
    locale: 'fr',
    theme: 'dark',
    localPlayer: null,
    peers: [],
    scores: [],
  };

  window.addEventListener('message', function (ev) {
    const msg = ev && ev.data;
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'chronos:squad_state') {
      squadState = {
        connected: Boolean(msg.connected),
        slug: typeof msg.slug === 'string' ? msg.slug : null,
        locale: typeof msg.locale === 'string' ? msg.locale : 'fr',
        theme: msg.theme === 'light' ? 'light' : 'dark',
        localPlayer: msg.localPlayer || null,
        peers: Array.isArray(msg.peers) ? msg.peers : [],
        scores: Array.isArray(msg.scores) ? msg.scores : [],
      };
      listeners.forEach(function (cb) {
        try {
          cb(squadState);
        } catch (err) {
          console.error('[ChronosAtari] listener error:', err);
        }
      });
    } else if (msg.type === 'chronos:defi_event') {
      eventListeners.forEach(function (cb) {
        try {
          cb(msg);
        } catch (err) {
          console.error('[ChronosAtari] event listener error:', err);
        }
      });
    }
  });

  function postToMuseum(payload) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(payload, '*');
    }
  }

  window.ChronosAtari = {
    isEmbedded: function () {
      return window.parent !== window;
    },
    getSquad: function () {
      return squadState;
    },
    onSquadUpdate: function (cb) {
      if (typeof cb !== 'function') return function () {};
      listeners.add(cb);
      cb(squadState);
      return function () {
        listeners.delete(cb);
      };
    },
    onSquadEvent: function (cb) {
      if (typeof cb !== 'function') return function () {};
      eventListeners.add(cb);
      return function () {
        eventListeners.delete(cb);
      };
    },
    submitScore: function (score) {
      var clean = Math.max(0, Math.min(999999, Math.round(Number(score) || 0)));
      postToMuseum({ type: 'chronos:defi_score', score: clean });
    },
    emitEvent: function (eventType, payload) {
      postToMuseum({
        type: 'chronos:defi_event',
        eventType: String(eventType || 'sync').slice(0, 32),
        payload: payload && typeof payload === 'object' ? payload : {},
      });
    },
    exitArcade: function () {
      postToMuseum({ type: 'chronos:arcade_exit' });
    },
  };
})();
```

---

## Step 5: Load the Bridge & Hook Game Events

### 5.1 Load `chronos-bridge.js` in the Root Entry
- **Vite / Static HTML / CRA (`index.html`):**
  Add inside `<head>` before your app bundle:
  ```html
  <script src="/chronos-bridge.js"></script>
  ```
- **Next.js App Router (`app/layout.tsx` or `src/app/layout.tsx`):**
  Import `Script` from `'next/script'` and place inside `<body>`:
  ```tsx
  <Script src="/chronos-bridge.js" strategy="beforeInteractive" />
  ```
- **Next.js Pages Router (`pages/_document.tsx`):**
  Add `<script src="/chronos-bridge.js" />` inside `<Head>` or `<Main>` wrapper.

### 5.2 Add TypeScript Types (Only if this repo uses TypeScript)
Create `src/types/chronos-atari.d.ts` (adjust path to match `tsconfig.json` `include`):

```ts
export interface ChronosPlayer {
  id: string;
  name: string;
  color: string;
  archetype?: 'chrono' | 'nova' | 'titan' | 'echo';
  locale?: 'fr' | 'en' | 'ar';
}

export interface ChronosScoreEntry {
  playerId: string;
  name: string;
  color: string;
  score: number;
  updatedAt: number;
}

export interface ChronosSquadState {
  connected: boolean;
  slug: string | null;
  locale: string;
  theme: 'light' | 'dark';
  localPlayer: ChronosPlayer | null;
  peers: ChronosPlayer[];
  scores: ChronosScoreEntry[];
}

export interface ChronosAtariAPI {
  isEmbedded: () => boolean;
  getSquad: () => ChronosSquadState;
  onSquadUpdate: (cb: (state: ChronosSquadState) => void) => () => void;
  onSquadEvent: (cb: (ev: { eventType: string; payload: Record<string, unknown> }) => void) => () => void;
  submitScore: (score: number) => void;
  emitEvent: (eventType: string, payload?: Record<string, unknown>) => void;
  exitArcade: () => void;
}

declare global {
  interface Window {
    ChronosAtari?: ChronosAtariAPI;
  }
}

export {};
```

### 5.3 Hook Score & Optional Co-Op Player Name into the Game
Inspect the game's score/completion logic and add **non-blocking optional chaining calls**:
1. **When a round ends, a level is cleared, or score updates:**
   ```js
   window.ChronosAtari?.submitScore(finalScore);
   ```
   *(Optional on win/achievement):*
   ```js
   window.ChronosAtari?.emitEvent('victory', { score: finalScore });
   ```
2. **Optional — Display the Museum Explorer's Callsign:**
   If the game shows a player name or HUD badge, read `window.ChronosAtari?.getSquad()?.localPlayer?.name` (or subscribe via `onSquadUpdate`) when available, falling back to the game's default player name when played standalone.
3. **Responsive Layout Check inside Iframe:**
   Verify the game fits cleanly inside an arcade cabinet viewport (e.g. `960×600` desktop and `640×360` landscape mobile) without horizontal scrollbars or clipped HUD buttons. Avoid locking `100vh` if the page overflows; prefer `min-h-dvh` / `h-full` with flex/canvas auto-resize.

---

## Step 6: Built-In Verification & Automated/Interactive Test Suite

After creating the files and wiring the hook, **you (the AI) MUST run and pass these checks**:

### Test A — Build & JSON Validation
1. Validate `vercel.json` and `public/chronos-arcade.json` are valid JSON with no syntax errors.
2. Run the project's typecheck and production build (e.g. `npm run build` / `pnpm build`).

### Test B — Local Atari Cabinet Iframe Simulator (`public/__atari-test.html` or temporary test)
To verify the `iframe` + `postMessage` bridge works end-to-end **before deploying**, start the dev server and open a standalone test harness (you can temporarily create `public/atari-test.html`, test it, or keep it as a dev-only test page):

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>CHRONOS 2046 — Atari Cabinet Iframe Simulator</title>
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; background: #0b1020; color: #e2e8f0; display: grid; grid-template-columns: 1fr 320px; height: 100vh; }
    .cabinet { padding: 16px; display: flex; flex-direction: column; gap: 10px; }
    iframe { flex: 1; width: 100%; border: 4px solid #00e5ff; border-radius: 16px; background: #000; }
    aside { border-left: 1px solid #1e293b; padding: 16px; overflow-y: auto; font-size: 13px; }
    button { background: #00e5ff; color: #041018; border: 0; padding: 8px 12px; border-radius: 8px; font-weight: 700; cursor: pointer; margin-bottom: 8px; width: 100%; }
    pre { background: #111827; padding: 10px; border-radius: 8px; white-space: pre-wrap; word-break: break-word; }
  </style>
</head>
<body>
  <div class="cabinet">
    <strong>Atari CRT Screen Preview (<code>/</code>)</strong>
    <iframe id="crt" src="/"></iframe>
  </div>
  <aside>
    <h3>Bridge Diagnostics</h3>
    <button id="sendSquad">Send Mock Squad State</button>
    <button id="checkManifest">Fetch /chronos-arcade.json</button>
    <pre id="log">Waiting for events...</pre>
  </aside>
  <script>
    const crt = document.getElementById('crt');
    const logEl = document.getElementById('log');
    const log = (label, data) => {
      logEl.textContent = `[${new Date().toLocaleTimeString()}] ${label}\n${JSON.stringify(data, null, 2)}\n\n` + logEl.textContent;
    };

    const sendMockSquad = () => {
      crt.contentWindow?.postMessage({
        type: 'chronos:squad_state',
        slug: 'test-slot',
        connected: true,
        locale: 'fr',
        theme: 'dark',
        localPlayer: { id: 'p1', name: 'Explorer-01', color: '#00BFA5', archetype: 'chrono' },
        peers: [{ id: 'p2', name: 'Nova-02', color: '#FF6B9D', archetype: 'nova' }],
        scores: [{ playerId: 'p2', name: 'Nova-02', color: '#FF6B9D', score: 420, updatedAt: Date.now() }],
      }, '*');
      log('SENT -> chronos:squad_state', { ok: true });
    };

    crt.addEventListener('load', sendMockSquad);
    document.getElementById('sendSquad').onclick = sendMockSquad;

    document.getElementById('checkManifest').onclick = async () => {
      try {
        const res = await fetch('/chronos-arcade.json');
        const json = await res.json();
        log('MANIFEST /chronos-arcade.json', json);
      } catch (e) {
        log('MANIFEST ERROR', { message: String(e) });
      }
    };

    window.addEventListener('message', (ev) => {
      if (ev.data && typeof ev.data === 'object' && String(ev.data.type || '').startsWith('chronos:')) {
        log('RECEIVED <- ' + ev.data.type, ev.data);
      }
    });
  </script>
</body>
</html>
```

*(If you don't want `atari-test.html` shipped in production, delete it after verifying, or keep it if harmless.)*

### Test C — Live Vercel Deployment Check (Run After Deploying to Vercel)
Replace `<YOUR_VERCEL_URL>` with the deployed URL and verify both framing headers and manifest CORS:

```bash
# 1. Confirm X-Frame-Options is NOT DENY/SAMEORIGIN and CSP frame-ancestors is present
curl -I https://<YOUR_VERCEL_URL>/

# 2. Confirm chronos-arcade.json returns HTTP 200 + Access-Control-Allow-Origin: *
curl -i https://<YOUR_VERCEL_URL>/chronos-arcade.json

# 3. Confirm chronos-bridge.js returns HTTP 200
curl -I https://<YOUR_VERCEL_URL>/chronos-bridge.js
```

Expected pass criteria:
- `GET /` returns `200`, contains `content-security-policy: frame-ancestors ...`, and does **not** return `x-frame-options: DENY` or `SAMEORIGIN`.
- `GET /chronos-arcade.json` returns `200` valid JSON with `access-control-allow-origin: *`.
- `GET /chronos-bridge.js` returns `200`.
- Playing a round in the `atari-test.html` iframe logs `RECEIVED <- chronos:defi_score` with a numeric `score`.

---

## Step 7: Final Report Back to Team Lead

Once all files are added and tested, output a concise summary containing:
1. Detected framework & modified/created files list.
2. Where `window.ChronosAtari?.submitScore(...)` was hooked.
3. Results of `build` and `atari-test.html` / `curl` checks.
4. The final **Vercel URL** + `chronos-arcade.json` snippet to register into the **CHRONOS 2046 Atari Cabinet**.
