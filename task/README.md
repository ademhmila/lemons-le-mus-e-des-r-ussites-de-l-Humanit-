# CHRONOS 2046 — `/goal` Task Roadmap (API & Iframe Atari Arcade)

> **Purpose:** Token-efficient modular task tracker. Each file holds exact scope, files touched, and verification criteria so any `/goal` or follow-up session can resume with minimal context reads.

## Why We Switched from Local Plugins (`src/defis/`) to API + Iframe Atari Arcade
- **Reason:** Hackathon time constraints (*La Nuit de l'Info 2026*) — integrating 5 teammates' projects via local React/folder plugins requires copying code, resolving dependency conflicts, and rebuilding the museum for every update.
- **Solution:** Replace local drop-in plugins with **5 3D Atari Arcade Cabinets** powered by a live `/api/arcade` registry (`Cloudflare Workers` + `dev-ws-relay`) + responsive `<iframe>` + `postMessage` bridge (`docs/CHRONOS_ATARI_FRIEND_INTEGRATION.md`).

## Task Index

| Task | File | Scope | Status |
| :--- | :--- | :--- | :--- |
| **Task 01** | [task-01-api-arcade-registry.md](./task-01-api-arcade-registry.md) | Remove old `src/defis/` plugin system & `sync:defis`; add `src/arcade/` + `/api/arcade` endpoints in `worker/multiplayer.ts` & `scripts/dev-ws-relay.mjs`. | `done` |
| **Task 02** | [task-02-3d-atari-cabinets.md](./task-02-3d-atari-cabinets.md) | Replace 3D Rotunda portals with 5 **Atari Arcade Cabinets** (`Cabinet + CRT Screen + Marquee + Joystick/Buttons`) and live score/status textures. | `done` |
| **Task 03** | [task-03-responsive-atari-modal.md](./task-03-responsive-atari-modal.md) | Build responsive `AtariArcadeModal` (PC / Tablet / Mobile) with CRT bezel, `<iframe>` loader, `postMessage` bridge, Squad Leaderboard, and live Vercel URL configurator. | `done` |
| **Task 04** | [task-04-verify-and-commit.md](./task-04-verify-and-commit.md) | Run `typecheck`, `build`, inspect static `./out`, update `AGENTS.md`/`README.md`, and create Conventional Commit documenting the time-boxed switch. | `done` |

## Token-Saving `/goal` Workflow
When resuming with `/goal` later (for connecting live Vercel URLs, tweaking cabinet visuals, or polishing):
1. Read only `task/README.md` + the specific `task-XX-*.md` file you need.
2. Check only the files listed in that task's **Files** section.
3. Verify with `pnpm run typecheck && pnpm run build` and mark the task `[x]`.
