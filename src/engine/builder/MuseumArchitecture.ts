import * as THREE from 'three';
import { HALLS } from '@/data/halls';
import { ARCADE_DEFAULT_SLOTS } from '@/arcade/registry';
import type { Locale } from '@/i18n/config';
import type { InteractableTarget } from '../types';
import {
  createAtariCRTTexture,
  createFloorTileTexture,
  createGiantTVTexture,
  createRotundaCompassTexture,
  createSignTexture,
} from '../ProceduralMaterials';
import { createSharedDoorAssets, type DoorSystem } from './DoorSystem';
import {
  EPHEMERAL_KIOSK_SUBTITLE,
  EPHEMERAL_KIOSK_TITLE,
  LOUNGE_LABELS,
  MONOLITH_LABELS,
  getLoungeSeatLayout,
  type ArchitectureMaterials,
  type ColliderCircle,
  type Disposable,
  type HallSignEntry,
  type LoungeChairEntry,
  type PortalEntry,
} from './types';

export interface ArchitectureBuildContext {
  root: THREE.Group;
  interactableMeshes: THREE.Object3D[];
  floorMeshes: THREE.Object3D[];
  colliders: ColliderCircle[];
  targets: InteractableTarget[];
  disposables: Disposable[];
  doorSystem: DoorSystem;
}

const HALL_ROTATION_Y: Record<'south' | 'east' | 'north' | 'west', number> = {
  south: 0,
  east: Math.PI / 2,
  north: Math.PI,
  west: -Math.PI / 2,
};

/** Builds shared floor, wall, pillar, and compass materials for the museum shell. */
export function createArchitectureMaterials(
  theme: 'dark' | 'light',
  disposables: Disposable[],
): ArchitectureMaterials {
  const floorTexture = createFloorTileTexture(theme);
  const compassTexture = createRotundaCompassTexture(theme);

  const floorMaterial = new THREE.MeshStandardMaterial({
    map: floorTexture,
    roughness: 0.72,
    metalness: 0.08,
  });

  const wallMaterial = new THREE.MeshStandardMaterial({
    color: theme === 'dark' ? 0x161d36 : 0xe8ecf8,
    roughness: 0.8,
    metalness: 0.05,
  });

  const pillarMaterial = new THREE.MeshStandardMaterial({
    color: theme === 'dark' ? 0x222c4f : 0xcbd4ee,
    roughness: 0.55,
    metalness: 0.18,
  });

  const compassMaterial = new THREE.MeshBasicMaterial({
    map: compassTexture,
    transparent: true,
    depthWrite: false,
  });

  disposables.push(
    floorTexture,
    compassTexture,
    floorMaterial,
    wallMaterial,
    pillarMaterial,
    compassMaterial,
  );

  return {
    floorTexture,
    compassTexture,
    floorMaterial,
    wallMaterial,
    pillarMaterial,
    compassMaterial,
  };
}

