# CHRONOS 2046 — Le Musée des Réussites de l'Humanité

> **La Nuit de l'Info 2026 (20e édition)** • Interactive 3D & Accessible 2D Museum (`2006–2046`)  
> Built with **Next.js 16**, **React 19**, **TypeScript**, **Three.js**, **Anime.js v4**, **Google Material 3 (M3)**, **FR / EN / AR (RTL)**, and **Cloudflare Workers Static Assets**.

---

## Vision & Features

Triggered by an accidental prompt into an obscure AI that projected you into `2046` and snapped back to `2026`, **CHRONOS 2046** lets visitors explore an interactive museum before memories of the future fade away:

* **Anti-Distortion Expanded 3D Museum (`Three.js` + `Anime.js v4` + Open-Source `.glb`):**
  * **Spacious Architecture & Animated Hall Doors:** Grand `18.6m` Rotunda opening onto 4 wide `12.2×29.8m` Pavilion Halls with frosted-glass sliding airlock doors (`auto` walk/push-to-open or `button` `[E]` toggle in **Settings → Controls**).
  * **Physics & 4 Explorer Archetypes (`Chrono`, `Nova`, `Titan`, `Echo`):** Velocity inertia, smooth sliding collisions around pedestals/bulkheads/closed doors, parabolic gravity jumps (`Space`), door-opening push/wave animations across all 4 characters, and grounded `y = 0` kinematics.
  * **Verified Open-Source 3D Models (`Public Domain` / `CC0`):** Loads normalized offline `.glb` artifacts (`JWST`, `Apollo Lunar Module`, `Solar Sail`, rigged animated `RobotExpressive`, `Iridescence Suzanne`) with self-hosted Google Draco WASM decoding (`public/draco/`) alongside procedural sculptures — every source & license credited on `/[locale]/credits`.
  * **Multi-Modal Navigation:** `WASD` / AZERTY `ZQSD` / Arrows, **Click/Tap-to-Walk** on the 3D floor with animated destination beacon, **Mouse-Wheel Zoom**, **Quick-Jump Hall Pills** (`1`–`5`), interactive Mini-Map, and responsive landscape Touch HUD.
  * **Smart Mobile & Tablet Orientation Card:** Automatically prompts portrait mobile/tablet visitors to rotate horizontally for the best 3D/2D experience and disappears the instant the device rotates to landscape.
  * **4 Thematic Halls (`2006–2046`):** *Climat, Énergie & Espace* (Orbital Solar, Fusion, Lunar Mining), *Santé & Biotechs 2046* (Personalized DNA Medicine & BCI), *IA Agentique & Quantique*, and *Éducation VR, Robots & 20 ans de Nuit de l'Info* (Tracey Follows VR/AR Learning & Humanoids).
  * **3D Agentic AI & Quantum Command Lounge (`Salon IA & TV 3D`):** Sit your 3D explorer in the ergonomic lounge chair (`z = 41.4`) facing a Giant 2:1 3D Screen and watch a real utility-based **Agentic AI algorithm** autonomously manage factories, stock market shocks, quantum drug discovery (Jensen Huang 2045–2046 outlook), and children's VR schooling.
  * **Temporal Oracle, Time-Warp Slider, Procedural Sound & Passport 2046:** Query the Golden Monolith (including a 20th-anniversary Easter Egg for `"2006"`/`"nuitinfo"`), scrub eras `2006 ↔ 2046`, jump/wave (`Space`), and export a custom Explorer Passport or UI-free 3D Photo PNG.
  * **Memory Restoration Challenges:** Future exhibits (`2027–2046`) start as fading wireframe holograms and illuminate in full PBR + Anime.js v4 energy when restored.
  * **Live Ephemeral Exhibition (`Exposition Éphémère`):** Visitors submit their own `2027–2046` inventions via an accessible Material 3 `<dialog>` and spawn a live 3D hologram in the Rotunda.
  * **MÉMO-20 Guided Tour:** Camera-tracked tour with optional Web Speech API narration in French, English, and Arabic.
* **Drop-in Co-Op Multiplayer (`Escouade CHRONOS 2046`):**
  * **Cloudflare Workers + Durable Objects WebSockets:** Real-time edge WebSocket Hibernation server (`worker/multiplayer.ts`, max `8` explorers/room with `PUBLIC` shard overflow) paired with automatic local `BroadcastChannel` multi-tab fallback.
  * **Shared 3D/2D Museum & Tactical Pings:** See teammates in custom suit colors with `4:1` floating callsigns, coordinate via auto-translated `FR / EN / AR` tactical pings and glowing 3D floor beacons, track friends on the Mini-Map, and share `8/8` memory restorations + live Ephemeral Holograms.
  * **Co-Op 5-Défis Bridge:** Live Portal Squad Bar + real-time Team Leaderboard (`Synchronisation Quantique 2046` mini-game included in every open portal slot) via optional `props.multiplayer`.
