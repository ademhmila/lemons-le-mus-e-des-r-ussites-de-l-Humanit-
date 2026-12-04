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

# CHRONOS 2046 — Project Architecture & Agent Operating Guide

## 1. Mission & Competition Compliance (La Nuit de l'Info 2026)

* **Event:** La Nuit de l'Info 2026 — **20th Edition**.
* **Subject (`Sujet 2026`):** *CHRONOS 2046 — Le Musée des Réussites de l'Humanité (`2006–2046`)*. Visitors experience a time-jump (`2026 → 2046 → 2026`) and explore a 3D museum to restore fading future memories, take a guided tour (`MÉMO-20`), submit new achievements to the live 3D `Exposition Éphémère`, and access 5 challenge portals.
* **Mandatory Rules:**
  * **Open-Source License:** Project is licensed under **MIT** (`LICENSE` at repository root).
  * **100% Free-to-Use Assets:** Procedural geometry, textures, signage, and audio run via `Three.js`, HTML5 Canvas, and Web Audio API; curated hero exhibits add verified **Public Domain (NASA)** & **CC0 1.0 Universal** `.glb` models under `public/models/` (decoded offline via **Apache 2.0** Google Draco WASM under `public/draco/`) and are credited with full sources on `/[locale]/credits`. Icons use inline Material Symbols (Apache 2.0) and fonts load via `next/font/google` (SIL OFL 1.1). Never commit unverified or non-commercial (`CC-BY-NC`) assets.
  * **Accessibility (`ouvert à toutes et tous`):** Dual **3D WebGL** ↔ **2D Accessible Gallery** mode, trilingual **FR / EN / AR (RTL/LTR)**, WCAG AAA high-contrast theme, font scaling (`100% / 115% / 130%`), dyslexia spacing, and ambient motion pause.

---

## 2. Tech Stack & Pinned Invariants

| Layer | Package / Standard | Version / Notes |
| :--- | :--- | :--- |
| **Framework** | `next` + `react` + `react-dom` | `16.5.0` / `19.3.1` — App Router, **async `params`** required (`await props.params`), static export in prod (`output: 'export'`). |
| **Language** | `typescript` | `5.8+` (`strict: true`, `@/*` -> `./src/*`). |
| **3D Engine** | `three` + `@types/three` | `0.187.0` — Direct imperative engine under `src/engine/` (do **NOT** add `@react-three/fiber`). |
| **Animation** | `animejs` | **`4.5.0`** (`animate`, `createTimeline`, `createScope`, `stagger`) — do **NOT** upgrade to v5 or use v3 `anime(...)` syntax. |
| **Design System** | Google Material 3 (`M3`) + `tailwindcss` v4 | `@tailwindcss/postcss` `4.3.5` — wrap custom CSS component classes (`.m3-btn`, `.m3-chip`, `.m3-surface-*`) inside `@layer components` so Tailwind utilities (`hidden lg:inline-flex`, etc.) always win. |
| **Multiplayer & Edge** | `Cloudflare Workers` + `Durable Objects` + `BroadcastChannel` | `worker/multiplayer.ts` (`ChronosSquadRoom` SQLite DO + WebSocket Hibernation `/api/ws`, `8` explorers max/room, auto-fallback to `BroadcastChannel` in local dev). |
| **Deployment** | `wrangler` (Cloudflare Workers + Static Assets) | `4.170.0` serving static `./out` via `env.ASSETS` + routing `/api/ws*` and `/api/rooms*` (`run_worker_first`) to `worker/multiplayer.ts`. |

---

## 3. Complete Repository Structure