/** Builds the 18.6m Grand Rotunda dome, 4 cardinal pavilion halls, signage, and airlock doors. */
export function buildRotundaAndHalls(
  ctx: ArchitectureBuildContext,
  materials: ArchitectureMaterials,
  locale: Locale,
  theme: 'dark' | 'light',
): { auroraRing: THREE.Mesh; hallSigns: HallSignEntry[] } {
  const { root, floorMeshes, colliders, disposables, doorSystem } = ctx;
  const deg = (d: number) => (d * Math.PI) / 180;

  // Grand Rotunda (18.6m radius, 10.2m ceiling rim, 14.5m apex crown)
  const rotundaFloorGeo = new THREE.CylinderGeometry(18.6, 18.6, 0.2, 72);
  const rotundaFloor = new THREE.Mesh(rotundaFloorGeo, materials.floorMaterial);
  rotundaFloor.position.y = -0.1;
  rotundaFloor.receiveShadow = true;
  root.add(rotundaFloor);
  floorMeshes.push(rotundaFloor);
  disposables.push(rotundaFloorGeo);

  const baseCoveGeo = new THREE.TorusGeometry(18.0, 0.055, 8, 72);
  baseCoveGeo.rotateX(Math.PI / 2);
  const baseCoveMat = new THREE.MeshBasicMaterial({
    color: theme === 'dark' ? 0x58e6d3 : 0x2e43c4,
    transparent: true,
    opacity: theme === 'dark' ? 0.48 : 0.28,
  });
  const baseCove = new THREE.Mesh(baseCoveGeo, baseCoveMat);
  baseCove.position.y = 0.05;
  root.add(baseCove);
  disposables.push(baseCoveGeo, baseCoveMat);

  const compassGeo = new THREE.CircleGeometry(15.2, 64);
  compassGeo.rotateX(-Math.PI / 2);
  const compassMesh = new THREE.Mesh(compassGeo, materials.compassMaterial);
  compassMesh.position.y = 0.015;
  root.add(compassMesh);
  disposables.push(compassGeo);

  const bayWallMat = new THREE.MeshStandardMaterial({
    color: theme === 'dark' ? 0x141b33 : 0xe4e8f6,
    roughness: 0.8,
    metalness: 0.06,
    side: THREE.BackSide,
  });
  disposables.push(bayWallMat);

  const bayArcLen = deg(50);
  for (const startDeg of [20, 110, 200, 290]) {
    const arcGeo = new THREE.CylinderGeometry(18.4, 18.4, 10.2, 24, 1, true, deg(startDeg), bayArcLen);
    const arcMesh = new THREE.Mesh(arcGeo, bayWallMat);
    arcMesh.position.y = 5.1;
    root.add(arcMesh);
    disposables.push(arcGeo);
  }

  const ringGeo = new THREE.TorusGeometry(18.3, 0.34, 12, 72);
  ringGeo.rotateX(Math.PI / 2);
  const domeRing = new THREE.Mesh(ringGeo, materials.pillarMaterial);
  domeRing.position.y = 10.2;
  root.add(domeRing);
  disposables.push(ringGeo);

  // Aurora evolution ring in dome (intensifies from 0 -> 100% restored)
  const auroraGeo = new THREE.TorusGeometry(14.8, 0.16, 12, 72);
  auroraGeo.rotateX(Math.PI / 2);
  const auroraMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0.12,
  });
  const auroraRing = new THREE.Mesh(auroraGeo, auroraMat);
  auroraRing.position.y = 9.7;
  root.add(auroraRing);
  disposables.push(auroraGeo, auroraMat);

  const domeRibGeo = new THREE.TorusGeometry(18.3, 0.09, 8, 48, Math.PI);
  const domeCrownGeo = new THREE.TorusGeometry(4.2, 0.13, 10, 36);
  domeCrownGeo.rotateX(Math.PI / 2);
  const latticeMat = new THREE.MeshStandardMaterial({
    color: theme === 'dark' ? 0x2a3663 : 0xb5c2ea,
    emissive: theme === 'dark' ? 0x1b2b6b : 0x4b6bfb,
    emissiveIntensity: theme === 'dark' ? 0.35 : 0.12,
    roughness: 0.4,
    metalness: 0.55,
  });
  disposables.push(domeRibGeo, domeCrownGeo, latticeMat);

  for (let i = 0; i < 4; i++) {
    const domeRib = new THREE.Mesh(domeRibGeo, latticeMat);
    domeRib.position.y = 10.2;
    domeRib.rotation.y = (i * Math.PI) / 4;
    root.add(domeRib);
  }
  const domeCrown = new THREE.Mesh(domeCrownGeo, latticeMat);
  domeCrown.position.y = 14.5;
  root.add(domeCrown);

  const pillarGeo = new THREE.CylinderGeometry(0.42, 0.5, 10.2, 16);
  disposables.push(pillarGeo);
  for (const aDeg of [24, 66, 114, 156, 204, 246, 294, 336]) {
    const a = deg(aDeg);
    const px = Math.sin(a) * 17.6;
    const pz = Math.cos(a) * 17.6;
    const pillar = new THREE.Mesh(pillarGeo, materials.pillarMaterial);
    pillar.position.set(px, 5.1, pz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    root.add(pillar);
    colliders.push({ x: px, z: pz, r: 0.88 });
  }

  // Spacious Pavilion Halls (12.0m outer / 10.2m clear walkable width, along 17.2..46.6)
  const hallFloorGeo = new THREE.BoxGeometry(12.2, 0.2, 29.8);
  const sideWallGeo = new THREE.BoxGeometry(0.5, 7.6, 29.8);
  const backWallGeo = new THREE.BoxGeometry(12.4, 7.6, 0.5);
  const ribGeo = new THREE.BoxGeometry(12.0, 0.3, 0.38);
  const pilasterGeo = new THREE.BoxGeometry(0.32, 7.3, 0.42);
  const runnerGeo = new THREE.PlaneGeometry(0.18, 27.6);
  runnerGeo.rotateX(-Math.PI / 2);
  const coveGeo = new THREE.BoxGeometry(0.16, 0.16, 28.4);
  const signPlaneGeo = new THREE.PlaneGeometry(4.8, 1.2); // Strict 4:1 ratio

  const bulkheadSideGeo = new THREE.BoxGeometry(3.0, 6.8, 0.55);
  const bulkheadTopGeo = new THREE.BoxGeometry(11.6, 2.4, 0.65);
  const trimPostGeo = new THREE.BoxGeometry(0.16, 4.4, 0.62);
  const bulkheadMat = new THREE.MeshStandardMaterial({
    color: theme === 'dark' ? 0x1b2442 : 0xc5d0eb,
    roughness: 0.42,
    metalness: 0.48,
  });

  disposables.push(
    hallFloorGeo,
    sideWallGeo,
    backWallGeo,
    ribGeo,
    pilasterGeo,
    runnerGeo,
    coveGeo,
    signPlaneGeo,
    bulkheadSideGeo,
    bulkheadTopGeo,
    trimPostGeo,
    bulkheadMat,
  );

  const sharedDoorAssets = createSharedDoorAssets(disposables);
  const hallSigns: HallSignEntry[] = [];

  for (const hall of HALLS) {
    const hallGroup = new THREE.Group();
    const accentMat = new THREE.MeshStandardMaterial({
      color: hall.color,
      emissive: hall.color,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    });
    const runnerMat = new THREE.MeshBasicMaterial({
      color: hall.color,
      transparent: true,
      opacity: theme === 'dark' ? 0.38 : 0.28,
      depthWrite: false,
    });
    disposables.push(accentMat, runnerMat);

    const floor = new THREE.Mesh(hallFloorGeo, materials.floorMaterial);
    floor.position.set(0, -0.1, 31.9);
    floor.receiveShadow = true;
    floorMeshes.push(floor);

    const leftWall = new THREE.Mesh(sideWallGeo, materials.wallMaterial);
    leftWall.position.set(-5.85, 3.8, 31.9);
    leftWall.receiveShadow = true;

    const rightWall = new THREE.Mesh(sideWallGeo, materials.wallMaterial);
    rightWall.position.set(5.85, 3.8, 31.9);
    rightWall.receiveShadow = true;

    const endWall = new THREE.Mesh(backWallGeo, materials.wallMaterial);
    endWall.position.set(0, 3.8, 46.6);
    endWall.receiveShadow = true;

    const coveL = new THREE.Mesh(coveGeo, accentMat);
    coveL.position.set(-5.5, 7.1, 31.9);
    const coveR = new THREE.Mesh(coveGeo, accentMat);
    coveR.position.set(5.5, 7.1, 31.9);

    const runnerL = new THREE.Mesh(runnerGeo, runnerMat);
    runnerL.position.set(-4.65, 0.017, 31.8);
    const runnerR = new THREE.Mesh(runnerGeo, runnerMat);
    runnerR.position.set(4.65, 0.017, 31.8);

    const hallLightFront = new THREE.PointLight(hall.color, theme === 'dark' ? 2.4 : 1.2, 28);
    hallLightFront.position.set(0, 6.2, 25.5);
    const hallLightBack = new THREE.PointLight(hall.color, theme === 'dark' ? 2.4 : 1.2, 28);
    hallLightBack.position.set(0, 6.2, 39.5);
    hallGroup.add(hallLightFront, hallLightBack);

    for (const zPos of [21.5, 27.5, 33.5, 39.5, 45.0]) {
      const rib = new THREE.Mesh(ribGeo, materials.pillarMaterial);
      rib.position.set(0, 7.45, zPos);
      const pilL = new THREE.Mesh(pilasterGeo, materials.pillarMaterial);
      pilL.position.set(-5.5, 3.65, zPos);
      const pilR = new THREE.Mesh(pilasterGeo, materials.pillarMaterial);
      pilR.position.set(5.5, 3.65, zPos);
      hallGroup.add(rib, pilL, pilR);
    }

    const bhLeft = new THREE.Mesh(bulkheadSideGeo, bulkheadMat);
    bhLeft.position.set(-4.2, 3.4, 17.8);
    const bhRight = new THREE.Mesh(bulkheadSideGeo, bulkheadMat);
    bhRight.position.set(4.2, 3.4, 17.8);
    const bhTop = new THREE.Mesh(bulkheadTopGeo, bulkheadMat);
    bhTop.position.set(0, 5.6, 17.8);
    const postL = new THREE.Mesh(trimPostGeo, accentMat);
    postL.position.set(-2.78, 2.2, 17.8);
    const postR = new THREE.Mesh(trimPostGeo, accentMat);
    postR.position.set(2.78, 2.2, 17.8);

    doorSystem.addHallDoor(
      hall,
      hallGroup,
      sharedDoorAssets,
      locale,
      ctx.interactableMeshes,
      ctx.targets,
      disposables,
    );

    const signTex = createSignTexture(
      hall.title[locale],
      hall.subtitle[locale],
      hall.color,
      locale,
      theme,
    );
    const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true });
    disposables.push(signTex, signMat);

    const signMesh = new THREE.Mesh(signPlaneGeo, signMat);
    signMesh.position.set(0, 5.65, 17.35);
    signMesh.rotation.y = Math.PI;

    hallSigns.push({ hall, signTexture: signTex });
    hallGroup.add(
      floor,
      leftWall,
      rightWall,
      endWall,
      coveL,
      coveR,
      runnerL,
      runnerR,
      bhLeft,
      bhRight,
      bhTop,
      postL,
      postR,
      signMesh,
    );

    hallGroup.rotation.y = HALL_ROTATION_Y[hall.direction];
    root.add(hallGroup);
  }

  return { auroraRing, hallSigns };
}

