# CHRONOS 2046 — Le Musée des Réussites de l'Humanité

> **La Nuit de l'Info 2026 (20e édition)** • Interactive 3D & Accessible 2D Museum (`2006–2046`)  
> Built with **Next.js 16**, **React 19**, **TypeScript**, **Three.js**, **Anime.js v4**, **Google Material 3 (M3)**, **FR / EN / AR (RTL)**, and **Cloudflare Workers Static Assets**.

---

## Vision & Features

Triggered by an accidental prompt into an obscure AI that projected you into `2046` and snapped back to `2026`, **CHRONOS 2046** lets visitors explore an interactive museum before memories of the future fade away:

* **Anti-Distortion Expanded 3D Museum (`Three.js` + `Anime.js v4` + Open-Source `.glb`):**
  * **Spacious Architecture & Animated Hall Doors:** Grand `18.6m` Rotunda opening onto 4 wide `12.2×29.8m` Pavilion Halls with frosted-glass sliding airlock doors (`auto` walk/push-to-open or `button` `[E]` toggle in **Settings → Controls**).
  * **Physics, 4 Explorer Archetypes & Sit/Stand Animations (`Chrono`, `Nova`, `Titan`, `Echo`):** Velocity inertia, smooth sliding collisions around pedestals/bulkheads/closed doors, parabolic gravity jumps (`Space`), door-opening push/wave animations, smooth `sitBlend` sit/stand animations on all 4 archetypes, and grounded `y = 0` kinematics.
  * **4-Stage Story Quest (`Histoire 2046` — Solo & Squad):** Built-in collapsible `StoryQuestHUD` tracking 4 narrative stages (*Future Memories*, *5 Atari Prototypes*, *Oracle & Ephemeral Wing*, *AI & 3D TV Finale*) with 1-click navigation and celebratory completion burst.
  * **Low-End PC, Mobile & Tablet Optimizations:** Shared exhibit plinth geometries (`sharedPlinthAssets`), hardware-aware `'eco'` auto-detection (`deviceMemory <= 4` / `cores <= 4`), `512×512` shadows, `preserveDrawingBuffer: false`, background-tab `rAF` pause, and automatic FPS adaptive step-down after 45 slow frames.
  * **Verified Open-Source 3D Models (`Public Domain` / `CC0`):** Loads normalized offline `.glb` artifacts (`JWST`, `Apollo Lunar Module`, `Solar Sail`, rigged animated `RobotExpressive`, `Iridescence Suzanne`) with self-hosted Google Draco WASM decoding (`public/draco/`) alongside procedural sculptures — every source & license credited on `/[locale]/credits`.
  * **Multi-Modal Navigation:** `WASD` / AZERTY `ZQSD` / Arrows, **Click/Tap-to-Walk** on the 3D floor with animated destination beacon, **Mouse-Wheel Zoom**, **Quick-Jump Hall Pills** (`1`–`5`), interactive Mini-Map, and responsive landscape Touch HUD.
  * **Smart Mobile & Tablet Orientation Card:** Automatically prompts portrait mobile/tablet visitors to rotate horizontally for the best 3D/2D experience and disappears the instant the device rotates to landscape.
  * **4 Thematic Halls (`2006–2046`):** *Climat, Énergie & Espace* (Orbital Solar, Fusion, Lunar Mining), *Santé & Biotechs 2046* (Personalized DNA Medicine & BCI), *IA Agentique & Quantique*, and *Éducation VR, Robots & 20 ans de Nuit de l'Info* (Tracey Follows VR/AR Learning & Humanoids).
  * **Dynamic Solo/Squad 3D AI & Quantum Command Lounge (`Salon IA & TV 3D`):** Shows **1 centered chair** in Solo mode and dynamically spawns **2–8 theater chairs** matching the live Squad size facing the Giant 2:1 3D Screen, powered by a real utility-based **Agentic AI algorithm** (factories, markets, quantum drug discovery, VR schooling).
  * **Temporal Oracle, Time-Warp Slider, Procedural Sound & Passport 2046:** Query the Golden Monolith (including a 20th-anniversary Easter Egg for `"2006"`/`"nuitinfo"`), scrub eras `2006 ↔ 2046`, jump/wave (`Space`), and export a custom Explorer Passport or UI-free 3D Photo PNG.
  * **Memory Restoration Challenges:** Future exhibits (`2027–2046`) start as fading wireframe holograms and illuminate in full PBR + Anime.js v4 energy when restored.
  * **Live Ephemeral Exhibition (`Exposition Éphémère`):** Visitors submit their own `2027–2046` inventions via an accessible Material 3 `<dialog>` and spawn a live 3D hologram in the Rotunda.
  * **MÉMO-20 Guided Tour:** Camera-tracked tour with optional Web Speech API narration in French, English, and Arabic.