```text
mine/
├── AGENTS.md                           # This guide + Next.js 16 agent rules (keep BEGIN/END blocks)
├── LICENSE                             # MIT License
├── README.md                           # Public documentation, setup, défis guide, deploy
├── package.json                        # Scripts: sync:defis, dev, build, typecheck, preview, deploy
├── next.config.ts                      # Conditional output:'export' (prod only) + allowedDevOrigins
├── wrangler.jsonc                      # Cloudflare Worker + SQLite DO (ChronosSquadRoom) + Static Assets (./out)
├── worker/
│   ├── cloudflare-env.d.ts             # Ambient CF Workers & DO Hibernation TypeScript definitions
│   └── multiplayer.ts                  # Edge WebSocket Hibernation Server (/api/ws, /api/rooms) + ASSETS
├── tsconfig.json                       # Strict TS + @/* alias
├── postcss.config.mjs                  # Tailwind v4 PostCSS plugin
├── .npmrc                              # verify-deps-before-run=false
├── .gitignore                          # Excludes node_modules, .next, out, .wrangler, .open-next
├── scripts/
│   ├── sync-defis.mjs                  # Scans src/defis/*/manifest.ts -> registry.generated.ts
│   ├── dev-ws-relay.mjs                # Zero-dependency RFC 6455 local WebSocket relay (:3001)
│   └── dev-with-ws.mjs                 # Concurrent Next.js dev + :3001 WebSocket relay launcher
├── public/
│   ├── _headers                        # Immutable cache headers for /_next/static/*
│   ├── manifest.webmanifest            # PWA installability metadata
│   ├── draco/                          # Self-hosted Apache 2.0 Google Draco glTF WASM decoder
│   └── models/                         # Verified Public Domain / CC0 1.0 .glb models (JWST, Apollo, etc.)
└── src/
    ├── app/
    │   ├── globals.css                 # Tailwind v4 + M3 tokens/typography/components imports
    │   ├── layout.tsx                  # Root fonts, <meta name="color-scheme">, <html> shell
    │   ├── page.tsx                    # Client redirect / -> /fr + manual language fallback links
    │   ├── icon.svg                    # App icon (prevents /favicon.ico 404)
    │   └── [locale]/
    │       ├── layout.tsx              # Async params, LocaleHtmlSync, MuseumProvider, M3Navigation
    │       ├── page.tsx                # Renders <MuseumExperience />
    │       ├── timeline/page.tsx       # Chronological 2006–2046 accessible timeline
    │       ├── credits/page.tsx        # Open-source licenses & royalty-free attribution
    │       └── defis/
    │           ├── page.tsx            # Défis Hub grid of all registered plugins
    │           └── [slug]/page.tsx     # generateStaticParams() + <DefiHost slug locale dict />
    ├── styles/
    │   ├── m3-tokens.css               # Dark / Light / High-Contrast AAA tokens, font-scale, dyslexia
    │   ├── m3-typography.css           # M3 Type Scale + automatic [dir="rtl"] Arabic font switch
    │   └── m3-components.css           # @layer components M3 primitives, native <dialog>, sticky rail
    ├── i18n/
    │   ├── config.ts                   # LOCALES = ['fr','en','ar'], getDir()
    │   ├── types.ts                    # Strict Dictionary interface
    │   ├── index.ts                    # getDictionary(locale)
    │   └── dictionaries/{fr,en,ar}.ts  # Complete French, English, and Arabic translations
    ├── data/
    │   ├── types.ts                    # HallId, SculptureType (17 types), HallDefinition, ExhibitItem
    │   ├── halls.ts                    # Rotunda + 4 cardinal halls coordinates & metadata
    │   └── exhibits.ts                 # 15 curated 2006–2046 exhibits + seed ephemeral exhibit
    ├── defis/                          # === OPEN PLUG-AND-PLAY 5-DÉFIS LAYER ===
    │   ├── types.ts                    # DefiPluginManifest & DefiPluginProps contract
    │   ├── registry.generated.ts       # Auto-generated by scripts/sync-defis.mjs
    │   ├── DefiHost.tsx                # DefiErrorBoundary + embedded/fullscreen/iframe modes
    │   ├── DefiSlotPlaceholder.tsx     # Reusable open-slot UI card
    │   ├── _template/                  # Copy-paste blueprint for new défis
    │   └── defi-1/ .. defi-5/          # 5 pre-wired portal slots
    ├── engine/                         # === ANTI-DISTORTION THREE.JS 3D ENGINE ===
    │   ├── types.ts                    # QualityTier, DoorControlMode, InteractableTarget, EngineCallbacks
    │   ├── SoundEngine.ts              # 100% procedural Web Audio API soundscape (incl. door chime)
    │   ├── AgenticLifeSimulator.ts     # Utility-based autonomous Agentic AI & market/family sim
    │   ├── ProceduralMaterials.ts      # Procedural floor, 4:1 signage, & 2:1 Giant TV textures
    │   ├── ExplorerCharacter.ts        # 4 grounded (y=0) 3D explorer archetypes + door push/wave anims
    │   ├── RemoteSquadManager.ts       # 60 FPS remote avatar/archetype + door emote sync & Beacons
    │   ├── InputController.ts          # WASD + AZERTY ZQSD + Arrows + Space + Wheel zoom + 1-5 + Touch
    │   ├── CameraRig.ts                # 3rd-person orbit + wheel zoom (3.2–10.5) + sprint FOV + clamp
    │   ├── MuseumBuilder.ts            # 18.6m Rotunda, 4 Pavilion Halls, sliding doors & GLB/Draco loader
    │   └── MuseumEngine.ts             # Velocity inertia, gravity jump, sliding collision, door mode, PNG
    ├── multiplayer/
    │   ├── types.ts                    # CharacterArchetype, SquadPlayerState, TacticalPing, SquadDefiBridge
    │   ├── SquadClient.ts              # Cloudflare WS (/api/ws) + :3001 Dev Relay + BroadcastChannel fallback
    │   └── SquadContext.tsx            # Global Co-Op Squad provider, archetype/profile persistence & 5-Défis bridge
    ├── store/
    │   └── MuseumContext.tsx           # Restored memories, ephemeral items, theme/a11y prefs
    └── components/
        ├── common/
        │   ├── LiveAnnouncer.tsx       # Centralized polite aria-live announcer
        │   ├── LocaleHtmlSync.tsx      # Syncs document.documentElement.lang & dir on route switch
        │   ├── LocaleSwitcher.tsx      # FR / EN / AR switcher (prefetch={false})
        │   └── RotateDevicePrompt.tsx  # Portrait rotate-to-landscape card (auto-hides in landscape & 2D)
        ├── multiplayer/
        │   ├── SquadHUD.tsx            # Top Squad Pill, live teammate warp strip & Tactical Pings
        │   └── SquadHubDialog.tsx      # Room Code / PUBLIC / Invite Copy / Archetype & Live Roster
        ├── m3/
        │   ├── AppShellContext.tsx     # Collapsible rail state (--rail-w), Settings Sheet & Welcome triggers
        │   ├── M3Button.tsx            # M3 button variants (filled/tonal/tertiary/outlined/fab/icon)
        │   ├── M3Chip.tsx              # Filter/assist chips with aria-pressed
        │   ├── M3Dialog.tsx            # Native <dialog> modal via showModal() + light-dismiss
        │   ├── M3Icon.tsx              # Local Apache 2.0 Material Symbols SVG registry
        │   ├── M3Navigation.tsx        # Collapsible sticky Rail (>=600px) + Menu FAB & Swipeable <dialog> Drawer
        │   ├── M3SettingsSheet.tsx     # Unified Settings Side/Bottom Sheet (Language, Sound, Display, Era Slider, A11y, Controls)
        │   ├── M3SideSheet.tsx         # Responsive Side Sheet (desktop/tablet) / Bottom Sheet (mobile)
        │   └── useNativeDialog.ts      # Shared <dialog> modal lifecycle, scroll reset & light-dismiss hook
        └── museum/
            ├── AgenticCommandCenter.tsx # Giant TV 2046 Agentic AI, Markets, Quantum & VR School UI
            ├── DesktopHintsHUD.tsx     # Minimal [E] interact pill + optional keyboard shortcuts hint bar
            ├── EphemeralSubmitDialog.tsx # Visitor 2027–2046 form spawning live 3D holograms
            ├── ExhibitInspector.tsx    # Exhibit story + Anime.js memory restoration quiz
            ├── GuidedTourBar.tsx       # MÉMO-20 guided tour + Web Speech API narration
            ├── MiniMapDialog.tsx       # Interactive SVG floor plan + instant teleport
            ├── MuseumActionsMenu.tsx   # Popover + focusgroup Actions & Hall Teleport menu
            ├── MuseumCanvas3D.tsx      # Client wrapper + StrictMode cleanup + WebGL 2D fallback
            ├── MuseumExperience.tsx    # Top-level orchestrator for 3D / locked-scroll 2D / minimal HUD / Modals
            ├── MuseumGallery2D.tsx     # Fixed-header accessible 2D gallery with horizontal hall strip & filters
            ├── OracleDialog.tsx        # Central Monolith "Obscure AI Prompt" + 20y Easter Egg
            ├── PassportDialog.tsx      # 2046 Explorer Passport PNG + 3D Snapshot Photo mode
            ├── TouchControlsHUD.tsx    # Mobile/Tablet Virtual Joystick + D-Pad toggle + M3 FABs
            └── WelcomeOverlay.tsx      # Pre-entry Language + 4-Character + Color + Solo/Group Room Launchpad
```