/** Builds the rotating Chronos Central Monolith Oracle at `(0, 0, 0)`. */
export function buildCentralMonolith(
  ctx: ArchitectureBuildContext,
  locale: Locale,
): THREE.Mesh[] {
  const { root, interactableMeshes, colliders, targets, disposables } = ctx;
  const group = new THREE.Group();
  const baseGeo = new THREE.CylinderGeometry(1.75, 1.95, 0.35, 32);
  const pillarGeo = new THREE.OctahedronGeometry(0.65, 1);
  const ringGeo1 = new THREE.TorusGeometry(1.35, 0.045, 12, 48);
  const ringGeo2 = new THREE.TorusGeometry(1.05, 0.035, 12, 48);
  const hitGeo = new THREE.CylinderGeometry(2.0, 2.0, 3.2, 16);

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e2647, roughness: 0.35, metalness: 0.5 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xf9ab00,
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.7,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x8fa8ff,
    emissive: 0x4b6bfb,
    emissiveIntensity: 0.8,
    roughness: 0.2,
    metalness: 0.8,
  });
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  disposables.push(baseGeo, pillarGeo, ringGeo1, ringGeo2, hitGeo, baseMat, coreMat, ringMat, hitMat);

  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.175;
  base.castShadow = true;
  base.receiveShadow = true;

  const core = new THREE.Mesh(pillarGeo, coreMat);
  core.position.y = 2.0;

  const ring1 = new THREE.Mesh(ringGeo1, ringMat);
  ring1.position.y = 2.0;
  const ring2 = new THREE.Mesh(ringGeo2, coreMat);
  ring2.position.y = 2.0;
  ring2.rotation.x = Math.PI / 3;

  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.y = 1.6;
  const target: InteractableTarget = {
    kind: 'monolith-oracle',
    id: 'monolith-oracle',
    label: MONOLITH_LABELS[locale],
    accentColor: '#FFD166',
    position: [0, 0, 0],
  };
  hitMesh.userData.target = target;

  group.add(base, core, ring1, ring2, hitMesh);
  root.add(group);
  interactableMeshes.push(hitMesh);
  targets.push(target);
  colliders.push({ x: 0, z: 0, r: 2.25 });

  return [ring1, ring2];
}

