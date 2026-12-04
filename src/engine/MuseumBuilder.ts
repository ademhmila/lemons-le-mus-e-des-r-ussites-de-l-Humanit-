import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { animate } from 'animejs';
import type { ArcadeSlotConfig } from '@/arcade/types';
import type { ExhibitItem, HallId } from '@/data/types';
import { getEphemeralSlotPosition } from '@/data/halls';
import { EXHIBITS } from '@/data/exhibits';
import type { Locale } from '@/i18n/config';
import type { DoorControlMode, InteractableTarget } from './types';
import { updateAtariCRTTexture, updateGiantTVTexture, updateSignTexture } from './ProceduralMaterials';
import {
  EPHEMERAL_KIOSK_SUBTITLE,
  EPHEMERAL_KIOSK_TITLE,
  LOUNGE_LABELS,
  MONOLITH_LABELS,
  TV_DEFAULT_HEADLINES,
  getLoungeSeatLayout,
  trackObject3DDisposables,
  type AnimatedExhibitEntry,
  type ArchitectureMaterials,
  type ColliderCircle,
  type Disposable,
  type HallSignEntry,
  type LoungeChairEntry,
  type LoungeSeatSlot,
  type PortalEntry,
  type SculptureSpinPart,
} from './builder/types';
import { DoorSystem } from './builder/DoorSystem';
import { createExhibitSculpture } from './builder/SculptureFactory';
import {
  clampCameraPosition as clampMuseumCameraPosition,
  clampPlayerPosition as clampMuseumPlayerPosition,
  detectMuseumZone,
  resolvePlayerMovement as resolveMuseumMovement,
} from './builder/MuseumCollision';
import {
  buildCentralMonolith,
  buildCommandLounge,
  buildDefiPortals,
  buildEphemeralBay,
  buildGuideBeads,
  buildRotundaAndHalls,
  buildStarfield,
  buildWalkTargetIndicator,
  createArchitectureMaterials,
  type ArchitectureBuildContext,
} from './builder/MuseumArchitecture';

export type { ColliderCircle } from './builder/types';

/**
 * Orchestrates the 3D CHRONOS 2046 museum scene: delegates architecture, airlock doors,
 * procedural sculptures, and collision bounds to focused `src/engine/builder/*` modules.
 */
export class MuseumBuilder {
  public readonly root = new THREE.Group();
  public readonly interactableMeshes: THREE.Object3D[] = [];
  public readonly floorMeshes: THREE.Object3D[] = [];

  private exhibitMap = new Map<string, AnimatedExhibitEntry>();
  private doorSystem: DoorSystem;
  private currentLocale: Locale;
  private currentTheme: 'dark' | 'light' = 'dark';
  private portalEntries: PortalEntry[] = [];
  private hallSigns: HallSignEntry[] = [];
  private ephemeralSlotsCount = 0;
  private colliders: ColliderCircle[] = [];
  private targets: InteractableTarget[] = [];

  private monolithRings: THREE.Mesh[] = [];
  private auroraRing: THREE.Mesh | null = null;
  private starPoints: THREE.Points | null = null;
  private kioskHolo: THREE.Mesh | null = null;
  private kioskSignTex: THREE.CanvasTexture | null = null;

  private giantTVTex: THREE.CanvasTexture | null = null;
  private loungeChairs: LoungeChairEntry[] = [];
  private sharedPlinthAssets: {
    baseGeo: THREE.CylinderGeometry;
    ringGeo: THREE.TorusGeometry;
    coneGeo: THREE.CylinderGeometry;
    haloGeo: THREE.RingGeometry;
    hitGeo: THREE.CylinderGeometry;
    hitMat: THREE.MeshBasicMaterial;
  } | null = null;
  private tvHeadline = '';
  private tvCredits = '248,500 CR';
  private tvQuantumPct = 45;
  private seatedMode = false;

  private guideBeads: THREE.Mesh[] = [];
  private walkTargetGroup: THREE.Group | null = null;
  private walkTargetActive = false;
  private burstPoints: THREE.Points | null = null;
  private burstVelocities: Float32Array | null = null;
  private burstLife = 0;

