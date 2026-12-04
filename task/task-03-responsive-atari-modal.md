# Task 03 — Responsive Atari CRT Modal & Live URL Manager (PC / Mobile / Tablet)

## Goal
Deliver a fully responsive **Atari Arcade Cabinet Overlay** (`<dialog>.showModal()`) so visitors can play teammates' Vercel games right inside the 3D/2D museum on Desktop, Tablet, and Mobile (portrait & landscape), with zero code edits required when plugging in Vercel links.

## Deliverables
- [x] `src/components/arcade/AtariArcadeModal.tsx`:
  - Responsive CRT bezel & viewport (`w-full`, `h-dvh` adaptive on mobile/tablet, crisp `16:10` / flex cabinet frame on desktop).
  - Loads `<iframe src="<vercelUrl><entryPath>?locale=...&theme=..." />` when configured, OR displays a sleek **"Insert Cartridge / Connect Vercel URL"** setup card where anyone can paste a `https://...vercel.app` link and click **Connect** (`POST /api/arcade`).
  - Two-way `postMessage` bridge matching `docs/CHRONOS_ATARI_FRIEND_INTEGRATION.md` (`chronos:squad_state`, `chronos:defi_score`, `chronos:defi_event`, `chronos:arcade_exit`).
  - Collapsible/responsive **Co-Op Squad Bar + Live Leaderboard** + Invite Squad ping button.
- [x] Update `src/components/museum/MuseumExperience.tsx`, `MiniMapDialog.tsx`, `MuseumGallery2D.tsx` to open `AtariArcadeModal` directly (and keep `/[locale]/defis` + `/[locale]/defis/[slug]` working with the new `ArcadeHost` for direct URLs / accessibility).
- [x] Update `src/i18n/dictionaries/{fr,en,ar}.ts` & `src/i18n/types.ts` with Atari Arcade copy.

## Verification
- Responsive layout fits `375x667` mobile portrait, `844x390` mobile landscape, `1024x768` tablet, and `1440x900` desktop without overflow.
- RTL (`ar`) mirrors headers cleanly while keeping iframe & touch controls safe.
