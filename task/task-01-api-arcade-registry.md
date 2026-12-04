# Task 01 — Replace Local Plugins with Live `/api/arcade` Registry

## Goal
Eliminate the local `src/defis/_template` + `defi-1..5` + `scripts/sync-defis.mjs` build-time plugin system and replace it with a lightweight runtime **API + Iframe Arcade Registry** (`src/arcade/` + Cloudflare Worker `/api/arcade` + local dev relay `/api/arcade`).

## Deliverables
- [x] `src/arcade/types.ts` — `LocalizedText`, `ArcadeSlotConfig` (`slot 1..5`, `vercelUrl`, `accentColor`, `controlsHint`, `entryPath`), `ArcadeBridgePayload`.
- [x] `src/arcade/registry.ts` — `ARCADE_DEFAULT_SLOTS` (5 Atari slots), `getArcadeApiUrl()`, `fetchArcadeSlots()`, `registerArcadeSlot()` (auto-discovers `/chronos-arcade.json`), `clearArcadeSlot()`.
- [x] `worker/multiplayer.ts` + `wrangler.jsonc` — Add `/api/arcade` (`GET`, `POST`, `DELETE`) backed by SQLite Durable Object (`__ARCADE_REGISTRY__`) + `run_worker_first: ["/api/ws*", "/api/rooms*", "/api/arcade*"]`.
- [x] `scripts/dev-ws-relay.mjs` — Mirror `/api/arcade` (`GET`, `POST`, `DELETE`) on port `3001` for `pnpm run dev` & LAN testing.
- [x] Update `src/data/types.ts` & `src/engine/AgenticLifeSimulator.ts` to import `LocalizedText` from `@/arcade/types`.
- [x] Remove legacy `src/defis/` plugin scaffolding and `scripts/sync-defis.mjs` (`package.json` `sync:defis`, `predev`, `prebuild`).

## Verification
- `pnpm run typecheck` passes with zero references to `registry.generated` or `src/defis/`.