  private materials: ArchitectureMaterials;
  private sculptureSpinParts: SculptureSpinPart[] = [];
  private gltfLoader: GLTFLoader | null = null;
  private dracoLoader: DRACOLoader | null = null;
  private mixers: THREE.AnimationMixer[] = [];
  private disposed = false;
  private disposables: Disposable[] = [];

  constructor(locale: Locale, theme: 'dark' | 'light', initialDoorMode: DoorControlMode = 'auto') {
    this.currentLocale = locale;
    this.doorSystem = new DoorSystem(initialDoorMode);
    this.tvHeadline = TV_DEFAULT_HEADLINES[locale];

    if (typeof window !== 'undefined') {
      const draco = new DRACOLoader();
      draco.setDecoderPath('/draco/');
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);
      this.dracoLoader = draco;
      this.gltfLoader = loader;
    }

    this.materials = createArchitectureMaterials(theme, this.disposables);

    const ctx: ArchitectureBuildContext = {
      root: this.root,
      interactableMeshes: this.interactableMeshes,
      floorMeshes: this.floorMeshes,
      colliders: this.colliders,
      targets: this.targets,
      disposables: this.disposables,
      doorSystem: this.doorSystem,
    };

    const rotunda = buildRotundaAndHalls(ctx, this.materials, locale, theme);
    this.auroraRing = rotunda.auroraRing;
    this.hallSigns = rotunda.hallSigns;

    this.monolithRings = buildCentralMonolith(ctx, locale);
    this.buildExhibits(EXHIBITS, locale, theme);
    this.portalEntries = buildDefiPortals(ctx, locale, theme);

    const ephemeralBay = buildEphemeralBay(ctx, locale, theme);
    this.kioskHolo = ephemeralBay.kioskHolo;
    this.kioskSignTex = ephemeralBay.kioskSignTex;

