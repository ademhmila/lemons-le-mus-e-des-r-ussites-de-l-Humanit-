<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

# CHRONOS 2046 — Agent Operating Guide

> Full repo map lives in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and the external Vercel/Render integration spec lives in [`docs/CHRONOS_ATARI_FRIEND_INTEGRATION.md`](docs/CHRONOS_ATARI_FRIEND_INTEGRATION.md). Modular `/goal` task logs live in [`task/`](task/README.md).

## 1. Mission & Stack Invariants (La Nuit de l'Info 2026)

* **Event & Subject:** La Nuit de l'Info 2026 (**20th Edition**) — *CHRONOS 2046: Le Musée des Réussites de l'Humanité (`2006–2046`)*.
* **Compliance:** **MIT** (`LICENSE`), 100% procedural + verified Public Domain / CC0 `.glb` assets under `public/models/` (offline Draco WASM under `public/draco/`, attributed on `/[locale]/credits`), dual **3D WebGL ↔ 2D Accessible Gallery**, trilingual **FR / EN / AR (RTL/LTR)**.
* **Pinned Versions:**
  * `next` `16.5.0` / `react` `19.3.1` — App Router, **async `params`** (`await props.params`), prod static export (`output: 'export'`).
  * `three` `0.187.0` — imperative engine under `src/engine/` (do **NOT** add `@react-three/fiber`).
  * `animejs` **`4.5.0`** (`animate`, `createTimeline`, `createScope`, `stagger` — do **NOT** use v3 or v5 syntax).
  * Tailwind CSS v4 (`@tailwindcss/postcss`) — keep custom `.m3-*` primitives in `@layer components`.
  * `wrangler` `4.170.0` + Cloudflare Workers / Durable Objects (`worker/multiplayer.ts`) serving static `./out`.

## 2. Critical Engineering Invariants (Do Not Break)

1. **Next.js 16 Dev & Export Rules:**
   * **NEVER set `trailingSlash: true`** in `next.config.ts` (breaks `/_next/hmr` with HTTP `308`).
   * Keep `output: 'export'` scoped to production; keep `allowedDevOrigins` populated for LAN IPs.
   * Server components (e.g. `src/app/[locale]/defis/[slug]/page.tsx`) pass only serializable props (`slug`, `locale`, `dict`). Keep `prefetch={false}` on nav/locale `<Link>`.
2. **3D Engine (`src/engine/` + `src/engine/builder/`):**
   * **4:1 Signage Ratio:** `1024×256` canvas signs map strictly to `PlaneGeometry(w, w / 4)`.
   * **Grounded Archetypes (`y = 0`) & Sit/Stand Kinematics:** All 4 archetypes (`chrono`, `nova`, `titan`, `echo`) rest boots at `y = 0`, face `+Z`, smoothly interpolate `sitBlend` (`0 ↔ 1`) for sitting/standing on the pooled South Hall TV Lounge chairs (`1` chair in Solo, `N` chairs in Squad via `syncLoungeSquad()`), and dispose old geometries/materials on switch.
   * **Collision & Airlock Doors:** Sliding doors sit at `along = 17.8m` (`doorMode: 'auto' | 'button'`), block movement when `openProgress < 0.72`, and respect walkable bounds in `MuseumCollision.ts` (`r <= 16.8` rotunda, `|perp| <= 5.05`, `along ∈ [15.5, 45.0]`).
   * **Fixed Dark 3D Theme, Low-End Optimizations & GPU Cleanup:** `MuseumCanvas3D` keeps the 3D scene locked in cosmic `'dark'`, shares plinth geometries (`sharedPlinthAssets`), auto-selects `'eco'` on low-RAM/low-core/compact devices (`MuseumContext.tsx`), pauses `rAF` when `document.hidden`, and steps down DPR/shadows automatically after 45 slow frames (`MuseumEngine.ts`). Always track disposables and clean up in `dispose()`.
3. **M3 UI, RTL & Accessibility (`src/styles/` & `src/components/`):**
   * Modals use native `<dialog>.showModal()` (`overscroll-behavior: contain`, no manual `role="dialog"`/`aria-modal`).
   * 2D mode uses locked vertical container (`h-dvh overflow-y-auto overscroll-contain`), never `overflow-x: hidden` on `html, body`.
   * Use CSS logical properties (`ps-*`, `pe-*`, `inset-inline-*`) for RTL mirroring and `.chronos-accent-ink` for Light-theme accent contrast. Keep `TouchControlsHUD` in `dir="ltr"`.
4. **Story Quest, Co-Op & 5 Atari Arcade Cabinets (`src/multiplayer/`, `src/arcade/`, `src/components/arcade/`, `StoryQuestHUD.tsx`):**
   * **Solo-First:** Never gate any museum feature, story stage, or Atari cabinet on multiplayer connection status.
   * **4-Stage Story Quest:** `StoryQuestHUD` tracks 4 stages across Solo and Squad (`memories`, `arcade`, `oracle`, `lounge`) persisted in `MuseumContext`.
   * **API + Iframe Integration (5 Live Cabinets):** Slots `#1`–`#5` (`src/arcade/registry.ts`) are pre-wired to live external URLs (`lemons-casse-site.vercel.app`, `cryptography-cyber.vercel.app`, `museum-genie.vercel.app`, `dedale-du-musee-2046.vercel.app`, `musee-mcp.onrender.com`), support runtime updates via `/api/arcade` (`GET`/`POST`/`DELETE`), and open inside the responsive `AtariArcadeModal` CRT `<iframe>` (`postMessage` + MCP tour/exhibit deep-links `chronos:open_tour` / `chronos:open_exhibit`).
   * Keep `TacticalPingKind` structured (`join_defi`) and sync live cabinet CRT textures via `updateArcadeCabinets()`.

## 3. Verification & Git Workflow

Before committing or tagging (`v1.0.0`, `v1.1.0`, ...):
```bash
pnpm run typecheck
pnpm run build
```
Use Conventional Commits (`feat(...)`, `fix(...)`, `refactor(...)`, `style(...)`, `docs:`) and push commits with tags (`git push origin main --tags`).