/** Builds the South Hall End Theater (`z = 39.4..46.15`) Giant 2:1 TV and pooled Solo/Squad Command Chairs. */
export function buildCommandLounge(
  ctx: ArchitectureBuildContext,
  locale: Locale,
  theme: 'dark' | 'light',
  tvHeadline: string,
  tvCredits: string,
  tvQuantumPct: number,
): { giantTVTex: THREE.CanvasTexture; loungeChairs: LoungeChairEntry[] } {
  const { root, interactableMeshes, colliders, targets, disposables } = ctx;
  const group = new THREE.Group();

  const tvFrameGeo = new THREE.BoxGeometry(7.6, 3.95, 0.22);
  const tvScreenGeo = new THREE.PlaneGeometry(7.2, 3.6); // Strict 2:1 ratio matching 1024x512
  const tvFrameMat = new THREE.MeshStandardMaterial({ color: 0x10152a, roughness: 0.3, metalness: 0.7 });
  const giantTVTex = createGiantTVTexture(locale, theme, tvHeadline, tvCredits, tvQuantumPct);
  const tvScreenMat = new THREE.MeshBasicMaterial({ map: giantTVTex });
  disposables.push(tvFrameGeo, tvScreenGeo, tvFrameMat, giantTVTex, tvScreenMat);

  const tvFrame = new THREE.Mesh(tvFrameGeo, tvFrameMat);
  tvFrame.position.set(0, 3.2, 46.15);

  const tvScreen = new THREE.Mesh(tvScreenGeo, tvScreenMat);
  tvScreen.position.set(0, 3.2, 46.02);
  tvScreen.rotation.y = Math.PI;

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x253054, roughness: 0.35, metalness: 0.65 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x3b4ec9, roughness: 0.55, metalness: 0.15 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0x53dbc9, emissive: 0x53dbc9, emissiveIntensity: 0.9 });
  const chairRingMat = new THREE.MeshBasicMaterial({
    color: 0x53dbc9,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const basePedGeo = new THREE.CylinderGeometry(0.45, 0.55, 0.36, 18);
  const seatGeo = new THREE.BoxGeometry(0.86, 0.14, 0.78);
  const backGeo = new THREE.BoxGeometry(0.84, 0.92, 0.14);
  const armGeo = new THREE.BoxGeometry(0.12, 0.28, 0.68);
  const ringGeo = new THREE.RingGeometry(0.82, 0.96, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const hitGeo = new THREE.CylinderGeometry(1.1, 1.1, 2.2, 10);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  disposables.push(
    metalMat,
    cushionMat,
    glowMat,
    chairRingMat,
    basePedGeo,
    seatGeo,
    backGeo,
    armGeo,
    ringGeo,
    hitGeo,
    hitMat,
  );

  group.add(tvFrame, tvScreen);

  const soloSlot = getLoungeSeatLayout(1)[0];
  const loungeChairs: LoungeChairEntry[] = [];

  for (let i = 0; i < 8; i++) {
    const chairGroup = new THREE.Group();
    const isPrimary = i === 0;
    chairGroup.position.set(soloSlot.x, 0, soloSlot.z);
    chairGroup.rotation.y = soloSlot.yaw;
    chairGroup.visible = isPrimary;

    const ped = new THREE.Mesh(basePedGeo, metalMat);
    ped.position.y = 0.18;
    const seat = new THREE.Mesh(seatGeo, cushionMat);
    seat.position.set(0, 0.43, 0);
    const backrest = new THREE.Mesh(backGeo, cushionMat);
    backrest.position.set(0, 0.88, -0.34);
    backrest.rotation.x = -0.14;
    const armL = new THREE.Mesh(armGeo, glowMat);
    armL.position.set(-0.46, 0.58, 0);
    const armR = new THREE.Mesh(armGeo, glowMat);
    armR.position.set(0.46, 0.58, 0);
    const chairRing = new THREE.Mesh(ringGeo, chairRingMat);
    chairRing.position.y = 0.018;

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = 1.1;

    const target: InteractableTarget & { kind: 'command-chair' } = {
      kind: 'command-chair',
      id: 'command-chair',
      label: LOUNGE_LABELS[locale],
      accentColor: '#53DBC9',
      position: isPrimary ? [soloSlot.x, 0, soloSlot.z] : [0, -999, 0],
    };
    hitMesh.userData.target = target;

    chairGroup.add(ped, seat, backrest, armL, armR, chairRing, hitMesh);
    group.add(chairGroup);

    const collider: ColliderCircle = {
      x: soloSlot.x,
      z: soloSlot.z,
      r: isPrimary ? 0.95 : 0,
      id: `command-chair-${i}`,
    };
    interactableMeshes.push(hitMesh);
    targets.push(target);
    colliders.push(collider);
    loungeChairs.push({ group: chairGroup, collider, target });
  }

  root.add(group);
  return { giantTVTex, loungeChairs };
}

/** Builds the 5 perimeter Défi Portal arches around the Rotunda. */
/**
 * Builds 5 grounded Retro-Futuristic Atari Arcade Cabinets at the perimeter of the Rotunda.
 * Each cabinet displays a 4:3 glowing CRT screen, slanted joystick/button deck, coin door,
 * neon trim, and strict 4:1 overhead marquee sign, and updates live from /api/arcade.
 */
export function buildDefiPortals(
  ctx: ArchitectureBuildContext,
  locale: Locale,
  theme: 'dark' | 'light',
): PortalEntry[] {
  const { root, interactableMeshes, colliders, targets, disposables } = ctx;
  const cabinetAnglesDeg = [32, 56, 126, 150, 225];
  const radius = 15.8;

  const baseGeo = new THREE.BoxGeometry(1.42, 1.05, 0.96);
  const deckGeo = new THREE.BoxGeometry(1.42, 0.14, 0.42);
  const hoodGeo = new THREE.BoxGeometry(1.42, 1.15, 0.72);
  const marqueeBoxGeo = new THREE.BoxGeometry(1.46, 0.42, 0.46);
  const crtGeo = new THREE.PlaneGeometry(1.12, 0.84); // 4:3 matching 512x384 CRT texture
  const bezelFrameGeo = new THREE.BoxGeometry(1.24, 0.96, 0.05);
  const sideTrimGeo = new THREE.BoxGeometry(0.06, 2.25, 0.08);
  const coinPlateGeo = new THREE.BoxGeometry(0.56, 0.44, 0.04);
  const coinSlotGeo = new THREE.BoxGeometry(0.14, 0.09, 0.03);
  const stickShaftGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.18, 10);
  const stickBallGeo = new THREE.SphereGeometry(0.055, 14, 12);
  const btnGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12);
  const signGeo = new THREE.PlaneGeometry(2.4, 0.6); // Strict 4:1 ratio matching 1024x256
  const hitGeo = new THREE.BoxGeometry(1.85, 3.0, 1.5);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x181f38,
    roughness: 0.48,
    metalness: 0.35,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x0d1222,
    roughness: 0.35,
    metalness: 0.7,
  });
  const stickMetalMat = new THREE.MeshStandardMaterial({
    color: 0xd9e4ff,
    roughness: 0.25,
    metalness: 0.85,
  });
  const goldBtnMat = new THREE.MeshStandardMaterial({
    color: 0xf9ab00,
    emissive: 0xf9ab00,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  disposables.push(
    baseGeo,
    deckGeo,
    hoodGeo,
    marqueeBoxGeo,
    crtGeo,
    bezelFrameGeo,
    sideTrimGeo,
    coinPlateGeo,
    coinSlotGeo,
    stickShaftGeo,
    stickBallGeo,
    btnGeo,
    signGeo,
    hitGeo,
    bodyMat,
    darkMetalMat,
    stickMetalMat,
    goldBtnMat,
    hitMat,
  );

  const portalEntries: PortalEntry[] = [];

  ARCADE_DEFAULT_SLOTS.slice(0, 5).forEach((slotCfg, index) => {
    const angleDeg = cabinetAnglesDeg[index] ?? 225;
    const rad = (angleDeg * Math.PI) / 180;
    const px = Math.sin(rad) * radius;
    const pz = Math.cos(rad) * radius;

    const cabinetGroup = new THREE.Group();
    cabinetGroup.position.set(px, 0, pz);
    cabinetGroup.lookAt(0, 0, 0);

    const bezelMat = new THREE.MeshStandardMaterial({
      color: slotCfg.accentColor,
      emissive: slotCfg.accentColor,
      emissiveIntensity: 0.72,
      roughness: 0.25,
      metalness: 0.6,
    });
    disposables.push(bezelMat);

    // Lower cabinet body grounded at y = 0
    const baseMesh = new THREE.Mesh(baseGeo, bodyMat);
    baseMesh.position.set(0, 0.525, 0);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;

    // Slanted arcade joystick deck
    const deckMesh = new THREE.Mesh(deckGeo, darkMetalMat);
    deckMesh.position.set(0, 1.06, 0.43);
    deckMesh.rotation.x = 0.16;

    // Joystick + 2 arcade buttons
    const stickShaft = new THREE.Mesh(stickShaftGeo, stickMetalMat);
    stickShaft.position.set(-0.34, 1.18, 0.45);
    const stickBall = new THREE.Mesh(stickBallGeo, bezelMat);
    stickBall.position.set(-0.34, 1.28, 0.45);

    const btnA = new THREE.Mesh(btnGeo, bezelMat);
    btnA.position.set(0.16, 1.14, 0.42);
    btnA.rotation.x = 0.16;
    const btnB = new THREE.Mesh(btnGeo, goldBtnMat);
    btnB.position.set(0.36, 1.12, 0.47);
    btnB.rotation.x = 0.16;

    // Coin door & glowing return slot
    const coinPlate = new THREE.Mesh(coinPlateGeo, darkMetalMat);
    coinPlate.position.set(0, 0.52, 0.49);
    const coinSlot = new THREE.Mesh(coinSlotGeo, goldBtnMat);
    coinSlot.position.set(-0.1, 0.56, 0.515);

    // Upper CRT housing & illuminated marquee top box
    const hoodMesh = new THREE.Mesh(hoodGeo, bodyMat);
    hoodMesh.position.set(0, 1.62, -0.08);
    const marqueeBox = new THREE.Mesh(marqueeBoxGeo, bodyMat);
    marqueeBox.position.set(0, 2.34, 0.14);

    // Neon side strips
    const trimL = new THREE.Mesh(sideTrimGeo, bezelMat);
    trimL.position.set(-0.71, 1.18, 0.36);
    const trimR = new THREE.Mesh(sideTrimGeo, bezelMat);
    trimR.position.set(0.71, 1.18, 0.36);

    // Bezel frame behind tilted CRT screen
    const bezelMesh = new THREE.Mesh(bezelFrameGeo, bezelMat);
    bezelMesh.position.set(0, 1.56, 0.25);
    bezelMesh.rotation.x = -0.16;

    const isOnline = slotCfg.status === 'online';
    const crtTexture = createAtariCRTTexture(
      slotCfg.slot,
      slotCfg.title[locale],
      slotCfg.accentColor,
      isOnline,
      0,
      locale,
    );
    const crtMat = new THREE.MeshBasicMaterial({ map: crtTexture });
    disposables.push(crtTexture, crtMat);

    const screenMesh = new THREE.Mesh(crtGeo, crtMat);
    screenMesh.position.set(0, 1.56, 0.285);
    screenMesh.rotation.x = -0.16;

    const signTex = createSignTexture(
      slotCfg.title[locale],
      slotCfg.sponsor,
      slotCfg.accentColor,
      locale,
      theme,
    );
    const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true });
    disposables.push(signTex, signMat);

    const signMesh = new THREE.Mesh(signGeo, signMat);
    signMesh.position.set(0, 2.9, 0.16);

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.set(0, 1.5, 0.18);

    const target: InteractableTarget = {
      kind: 'portal',
      slug: slotCfg.slug,
      label: slotCfg.title[locale],
      accentColor: slotCfg.accentColor,
      position: [px, 0, pz],
    };
    hitMesh.userData.target = target;

    cabinetGroup.add(
      baseMesh,
      deckMesh,
      stickShaft,
      stickBall,
      btnA,
      btnB,
      coinPlate,
      coinSlot,
      hoodMesh,
      marqueeBox,
      trimL,
      trimR,
      bezelMesh,
      screenMesh,
      signMesh,
      hitMesh,
    );
    root.add(cabinetGroup);

    interactableMeshes.push(hitMesh);
    targets.push(target);
    colliders.push({ x: px, z: pz, r: 1.15 });
    portalEntries.push({
      slot: slotCfg.slot,
      slug: slotCfg.slug,
      screenMesh,
      bezelMesh,
      bezelMat,
      crtTexture,
      signTexture: signTex,
      accentColor: slotCfg.accentColor,
      isOnline,
      topScore: 0,
      titleMap: slotCfg.title,
      subtitleMap: {
        fr: slotCfg.sponsor,
        en: slotCfg.sponsor,
        ar: slotCfg.sponsor,
      },
    });
  });

  return portalEntries;
}