    const lounge = buildCommandLounge(
      ctx,
      locale,
      theme,
      this.tvHeadline,
      this.tvCredits,
      this.tvQuantumPct,
    );
    this.giantTVTex = lounge.giantTVTex;
    this.loungeChairs = lounge.loungeChairs;
    this.starPoints = buildStarfield(this.root, theme, this.disposables);
    this.guideBeads = buildGuideBeads(this.root, this.disposables);
    this.walkTargetGroup = buildWalkTargetIndicator(this.root, this.disposables);
  }

  public buildExhibits(items: ExhibitItem[], locale: Locale, theme: 'dark' | 'light'): void {
    for (const item of items) {
      this.spawnExhibitPlinth(item, locale, theme);
    }
  }

  public spawnExhibitPlinth(
    item: ExhibitItem,
    locale: Locale,
    theme: 'dark' | 'light',
    isEphemeralDynamic = false,
  ): void {
    const group = new THREE.Group();
    let [px, , pz] = item.position;

    if (isEphemeralDynamic) {
      [px, , pz] = getEphemeralSlotPosition(this.ephemeralSlotsCount);
      this.ephemeralSlotsCount += 1;
    }

    group.position.set(px, 0, pz);

    if (!this.sharedPlinthAssets) {
      const baseGeo = new THREE.CylinderGeometry(0.68, 0.78, 0.96, 18);
      const ringGeo = new THREE.TorusGeometry(0.7, 0.04, 8, 24);
      ringGeo.rotateX(Math.PI / 2);
      const coneGeo = new THREE.CylinderGeometry(0.46, 0.66, 0.72, 18, 1, true);
      const haloGeo = new THREE.RingGeometry(0.84, 1.02, 24);
      haloGeo.rotateX(-Math.PI / 2);
      const hitGeo = new THREE.CylinderGeometry(0.95, 0.95, 2.5, 10);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      this.sharedPlinthAssets = { baseGeo, ringGeo, coneGeo, haloGeo, hitGeo, hitMat };
      this.disposables.push(baseGeo, ringGeo, coneGeo, haloGeo, hitGeo, hitMat);
    }

    const { baseGeo, ringGeo, coneGeo, haloGeo, hitGeo, hitMat } = this.sharedPlinthAssets;
    const isRestoredInitially = item.era === 'archive' || item.era === 'ephemeral';
    const plinthMat = new THREE.MeshStandardMaterial({
      color: theme === 'dark' ? 0x1b2340 : 0xd5dcf0,
      roughness: 0.45,
      metalness: 0.25,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: item.accentColor,
      emissive: item.accentColor,
      emissiveIntensity: isRestoredInitially ? 1.1 : 0.35,
      roughness: 0.25,
    });
    const coneMat = new THREE.MeshBasicMaterial({
      color: item.accentColor,
      transparent: true,
      opacity: isRestoredInitially ? 0.16 : 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: item.accentColor,
      transparent: true,
      opacity: isRestoredInitially ? 0.45 : 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.disposables.push(plinthMat, ringMat, coneMat, haloMat);

    const base = new THREE.Mesh(baseGeo, plinthMat);
    base.position.y = 0.48;
    base.castShadow = true;
    base.receiveShadow = true;

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.98;

    const holoCone = new THREE.Mesh(coneGeo, coneMat);
    holoCone.position.y = 1.34;

    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.y = 0.02;

    const sculptureGroup = createExhibitSculpture(
      item.sculptureType,
      item.accentColor,
      isRestoredInitially,
      this.sculptureSpinParts,
      this.disposables,
    );
    const hoverY = item.modelUrl ? 1.86 : 1.72;
    sculptureGroup.position.y = hoverY;

    if (item.modelUrl && this.gltfLoader) {
      this.loadGlbIntoSculptureGroup(item.modelUrl, sculptureGroup);
    }

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = 1.25;

    const targetData: InteractableTarget = {
      kind: 'exhibit',
      id: item.id,
      label: item.title[locale] ?? item.title.fr,
      accentColor: item.accentColor,
      position: [px, 0, pz],
    };
    hitMesh.userData.target = targetData;

    group.add(base, ring, holoCone, haloMesh, sculptureGroup, hitMesh);
    this.root.add(group);

    this.interactableMeshes.push(hitMesh);
    this.targets.push(targetData);
    this.colliders.push({ x: px, z: pz, r: 1.25 });

    this.exhibitMap.set(item.id, {
      item,
      worldPos: [px, 0, pz],
      pedestalGroup: group,
      sculptureGroup,
      ringMesh: ring,
      haloMesh,
      restored: isRestoredInitially,
      baseY: hoverY,
      timeDimmed: false,
    });
  }

  private loadGlbIntoSculptureGroup(modelUrl: string, sculptureGroup: THREE.Group): void {
    this.gltfLoader?.load(
      modelUrl,
      (gltf) => {
        if (this.disposed) return;
        const model = gltf.scene;
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 1.48 / maxDim;
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

        trackObject3DDisposables(model, this.disposables);
        sculptureGroup.clear();
        sculptureGroup.add(model);
        sculptureGroup.userData.isGlb = true;

        if (gltf.animations?.length) {
          const mixer = new THREE.AnimationMixer(model);
          const preferred =
            gltf.animations.find((a) => /wave|idle|dance/i.test(a.name)) ?? gltf.animations[0];
          if (preferred) mixer.clipAction(preferred).play();
          this.mixers.push(mixer);
        }
      },
      undefined,
      () => {
        // Keep procedural fallback sculpture cleanly if model fails to fetch offline.
      },
    );
  }

  public getExhibitWorldPosition(id: string): [number, number, number] | null {
    return this.exhibitMap.get(id)?.worldPos ?? null;
  }

  public setWalkTargetIndicator(x: number, z: number, visible: boolean): void {
    this.walkTargetActive = visible;
    if (!this.walkTargetGroup) return;
    this.walkTargetGroup.visible = visible;
    if (visible) this.walkTargetGroup.position.set(x, 0.026, z);
  }

  public setSeatedMode(seated: boolean): void {
    this.seatedMode = seated;
  }

  public setRestoredProgress(ratio: number): void {
    if (this.auroraRing && this.auroraRing.material instanceof THREE.MeshBasicMaterial) {
      this.auroraRing.material.opacity = 0.12 + ratio * 0.78;
      this.auroraRing.material.color.setHex(ratio >= 1 ? 0x53dbc9 : 0xffd166);
    }
    if (this.starPoints && this.starPoints.material instanceof THREE.PointsMaterial) {
      this.starPoints.material.size = 0.17 + ratio * 0.12;
    }
  }

  public setTimeWarpYear(year: number): void {
    for (const entry of this.exhibitMap.values()) {
      const visibleInEra = entry.item.year <= year;
      entry.timeDimmed = !visibleInEra;
      entry.pedestalGroup.scale.setScalar(visibleInEra ? 1 : 0.85);
      entry.sculptureGroup.visible = visibleInEra;
      if (entry.ringMesh.material instanceof THREE.MeshStandardMaterial) {
        entry.ringMesh.material.emissiveIntensity = visibleInEra ? (entry.restored ? 1.25 : 0.35) : 0.06;
      }
      if (entry.haloMesh.material instanceof THREE.MeshBasicMaterial) {
        entry.haloMesh.material.opacity = visibleInEra ? (entry.restored ? 0.55 : 0.2) : 0.04;
      }
    }
  }

  public triggerAnniversaryBurst(): void {
    if (this.burstPoints) {
      this.root.remove(this.burstPoints);
      this.burstPoints.geometry.dispose();
      if (this.burstPoints.material instanceof THREE.Material) {
        this.burstPoints.material.dispose();
      }
      this.burstPoints = null;
    }
    const count = 64;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.8;
      pos[i * 3 + 1] = 2.0;
      vel[i * 3] = Math.cos(a) * spd;
      vel[i * 3 + 1] = 3.2 + Math.random() * 3.0;
      vel[i * 3 + 2] = Math.sin(a) * spd;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffd166, size: 0.24, transparent: true, opacity: 1 });
    this.disposables.push(geo, mat);
    this.burstPoints = new THREE.Points(geo, mat);
    this.burstVelocities = vel;
    this.burstLife = 2.4;
    this.root.add(this.burstPoints);
  }

  public setExhibitRestored(id: string, animateFx: boolean): void {
    const entry = this.exhibitMap.get(id);
    if (!entry) return;
    if (entry.restored) return;
    entry.restored = true;

    if (!entry.sculptureGroup.userData.isGlb) {
      entry.sculptureGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
          obj.material.wireframe = false;
          obj.material.transparent = false;
          obj.material.opacity = 1;
          obj.material.emissiveIntensity = 0.78;
        }
      });
    }

    if (entry.ringMesh.material instanceof THREE.MeshStandardMaterial) {
      entry.ringMesh.material.emissiveIntensity = 1.25;
    }
    if (entry.haloMesh.material instanceof THREE.MeshBasicMaterial) {
      entry.haloMesh.material.opacity = 0.55;
    }

    if (!animateFx) return;

    const fx = { scale: 1 };
    animate(fx, {
      scale: [
        { to: 1.45, duration: 280, ease: 'out(3)' },
        { to: 1, duration: 480, ease: 'out(4)' },
      ],
      onUpdate: () => entry.sculptureGroup.scale.setScalar(fx.scale),
    });

    const start = new THREE.Vector3(entry.worldPos[0], 2.2, entry.worldPos[2]);
    const end = new THREE.Vector3(0, 2.2, 0);
    const beamGeo = new THREE.CylinderGeometry(0.05, 0.05, start.distanceTo(end), 8);
    const beamMat = new THREE.MeshBasicMaterial({
      color: entry.item.accentColor,
      transparent: true,
      opacity: 0.9,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(start).lerp(end, 0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
    this.root.add(beam);

    const beamAnim = { op: 0.9 };
    animate(beamAnim, {
      op: 0,
      duration: 1600,
      ease: 'out(2)',
      onUpdate: () => {
        beamMat.opacity = beamAnim.op;
      },
      onComplete: () => {
        this.root.remove(beam);
        beamGeo.dispose();
        beamMat.dispose();
      },
    });
  }

  /** Dynamically shows 1 chair in Solo or N chairs matching the live Squad size. */
  public syncLoungeChairs(squadCount: number): void {
    const seats = getLoungeSeatLayout(squadCount);
    for (let i = 0; i < this.loungeChairs.length; i++) {
      const chair = this.loungeChairs[i];
      const slot = seats[i];
      if (slot) {
        chair.group.visible = true;
        chair.group.position.set(slot.x, 0, slot.z);
        chair.group.rotation.y = slot.yaw;
        chair.collider.x = slot.x;
        chair.collider.z = slot.z;
        chair.collider.r = 0.95;
        chair.target.position = [slot.x, 0, slot.z];
      } else {
        chair.group.visible = false;
        chair.collider.r = 0;
        chair.target.position = [0, -999, 0];
      }
    }
  }

  public getLoungeSeatForPlayer(seatIndex: number, squadCount: number): LoungeSeatSlot {
    const seats = getLoungeSeatLayout(squadCount);
    const idx = Math.max(0, Math.min(seats.length - 1, seatIndex));
    return seats[idx];
  }

  public updateTVScreen(
    locale: Locale,
    theme: 'dark' | 'light',
    headline: string,
    creditsText: string,
    quantumPct: number,
  ): void {
    this.tvHeadline = headline;
    this.tvCredits = creditsText;
    this.tvQuantumPct = quantumPct;
    if (this.giantTVTex) {
      updateGiantTVTexture(this.giantTVTex, locale, theme, headline, creditsText, quantumPct);
    }
  }

  /** Updates the 5 3D Atari Arcade Cabinets when live Vercel URLs or Squad scores change. */
  public updateArcadeCabinets(
    slots: ArcadeSlotConfig[],
    scoresBySlug: Record<string, Array<{ score: number }>> = {},
  ): void {
    for (const pe of this.portalEntries) {
      const cfg = slots.find((s) => s.slot === pe.slot || s.slug === pe.slug);
      if (!cfg) continue;
      const topScore = (scoresBySlug[pe.slug] ?? []).reduce((max, s) => Math.max(max, s.score), 0);
      pe.titleMap = cfg.title;
      pe.subtitleMap = {
        fr: cfg.sponsor,
        en: cfg.sponsor,
        ar: cfg.sponsor,
      };
      pe.accentColor = cfg.accentColor;
      pe.isOnline = cfg.status === 'online';
      pe.topScore = topScore;
      pe.bezelMat.color.set(cfg.accentColor);
      pe.bezelMat.emissive.set(cfg.accentColor);

      updateSignTexture(
        pe.signTexture,
        pe.titleMap[this.currentLocale],
        pe.subtitleMap[this.currentLocale],
        pe.accentColor,
        this.currentLocale,
        this.currentTheme,
      );
      updateAtariCRTTexture(
        pe.crtTexture,
        pe.slot,
        pe.titleMap[this.currentLocale],
        pe.accentColor,
        pe.isOnline,
        pe.topScore,
        this.currentLocale,
      );

      for (const t of this.targets) {
        if (t.kind === 'portal' && t.slug === pe.slug) {
          t.label = pe.titleMap[this.currentLocale];
          t.accentColor = pe.accentColor;
        }
      }
    }
  }

  public setDoorMode(mode: DoorControlMode): void {
    this.doorSystem.setMode(mode);
  }

  public getDoorMode(): DoorControlMode {
    return this.doorSystem.getMode();
  }

  public openDoorForHall(hallId: HallId): void {
    this.doorSystem.openDoorForHall(hallId, this.currentLocale);
  }

  public toggleDoor(hallId: HallId): boolean {
    return this.doorSystem.toggleDoor(hallId, this.currentLocale);
  }

  public updateLocaleAndTheme(locale: Locale, theme: 'dark' | 'light'): void {
    this.currentLocale = locale;
    this.currentTheme = theme;
    for (const hs of this.hallSigns) {
      updateSignTexture(hs.signTexture, hs.hall.title[locale], hs.hall.subtitle[locale], hs.hall.color, locale, theme);
    }
    for (const pe of this.portalEntries) {
      updateSignTexture(pe.signTexture, pe.titleMap[locale], pe.subtitleMap[locale], pe.accentColor, locale, theme);
      updateAtariCRTTexture(pe.crtTexture, pe.slot, pe.titleMap[locale], pe.accentColor, pe.isOnline, pe.topScore, locale);
    }
    if (this.kioskSignTex) {
      updateSignTexture(
        this.kioskSignTex,
        EPHEMERAL_KIOSK_TITLE[locale],
        EPHEMERAL_KIOSK_SUBTITLE[locale],
        '#C084FC',
        locale,
        theme,
      );
    }
    if (this.giantTVTex) {
      updateGiantTVTexture(this.giantTVTex, locale, theme, this.tvHeadline, this.tvCredits, this.tvQuantumPct);
    }

    this.doorSystem.refreshLabels(locale);

    for (const t of this.targets) {
      if (t.kind === 'exhibit') {
        const entry = this.exhibitMap.get(t.id);
        if (entry) t.label = entry.item.title[locale] ?? entry.item.title.fr;
      } else if (t.kind === 'portal') {
        const portal = this.portalEntries.find((p) => p.slug === t.slug);
        if (portal) t.label = portal.titleMap[locale];
      } else if (t.kind === 'monolith-oracle') {
        t.label = MONOLITH_LABELS[locale];
      } else if (t.kind === 'command-chair') {
        t.label = LOUNGE_LABELS[locale];
      } else if (t.kind === 'ephemeral-kiosk') {
        t.label = EPHEMERAL_KIOSK_TITLE[locale];
      }
    }

    this.materials.wallMaterial.color.setHex(theme === 'dark' ? 0x161d36 : 0xe8ecf8);
    this.materials.pillarMaterial.color.setHex(theme === 'dark' ? 0x222c4f : 0xcbd4ee);
  }

  public updateAnimations(
    elapsed: number,
    dt: number,
    motionPaused: boolean,
    playerX: number,
    playerZ: number,
    remotePlayers: Array<{ x: number; z: number; viewMode: '3d' | '2d'; activeDefi: string | null }> = [],
    onAutoDoorOpened?: (hallId: HallId) => void,
  ): void {
    this.doorSystem.update(
      dt,
      motionPaused,
      playerX,
      playerZ,
      this.currentLocale,
      remotePlayers,
      onAutoDoorOpened,
    );

    if (this.burstPoints && this.burstVelocities && this.burstLife > 0) {
      this.burstLife = Math.max(0, this.burstLife - dt);
      const posAttr = this.burstPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = this.burstVelocities[i * 3];
        const vy = this.burstVelocities[i * 3 + 1] - dt * 3.8;
        const vz = this.burstVelocities[i * 3 + 2];
        this.burstVelocities[i * 3 + 1] = vy;
        posAttr.setXYZ(
          i,
          posAttr.getX(i) + vx * dt,
          Math.max(0.05, posAttr.getY(i) + vy * dt),
          posAttr.getZ(i) + vz * dt,
        );
      }
      posAttr.needsUpdate = true;
      if (this.burstPoints.material instanceof THREE.PointsMaterial) {
        this.burstPoints.material.opacity = Math.min(1, this.burstLife / 1.2);
      }
      if (this.burstLife === 0) {
        this.root.remove(this.burstPoints);
      }
    }

    if (motionPaused) return;

    for (const entry of this.exhibitMap.values()) {
      const speed = entry.restored ? 0.65 : 1.15;
      entry.sculptureGroup.rotation.y += dt * speed;
      entry.sculptureGroup.position.y = entry.baseY + Math.sin(elapsed * 1.8 + entry.item.year) * 0.08;
    }

    for (const part of this.sculptureSpinParts) {
      part.obj.rotation[part.axis] += dt * part.speed;
    }

    for (const mixer of this.mixers) {
      mixer.update(dt);
    }

    if (this.monolithRings[0]) {
      this.monolithRings[0].rotation.y += dt * 0.45;
      this.monolithRings[0].rotation.x = Math.sin(elapsed * 0.5) * 0.35;
    }
    if (this.monolithRings[1]) {
      this.monolithRings[1].rotation.z -= dt * 0.6;
    }
    if (this.kioskHolo) {
      this.kioskHolo.rotation.y += dt * 0.8;
      this.kioskHolo.position.y = 1.65 + Math.sin(elapsed * 2.1) * 0.07;
    }
    for (const pe of this.portalEntries) {
      pe.bezelMat.emissiveIntensity = (pe.isOnline ? 0.72 : 0.42) + Math.sin(elapsed * 2.6 + pe.slot) * 0.16;
    }
    if (this.starPoints) {
      this.starPoints.rotation.y += dt * 0.015;
    }
    if (this.walkTargetGroup && this.walkTargetActive) {
      this.walkTargetGroup.scale.setScalar(0.92 + Math.sin(elapsed * 6.5) * 0.14);
    }

    this.updateGuideBeads(elapsed, playerX, playerZ);
  }

  private updateGuideBeads(elapsed: number, playerX: number, playerZ: number): void {
    let nearestUnrestored: AnimatedExhibitEntry | null = null;
    let minD = Infinity;
    for (const entry of this.exhibitMap.values()) {
      if (entry.restored) continue;
      const d = Math.hypot(entry.item.position[0] - playerX, entry.item.position[2] - playerZ);
      if (d < minD) {
        minD = d;
        nearestUnrestored = entry;
      }
    }

    if (!nearestUnrestored || minD <= 3.0) {
      for (const bead of this.guideBeads) bead.visible = false;
      return;
    }

    const dirX = nearestUnrestored.item.position[0] - playerX;
    const dirZ = nearestUnrestored.item.position[2] - playerZ;
    const len = Math.hypot(dirX, dirZ) || 1;
    const ux = dirX / len;
    const uz = dirZ / len;

    this.guideBeads.forEach((bead, idx) => {
      bead.visible = true;
      const clampedDist = Math.min(1.15 + idx * 0.65, Math.max(0.8, minD - 1.2));
      bead.position.set(
        playerX + ux * clampedDist,
        0.035 + Math.sin(elapsed * 4 - idx * 0.6) * 0.015,
        playerZ + uz * clampedDist,
      );
    });
  }

  public findNearestTarget(px: number, pz: number, maxDist = 3.6): InteractableTarget | null {
    let best: InteractableTarget | null = null;
    let bestDist = maxDist;
    const buttonDoors = this.doorSystem.getMode() === 'button';

    for (const t of this.targets) {
      if (t.kind === 'door' && !buttonDoors) continue;
      const limit = t.kind === 'door' ? 4.4 : maxDist;
      const d = Math.hypot(t.position[0] - px, t.position[2] - pz);
      if (d < limit && d < bestDist + (t.kind === 'door' ? 0.9 : 0)) {
        bestDist = d;
        best = { ...t };
      }
    }
    return best;
  }

  public clampPlayerPosition(x: number, z: number): [number, number] {
    return clampMuseumPlayerPosition(x, z, this.colliders, this.doorSystem.entries, this.seatedMode);
  }

  public resolvePlayerMovement(
    nextX: number,
    nextZ: number,
    vx: number,
    vz: number,
  ): { x: number; z: number; vx: number; vz: number } {
    return resolveMuseumMovement(
      nextX,
      nextZ,
      vx,
      vz,
      this.colliders,
      this.doorSystem.entries,
      this.seatedMode,
    );
  }

  public clampCameraPosition = (cx: number, cz: number): [number, number] => {
    return clampMuseumCameraPosition(cx, cz);
  };

  public detectZone(x: number, z: number): HallId | 'rotunda' {
    return detectMuseumZone(x, z);
  }

  public dispose(): void {
    this.disposed = true;
    for (const mixer of this.mixers) mixer.stopAllAction();
    this.mixers = [];
    this.dracoLoader?.dispose();
    for (const d of new Set(this.disposables)) d.dispose();
  }
}