* **Drop-in Co-Op Multiplayer (`Escouade CHRONOS 2046`):**
  * **Cloudflare Workers + Durable Objects WebSockets:** Real-time edge WebSocket Hibernation server (`worker/multiplayer.ts`, max `8` explorers/room with `PUBLIC` shard overflow) paired with automatic local `BroadcastChannel` multi-tab fallback.
  * **Shared 3D/2D Museum & Tactical Pings:** See teammates in custom suit colors with `4:1` floating callsigns, coordinate via auto-translated `FR / EN / AR` tactical pings and glowing 3D floor beacons, track friends on the Mini-Map, and share `8/8` memory restorations + live Ephemeral Holograms.
  * **Co-Op 5-Atari Arcade Bridge:** Live Squad Bar, Team Leaderboard, and two-way `postMessage` bridge (`chronos:squad_state`, `chronos:defi_score`, `chronos:defi_event`, `chronos:open_tour`, `chronos:open_exhibit`) across all 5 3D Atari cabinets.
* **Google Material 3 (`M3`) + Accessibility (`WCAG AA/AAA`):**
  * **Dual Mode (`3D` ↔ `2D`):** Instant switch to a full WCAG-compliant 2D Accessible Gallery and chronological Timeline (`/timeline`).
  * **Trilingual & RTL:** Instant switching between `/fr`, `/en`, and `/ar` (`dir="rtl"` with `IBM Plex Sans Arabic`).
  * **Adaptive Controls:** PC (`WASD` + French AZERTY `ZQSD` + Arrow keys + Mouse drag + `E`/`G`/`M`) and Mobile/Tablet (Multi-touch Virtual Joystick + toggleable D-Pad + M3 Action FABs).
  * **A11y Popover:** Dark/Light themes, High-Contrast AAA mode, Text Scaling (`100% / 115% / 130%`), Dyslexia Spacing, and Ambient Motion Pause.
* **5 Pre-Wired Atari Arcade Cabinets (API + Iframe Architecture):** Live Vercel/Render team projects open inside the responsive `AtariArcadeModal` CRT `<iframe>` on PC, Tablet, and Mobile (`100vw × 100dvh` mobile/tablet, single-row header, Full CRT toggle) and can be updated dynamically via `/api/arcade` (`GET`/`POST`/`DELETE`) with zero rebuilds.

---

## Pre-Wired 5 Atari Arcade Cabinets

| Slot | Title | Host |
| :--- | :--- | :--- |
| `#1` | Casse-Site : Dino Breaker | `https://lemons-casse-site.vercel.app` |
| `#2` | ChronoMuseum 2006–2046 : Cyber Escape | `https://cryptography-cyber.vercel.app/cyber-escape-challenge` |
| `#3` | Le Musée Mystique — Génie Citron 3D | `https://museum-genie.vercel.app` |
| `#4` | Dédale du Musée 2046 | `https://dedale-du-musee-2046.vercel.app` |
| `#5` | Terminal IA & Serveur MCP (`IA qu'à demander`) | `https://musee-mcp.onrender.com` |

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
    Engine --> World["Rotunda + 4 Halls + 5 Atari Cabinets + Dynamic TV Lounge"]
    Engine --> Player["Grounded 3D Character + Sit/Stand + Unified Input"]

    External["5 Live Vercel/Render Challenges"] -->|"chronos-bridge.js + /chronos-arcade.json"| ArcadeAPI["/api/arcade (Cloudflare DO / Dev Relay)"]
    ArcadeAPI --> World
    ArcadeAPI --> DefiHost
```

---

## Quick Start

```bash
pnpm install
pnpm run dev
```

Open **`http://localhost:3000/fr`** (or `/en`, `/ar`). `pnpm run dev` starts both Next.js and the zero-dependency LAN WebSocket + `/api/arcade` relay on port `3001`, and LAN IPs (`172.x` / `192.168.x`) are automatically allowed in `next.config.ts`.

---

## Linking or Updating Any of the 5 Atari Cabinets (API + Iframe)

Zero edits to core museum code are required:

1. Add `vercel.json` (`Content-Security-Policy: frame-ancestors ...`), `public/chronos-arcade.json`, and `public/chronos-bridge.js` to the external project using [`docs/CHRONOS_ATARI_FRIEND_INTEGRATION.md`](./docs/CHRONOS_ATARI_FRIEND_INTEGRATION.md).
2. Either paste the live URL directly into any Atari cabinet's **URL Vercel** panel (`POST /api/arcade`), or update the default entry in [`src/arcade/registry.ts`](./src/arcade/registry.ts).
3. The cabinet's 3D CRT screen, 4:1 marquee, responsive modal `<iframe>`, and Co-Op Squad Leaderboard update automatically.

---

## Verification & Cloudflare Deployment

```bash
# 1. Verify TypeScript + production static export (./out)
pnpm run typecheck
pnpm run build

# 2. Preview locally with Cloudflare Wrangler
pnpm run preview

# 3. Deploy live to Cloudflare Workers (Static Assets + Durable Objects)
npx wrangler login
pnpm run deploy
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