* **Google Material 3 (`M3`) + Accessibility (`WCAG AA/AAA`):**
  * **Dual Mode (`3D` ↔ `2D`):** Instant switch to a full WCAG-compliant 2D Accessible Gallery and chronological Timeline (`/timeline`).
  * **Trilingual & RTL:** Instant switching between `/fr`, `/en`, and `/ar` (`dir="rtl"` with `IBM Plex Sans Arabic`).
  * **Adaptive Controls:** PC (`WASD` + French AZERTY `ZQSD` + Arrow keys + Mouse drag + `E`/`G`/`M`) and Mobile/Tablet (Multi-touch Virtual Joystick + toggleable D-Pad + M3 Action FABs).
  * **A11y Popover:** Dark/Light themes, High-Contrast AAA mode, Text Scaling (`100% / 115% / 130%`), Dyslexia Spacing, and Ambient Motion Pause.
* **Open Plug-and-Play Architecture for 5 Défis:** Drop any new challenge folder into `src/defis/` with zero changes to core files.

---

## Architecture Overview

```mermaid
flowchart TD
    Visitor["Visitor (PC / Tablet / Mobile)"] --> AppRouter["Next.js 16 App Router (/[locale]/...)"]
    AppRouter --> I18n["i18n (FR / EN / AR + RTL)"]
    AppRouter --> M3["Google Material 3 + A11y"]
    AppRouter --> Shell["Museum Shell (3D / 2D)"]
    AppRouter --> DefiHost["Isolated Défi Host (/[locale]/defis/[slug])"]

    Shell --> Engine["Three.js + Anime.js v4 Engine"]
    Engine --> World["Rotunda + 4 Halls + 5 Portals + Ephemeral Bay"]
    Engine --> Player["Grounded 3D Character + Unified Input"]

    Plugins["src/defis/<slug>/ (Drop-in Challenges)"] --> Sync["scripts/sync-defis.mjs"]
    Sync --> Registry["src/defis/registry.generated.ts"]
    Registry --> World
    Registry --> DefiHost
```

---

## Quick Start

```bash
pnpm install
pnpm run dev
```

Open **`http://localhost:3000/fr`** (or `/en`, `/ar`). `pnpm run dev` starts both Next.js and the zero-dependency LAN WebSocket Co-Op relay on port `3001`, and LAN IPs (`172.x` / `192.168.x`) are automatically allowed in `next.config.ts` so phones/tablets on Wi-Fi can join multiplayer right away!

---

## Plug-and-Play: Adding Any of the 5 Défis

Zero edits to core museum files are required:

1. Copy `src/defis/_template/` to `src/defis/my-defi/`.
2. Edit `src/defis/my-defi/manifest.ts`:
   * Set `slug`, `slot` (`1` to `5`), `status: 'active'`, `title`, `subtitle`, `portalColor`, and `renderMode` (`'embedded' | 'fullscreen' | 'iframe'`).
3. Implement your React UI in `src/defis/my-defi/index.tsx` — **or** place a static standalone build in `public/defis/my-defi/index.html` and set `renderMode: 'iframe'` + `iframeSrc: '/defis/my-defi/index.html'`.
4. Run `pnpm run sync:defis` (runs automatically before `dev` and `build`). The challenge automatically gets a glowing 3D portal in the Rotunda, a card in `/[locale]/defis`, and a static route at `/[locale]/defis/my-defi`.

---

## Verification & Cloudflare Deployment

```bash
# 1. Sync défis & verify TypeScript + production static export (./out)
pnpm run sync:defis
pnpm run typecheck
pnpm run build

# 2. Preview locally with Cloudflare Wrangler
pnpm run preview

# 3. Deploy live to Cloudflare
npx wrangler login
pnpm run deploy
# Or via Cloudflare Pages:
pnpm run pages:deploy
```

---

## Git & Versioning Workflow

This repository follows **Conventional Commits** and semantic release tags starting from **`v1.0.0`**:

```bash
pnpm run typecheck && pnpm run build
git add <changed-files>
git commit -m "feat(defis): integrate challenge #1"
git push origin main --tags
```

See [AGENTS.md](./AGENTS.md) for the complete architecture reference and invariants.

---

## Open-Source Licenses

Released under the [MIT License](./LICENSE).

| Resource | License |
| :--- | :--- |
| CHRONOS 2046 Source Code | `MIT` |
| Next.js, React, Three.js, Anime.js v4, Tailwind CSS v4 | `MIT` |
| Material Symbols & M3 Spec | `Apache 2.0` |
| Google Draco WASM Decoder (`public/draco/`) | `Apache 2.0` |
| Plus Jakarta Sans, Roboto, IBM Plex Sans Arabic | `SIL OFL 1.1` |
| Procedural 3D Geometries, Textures & Signage | 100% Procedural (`MIT`) |
| `jwst.glb`, `apollo-lunar.glb`, `solar-sail.glb` — [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources) | `Public Domain (NASA)` |
| `robot-expressive.glb` — [Tomás Laulhé & Don McCurdy / Three.js](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/RobotExpressive) | `CC0 1.0 Universal` |
| `iridescence-suzanne.glb` — [UX3D / KhronosGroup glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/IridescenceSuzanne) | `CC0 1.0 Universal` |