/** Builds the Visitor Ephemeral Bay submission kiosk at 315° in the Rotunda. */
export function buildEphemeralBay(
  ctx: ArchitectureBuildContext,
  locale: Locale,
  theme: 'dark' | 'light',
): { kioskHolo: THREE.Mesh; kioskSignTex: THREE.CanvasTexture } {
  const { root, interactableMeshes, colliders, targets, disposables } = ctx;
  const rad = (315 * Math.PI) / 180;
  const px = Math.sin(rad) * 15.6;
  const pz = Math.cos(rad) * 15.6;

  const group = new THREE.Group();
  group.position.set(px, 0, pz);
  group.lookAt(0, 0, 0);

  const baseGeo = new THREE.CylinderGeometry(0.95, 1.05, 1.0, 24);
  const holoGeo = new THREE.OctahedronGeometry(0.45, 1);
  const signGeo = new THREE.PlaneGeometry(2.8, 0.7); // 4:1 ratio
  const hitGeo = new THREE.CylinderGeometry(1.1, 1.1, 2.6, 12);
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x261f47, roughness: 0.35, metalness: 0.5 });
  const holoMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.5,
  });
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  const kioskSignTex = createSignTexture(
    EPHEMERAL_KIOSK_TITLE[locale],
    EPHEMERAL_KIOSK_SUBTITLE[locale],
    '#C084FC',
    locale,
    theme,
  );
  const signMat = new THREE.MeshBasicMaterial({ map: kioskSignTex, transparent: true });
  disposables.push(baseGeo, holoGeo, signGeo, hitGeo, baseMat, holoMat, hitMat, kioskSignTex, signMat);

  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.5;
  const kioskHolo = new THREE.Mesh(holoGeo, holoMat);
  kioskHolo.position.y = 1.65;

  const signMesh = new THREE.Mesh(signGeo, signMat);
  signMesh.position.set(0, 2.65, 0.1);

  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.y = 1.3;

  const target: InteractableTarget = {
    kind: 'ephemeral-kiosk',
    id: 'ephemeral-kiosk',
    label: EPHEMERAL_KIOSK_TITLE[locale],
    accentColor: '#C084FC',
    position: [px, 0, pz],
  };
  hitMesh.userData.target = target;

  group.add(base, kioskHolo, signMesh, hitMesh);
  root.add(group);
  interactableMeshes.push(hitMesh);
  targets.push(target);
  colliders.push({ x: px, z: pz, r: 1.35 });

  return { kioskHolo, kioskSignTex };
}