---

## 4. Critical Engineering Invariants (Do Not Break)

### A. 3D Anti-Distortion & Stability (`src/engine/`)
1. **Strict 4:1 Signage Ratio:** Canvas signs in `ProceduralMaterials.ts` are `1024×256` and MUST map only to `PlaneGeometry(w, w / 4)` (`4.0×1.0`, `2.6×0.65`, `2.8×0.7`). Never stretch text planes.
2. **Aspect Ratio & Responsive FOV:** `MuseumEngine.handleResize()` runs via `ResizeObserver`, sets `camera.aspect = width / height`, adjusts `fov` on narrow portrait screens (`aspect < 0.85 ? 58 : 48`), and calls `renderer.setSize(width, height, false)`.
3. **Grounded Characters & 4 Archetypes (`y = 0`):** All 4 archetypes (`chrono`, `nova`, `titan`, `echo`) in `ExplorerCharacter` rest boot bottoms strictly at local `y = 0.00`, with contact shadow at `y = 0.018` and `+Z` forward orientation (no `rotateY` on `SphereGeometry`). Switching archetypes disposes prior `bodyDisposables` cleanly.
4. **Zero Z-Fighting & Walkable Clamping:** Keep floor decals at `y >= 0.015`. Maintain `MuseumBuilder.clampPlayerPosition()` (`r <= 16.8` Grand Rotunda, `|perp| <= 5.05`, `along ∈ [15.5, 45.0]` across the 4 Pavilion Halls) and `clampCameraPosition()` (`r <= 17.6`, `|perp| <= 5.35`, `along ∈ [15.0, 45.6]`).
5. **Sliding Hall Doors & Open-Source `.glb` Bounds:** The 4 frosted-glass hall airlocks sit at `along = 17.8m` (`doorMode: 'auto' | 'button'`), block movement when `openProgress < 0.72`, and trigger `triggerDoorOpenAnim()` + Co-Op `'door'` emotes. `.glb` exhibits under `public/models/` decode offline via `DRACOLoader('/draco/')` and normalize scale to `1.48 / maxDim` with bottoms at `baseY = 1.86`.
6. **Throttled React Callbacks & GPU Cleanup:** Only fire `onPlayerMove` when delta exceeds thresholds; track every geometry/material/texture (including loaded `.glb` meshes & procedural sculptures) in `disposables` and dispose everything inside `dispose()`.

