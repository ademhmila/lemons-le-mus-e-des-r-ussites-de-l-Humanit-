# Task 02 — 3D Atari Arcade Cabinets in Museum Rotunda

## Goal
Replace the 5 glowing torus portals in the 3D Rotunda with authentic retro-futuristic **Atari Arcade Cabinets** (`Cabinet`, tilted glowing CRT screen, illuminated 4:1 marquee header, joystick + arcade buttons, neon trim, grounded at `y = 0`).

## Deliverables
- [x] Update `src/engine/builder/MuseumArchitecture.ts` (`buildDefiPortals` -> `buildAtariCabinets`) so slots 1..5 render as 3D Atari arcade machines facing inward toward the Rotunda center.
- [x] Add live CRT preview canvas texture (`createAtariCRTTexture` in `src/engine/ProceduralMaterials.ts`) displaying slot number, game title, online/ready status, and top squad score.
- [x] Expose `updateArcadeCabinets(slots, scoresBySlug)` in `src/engine/MuseumBuilder.ts` & `src/engine/MuseumEngine.ts` so the 3D cabinets dynamically refresh their marquee/CRT screens when `/api/arcade` loads or a friend updates a Vercel URL!
- [x] Keep `colliders`, `interactableMeshes`, and `4:1` signage invariants intact + track all geometries/materials/textures in `disposables`.

## Verification
- Clicking/tapping any cabinet or pressing `E` near it triggers `onActivateTarget` with `{ kind: 'portal', slug: 'arcade-N', ... }`.
- Responsive raycasting & circle collision work on PC, Tablet, and Mobile.