/** Builds the overhead cosmic starfield dome. */
export function buildStarfield(
  root: THREE.Group,
  theme: 'dark' | 'light',
  disposables: Disposable[],
): THREE.Points {
  const count = 340;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i * 137.5 * Math.PI) / 180;
    const r = 12 + (i % 34) * 1.3;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = 13.0 + (i % 10) * 1.4;
    positions[i * 3 + 2] = Math.sin(a) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: theme === 'dark' ? 0xcbd6ff : 0x5c72cc,
    size: 0.17,
    transparent: true,
    opacity: theme === 'dark' ? 0.78 : 0.35,
  });
  disposables.push(geo, mat);
  const starPoints = new THREE.Points(geo, mat);
  root.add(starPoints);
  return starPoints;
}

/** Builds the 7 golden floor guide beads leading toward unrestored exhibits. */
export function buildGuideBeads(root: THREE.Group, disposables: Disposable[]): THREE.Mesh[] {
  const beadGeo = new THREE.SphereGeometry(0.08, 10, 10);
  const beadMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0.75,
  });
  disposables.push(beadGeo, beadMat);

  const beads: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(beadGeo, beadMat);
    m.position.set(0, 0.04, 0);
    m.visible = false;
    beads.push(m);
    root.add(m);
  }
  return beads;
}

/** Builds the floor ring indicator used for tap/click-to-walk destinations. */
export function buildWalkTargetIndicator(root: THREE.Group, disposables: Disposable[]): THREE.Group {
  const grp = new THREE.Group();
  const outerGeo = new THREE.RingGeometry(0.38, 0.48, 32);
  outerGeo.rotateX(-Math.PI / 2);
  const innerGeo = new THREE.RingGeometry(0.14, 0.22, 24);
  innerGeo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x58e6d3,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(outerGeo, innerGeo, mat);
  grp.add(new THREE.Mesh(outerGeo, mat), new THREE.Mesh(innerGeo, mat));
  grp.position.y = 0.026;
  grp.visible = false;
  root.add(grp);
  return grp;
}