### B. Next.js 16 & Dev/Prod Build Rules
1. **NEVER set `trailingSlash: true` in `next.config.ts`:** In Next.js 16.5.0 dev mode, `trailingSlash: true` causes `/_next/hmr` WebSocket handshakes to fail with `HTTP 308`, stalling `debugChannel` and blocking React hydration (`hydrateRoot`).
2. **Scope `output: 'export'` to Production:** Keep `...(isProd ? { output: 'export' } : {})` in `next.config.ts` so `next dev` runs smoothly while `next build` exports static `./out` for Cloudflare.
3. **Keep `allowedDevOrigins` populated:** `next.config.ts` dynamically reads `os.networkInterfaces()` so opening the app via LAN/Wi-Fi IPs (`http://172.x.x.x:3000` or `192.168.x.x:3000`) works without `403` WebSocket blocks.
4. **Static Export Serialization:** Server Components (`src/app/[locale]/defis/[slug]/page.tsx`) must never pass function props (like `manifest.loader`) to Client Components. Pass serializable `slug: string` to `<DefiHost />`, which resolves `getDefiBySlug(slug)` on the client.
5. **No Prefetch 404s:** Keep `prefetch={false}` on `<Link>` inside `M3Navigation.tsx` and `LocaleSwitcher.tsx` for clean static asset serving.

