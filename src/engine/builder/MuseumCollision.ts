import type { HallId } from '@/data/types';
import type { ColliderCircle, HallDoorEntry } from './types';

interface CorridorAxisSpec {
  axis: 'x' | 'z';
  sign: 1 | -1;
}

interface WalkableBoundsSpec {
  rotundaMaxR: number;
  corridorHalfWidth: number;
  entryHalfWidth: number;
  minAlong: number;
  maxAlong: number;
}

const CORRIDOR_AXES: readonly CorridorAxisSpec[] = [
  { axis: 'z', sign: -1 }, // North (Climate)
  { axis: 'z', sign: 1 },  // South (Tech)
  { axis: 'x', sign: 1 },  // East (Health)
  { axis: 'x', sign: -1 }, // West (Insolite)
];

const PLAYER_BOUNDS: WalkableBoundsSpec = {
  rotundaMaxR: 16.8,
  corridorHalfWidth: 5.05,
  entryHalfWidth: 5.65,
  minAlong: 15.5,
  maxAlong: 45.0,
};

const CAMERA_BOUNDS: WalkableBoundsSpec = {
  rotundaMaxR: 17.6,
  corridorHalfWidth: 5.35,
  entryHalfWidth: 6.0,
  minAlong: 15.0,
  maxAlong: 45.6,
};

/** Clamps a 2D coordinate into the circular rotunda or one of the 4 cardinal pavilion halls. */
function clampPointToBounds(x: number, z: number, bounds: WalkableBoundsSpec): [number, number] {
  const r = Math.hypot(x, z);
  if (r <= bounds.rotundaMaxR) return [x, z];

  for (const { axis, sign } of CORRIDOR_AXES) {
    const along = (axis === 'z' ? z : x) * sign;
    const perp = axis === 'z' ? x : z;
    if (Math.abs(perp) <= bounds.corridorHalfWidth && along >= bounds.minAlong && along <= bounds.maxAlong) {
      return [x, z];
    }
  }

  for (const { axis, sign } of CORRIDOR_AXES) {
    const along = (axis === 'z' ? z : x) * sign;
    const perp = axis === 'z' ? x : z;
    if (Math.abs(perp) <= bounds.entryHalfWidth && along > bounds.minAlong) {
      const clampedPerp = Math.max(-bounds.corridorHalfWidth, Math.min(bounds.corridorHalfWidth, perp));
      const clampedAlong = Math.min(bounds.maxAlong, along) * sign;
      return axis === 'z' ? [clampedPerp, clampedAlong] : [clampedAlong, clampedPerp];
    }
  }

  const scale = bounds.rotundaMaxR / Math.max(r, 0.001);
  return [x * scale, z * scale];
}

/** Enforces cylindrical obstacle colliders, hall bulkhead/door airlocks, and walkable room boundaries. */
export function clampPlayerPosition(
  x: number,
  z: number,
  colliders: readonly ColliderCircle[],
  doors: readonly HallDoorEntry[],
  seatedMode: boolean,
): [number, number] {
  let nx = x;
  let nz = z;

  for (const c of colliders) {
    if (seatedMode && c.id?.startsWith('command-chair')) continue;
    const dx = nx - c.x;
    const dz = nz - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist < c.r) {
      const ang = dist > 0.0001 ? Math.atan2(dz, dx) : 0;
      nx = c.x + Math.cos(ang) * c.r;
      nz = c.z + Math.sin(ang) * c.r;
    }
  }

  // Side bulkheads & closed sliding glass doors at along = 17.8m
  for (const d of doors) {
    const along = d.axis === 'z' ? nz * d.sign : nx * d.sign;
    const perp = d.axis === 'z' ? nx : nz;
    const inBulkhead = Math.abs(perp) >= 2.55 && Math.abs(perp) <= 5.6 && along >= 17.15 && along <= 18.45;
    const blockedByDoor = d.openProgress < 0.72 && Math.abs(perp) < 2.55 && along >= 17.28 && along <= 18.32;
    if (inBulkhead || blockedByDoor) {
      const clampedAlong = (along < 17.8 ? 17.12 : 18.48) * d.sign;
      if (d.axis === 'z') nz = clampedAlong;
      else nx = clampedAlong;
    }
  }

  return clampPointToBounds(nx, nz, PLAYER_BOUNDS);
}

/**
 * Smooth sliding physics resolution: projects colliding normal component out of velocity
 * so momentum carries cleanly around pedestals, monoliths, doors, and hall walls.
 */
export function resolvePlayerMovement(
  nextX: number,
  nextZ: number,
  vx: number,
  vz: number,
  colliders: readonly ColliderCircle[],
  doors: readonly HallDoorEntry[],
  seatedMode: boolean,
): { x: number; z: number; vx: number; vz: number } {
  let rvx = vx;
  let rvz = vz;

  for (const c of colliders) {
    if (seatedMode && c.id?.startsWith('command-chair')) continue;
    const dx = nextX - c.x;
    const dz = nextZ - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist < c.r && dist > 0.0001) {
      const nx = dx / dist;
      const nz = dz / dist;
      const vn = rvx * nx + rvz * nz;
      if (vn < 0) {
        rvx -= vn * nx;
        rvz -= vn * nz;
      }
    }
  }

  const [cx, cz] = clampPlayerPosition(nextX, nextZ, colliders, doors, seatedMode);
  if (Math.abs(cx - nextX) > 0.001) rvx *= 0.2;
  if (Math.abs(cz - nextZ) > 0.001) rvz *= 0.2;
  return { x: cx, z: cz, vx: rvx, vz: rvz };
}

/** Clamps the orbit camera slightly outside player bounds so walls never clip the viewport. */
export function clampCameraPosition(cx: number, cz: number): [number, number] {
  return clampPointToBounds(cx, cz, CAMERA_BOUNDS);
}

/** Returns which museum hall or rotunda zone contains world coordinate `(x, z)`. */
export function detectMuseumZone(x: number, z: number): HallId | 'rotunda' {
  if (z < -17.8 && Math.abs(x) < 6.5) return 'climate';
  if (z > 17.8 && Math.abs(x) < 6.5) return 'tech';
  if (x > 17.8 && Math.abs(z) < 6.5) return 'health';
  if (x < -17.8 && Math.abs(z) < 6.5) return 'insolite';
  return 'rotunda';
}