### C. Google Material 3, RTL & Modern Web Guidance
1. **Native `<dialog>` Only:** Modal dialogs use `showModal()` with `overscroll-behavior: contain` on `dialog:modal` and `dialog::backdrop` (`overflow: hidden`). Never add redundant `role="dialog"`, `aria-modal`, or manual focus traps.
2. **Collapsible Rail, Swipeable Drawer & Popup Menu:** `.m3-nav-rail` collapses via `html[data-rail='collapsed']` (`--rail-w: 0px`), revealing `.m3-menu-fab` and the scroll-snap `<dialog className="m3-drawer">` (`navigation-drawer`). `MuseumActionsMenu` uses `[popover="auto"]` + nested `<div focusgroup="menu nomemory">` and CSS Anchor Positioning without explicit `role="menu"`/`menuitem`.
3. **Locked 2D Container & Form Factor:** Never set `overflow-x: hidden` on `html, body`. In `2D` mode, `MuseumExperience` uses a contained `h-dvh overflow-y-auto overscroll-contain` wrapper with a solid `.m3-hud-bar--sticky` top bar so cards never scroll underneath floating HUD controls.
4. **CSS Logical Properties & Reduced Motion:** Always use logical spacing/positioning (`ps-*`, `pe-*`, `inset-inline-*`, `border-inline-start`) so Arabic (`dir="rtl"`) mirrors cleanly. Keep `TouchControlsHUD` wrapped in `dir="ltr"` and respect `prefers-reduced-motion` via `Anime.js v4 createScope` and `@media (prefers-reduced-motion: no-preference)`.

### D. Co-Op Multiplayer Invariants (`worker/` & `src/multiplayer/`)
1. **Solo-First Guarantee:** Never block any museum feature, memory restoration, or défi portal on multiplayer connection status.
2. **Dual-Transport Sync:** `SquadClient.ts` tries `/api/ws?room=CODE` (Cloudflare Workers + `ChronosSquadRoom` SQLite DO), then `ws://<host>:3001/api/ws` (`scripts/dev-ws-relay.mjs` started automatically by `pnpm run dev` for local multi-browser & LAN mobile testing), and gracefully falls back to `BroadcastChannel` for offline static tabs — always using fresh in-memory per-tab IDs so duplicate tabs never collide.
3. **Auto-Translated Tactical Comms:** Never expose unmoderated free-text chat across rooms; use structured `TacticalPingKind` codes localized via `formatPingMessage()`.
4. **Strict Non-Breaking 5-Défis Bridge:** Keep `DefiPluginProps.multiplayer` optional (`?`) in `src/defis/types.ts` and preserve `DefiHost.tsx` `postMessage` sync so zero-edit défi modules and full Co-Op games both work seamlessly.

---

## 5. Open Plug-and-Play Workflow for the 5 Défis

1. Duplicate `src/defis/_template/` -> `src/defis/<your-slug>/`.
2. Update `manifest.ts`:
   - `slug`, `slot` (`1..5`), `status: 'active'`, localized `title` & `subtitle`, `portalColor`, `icon`.
   - Choose `renderMode`:
     - `'embedded'`: React component rendered inside M3 header chrome.
     - `'fullscreen'`: React component takes full viewport with floating Return FAB.
     - `'iframe'`: Static build placed in `public/defis/<your-slug>/index.html` (`iframeSrc: '/defis/<your-slug>/index.html'`).
3. Run `pnpm run sync:defis` (also runs automatically on `dev` and `build`) to regenerate `src/defis/registry.generated.ts`.
4. Never edit core museum files to add a défi.

---

## 6. Mandatory Git & Versioning Workflow

Every feature, bug fix, or documentation update MUST follow this workflow:

1. **Verify before committing:**
   ```bash
   pnpm run sync:defis
   pnpm run typecheck
   pnpm run build
   ```
2. **Commit with accurate Conventional Commit titles:**
   * `feat(scope): ...` — new feature or défi integration (e.g., `feat(defis): implement defi-1 eco-score calculator`)
   * `fix(scope): ...` — bug fix (e.g., `fix(3d): prevent pedestal overlap in ephemeral bay`)
   * `style(ui): ...` — Material 3 / CSS / layout polish
   * `refactor(scope): ...` — code restructuring without behavior change
   * `docs: ...` — `README.md`, `AGENTS.md`, or license updates
   * `chore: ...` — config, scripts, or dependency updates
3. **Tag releases & push to GitHub (`origin main`):**
   * Initial release: `v1.0.0`
   * Incremental milestones: `v1.1.0`, `v1.2.0`, etc.
   * Always push commits and tags:
     ```bash
     git add <files>
     git commit -m "<type>(<scope>): <clear description>"
     git push origin main --tags
     ```
