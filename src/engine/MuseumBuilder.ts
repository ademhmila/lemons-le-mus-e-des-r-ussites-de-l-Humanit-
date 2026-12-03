import * as THREE from 'three';
import { animate } from 'animejs';
import type { ExhibitItem, HallDefinition, SculptureType } from '@/data/types';
import { HALLS } from '@/data/halls';
import { EXHIBITS } from '@/data/exhibits';
import { DEFI_PLUGINS } from '@/defis/registry.generated';
import type { Locale } from '@/i18n/config';
import type { InteractableTarget } from './types';
import {
  createFloorTileTexture,
  createGiantTVTexture,
  createRotundaCompassTexture,
  createSignTexture,
  updateGiantTVTexture,
  updateSignTexture,
} from './ProceduralMaterials';

interface AnimatedExhibitEntry {
  item: ExhibitItem;
  pedestalGroup: THREE.Group;
  sculptureGroup: THREE.Group;
  ringMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  restored: boolean;
  baseY: number;
  timeDimmed: boolean;
}

interface PortalEntry {
  slug: string;
  discMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  signTexture: THREE.CanvasTexture;
  accentColor: string;
  titleMap: Record<Locale, string>;
  subtitleMap: Record<Locale, string>;
}

interface HallSignEntry {
  hall: HallDefinition;
  signTexture: THREE.CanvasTexture;
}

export interface ColliderCircle {
  x: number;
  z: number;
  r: number;
  id?: string;
}

export class MuseumBuilder {
  public readonly root = new THREE.Group();
  public readonly interactableMeshes: THREE.Object3D[] = [];
  public readonly floorMeshes: THREE.Object3D[] = [];

  private exhibitMap = new Map<string, AnimatedExhibitEntry>();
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

  private floorMaterial!: THREE.MeshStandardMaterial;
  private wallMaterial!: THREE.MeshStandardMaterial;
  private pillarMaterial!: THREE.MeshStandardMaterial;
  private compassMaterial!: THREE.MeshBasicMaterial;
  private floorTexture!: THREE.CanvasTexture;
  private compassTexture!: THREE.CanvasTexture;
  private sculptureSpinParts: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }> = [];
  private disposables: Array<{ dispose: () => void }> = [];

  private track<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  constructor(locale: Locale, theme: 'dark' | 'light') {
    this.tvHeadline =
      locale === 'ar'
        ? 'الطاقة الشمسية المدارية +7.4%: انخفاض تكلفة المصانع'
        : locale === 'en'
          ? 'Orbital Solar +7.4%: plant power costs dropping!'
          : 'Solaire Orbital +7,4 % : coûts électriques en baisse !';

    this.buildMaterials(theme);
    this.buildRotundaAndHalls(locale, theme);
    this.buildCentralMonolith(locale);
    this.buildExhibits(EXHIBITS, locale, theme);
    this.buildDefiPortals(locale, theme);
    this.buildEphemeralBay(locale, theme);
    this.buildCommandLounge(locale, theme);
    this.buildStarfield(theme);
    this.buildGuideBeads();
    this.buildWalkTargetIndicator();
  }

  private buildMaterials(theme: 'dark' | 'light') {
    this.floorTexture = createFloorTileTexture(theme);
    this.compassTexture = createRotundaCompassTexture(theme);

    this.floorMaterial = new THREE.MeshStandardMaterial({
      map: this.floorTexture,
      roughness: 0.72,
      metalness: 0.08,
    });

    this.wallMaterial = new THREE.MeshStandardMaterial({
      color: theme === 'dark' ? 0x161d36 : 0xe8ecf8,
      roughness: 0.8,
      metalness: 0.05,
    });

    this.pillarMaterial = new THREE.MeshStandardMaterial({
      color: theme === 'dark' ? 0x222c4f : 0xcbd4ee,
      roughness: 0.55,
      metalness: 0.18,
    });

    this.compassMaterial = new THREE.MeshBasicMaterial({
      map: this.compassTexture,
      transparent: true,
      depthWrite: false,
    });

    this.disposables.push(
      this.floorTexture,
      this.compassTexture,
      this.floorMaterial,
      this.wallMaterial,
      this.pillarMaterial,
      this.compassMaterial,
    );
  }

  private buildRotundaAndHalls(locale: Locale, theme: 'dark' | 'light') {
    const rotundaFloorGeo = new THREE.CylinderGeometry(12.2, 12.2, 0.2, 64);
    const rotundaFloor = new THREE.Mesh(rotundaFloorGeo, this.floorMaterial);
    rotundaFloor.position.y = -0.1;
    rotundaFloor.receiveShadow = true;
    this.root.add(rotundaFloor);
    this.floorMeshes.push(rotundaFloor);
    this.disposables.push(rotundaFloorGeo);

    // Rotunda perimeter base cove neon ring
    const baseCoveGeo = new THREE.TorusGeometry(11.65, 0.045, 8, 64);
    baseCoveGeo.rotateX(Math.PI / 2);
    const baseCoveMat = new THREE.MeshBasicMaterial({
      color: theme === 'dark' ? 0x58e6d3 : 0x2e43c4,
      transparent: true,
      opacity: theme === 'dark' ? 0.45 : 0.25,
    });
    const baseCove = new THREE.Mesh(baseCoveGeo, baseCoveMat);
    baseCove.position.y = 0.045;
    this.root.add(baseCove);
    this.disposables.push(baseCoveGeo, baseCoveMat);

    const compassGeo = new THREE.CircleGeometry(9.8, 64);
    compassGeo.rotateX(-Math.PI / 2);
    const compassMesh = new THREE.Mesh(compassGeo, this.compassMaterial);
    compassMesh.position.y = 0.015;
    this.root.add(compassMesh);
    this.disposables.push(compassGeo);

    const deg = (d: number) => (d * Math.PI) / 180;
    const bayStarts = [22, 112, 202, 292];
    const bayArcLen = deg(46);

    const bayWallMat = new THREE.MeshStandardMaterial({
      color: theme === 'dark' ? 0x141b33 : 0xe4e8f6,
      roughness: 0.8,
      metalness: 0.06,
      side: THREE.BackSide,
    });
    this.disposables.push(bayWallMat);

    for (const startDeg of bayStarts) {
      const arcGeo = new THREE.CylinderGeometry(12.0, 12.0, 7.6, 20, 1, true, deg(startDeg), bayArcLen);
      const arcMesh = new THREE.Mesh(arcGeo, bayWallMat);
      arcMesh.position.y = 3.8;
      this.root.add(arcMesh);
      this.disposables.push(arcGeo);
    }

    const ringGeo = new THREE.TorusGeometry(11.9, 0.28, 12, 64);
    ringGeo.rotateX(Math.PI / 2);
    const domeRing = new THREE.Mesh(ringGeo, this.pillarMaterial);
    domeRing.position.y = 7.6;
    this.root.add(domeRing);
    this.disposables.push(ringGeo);

    // Aurora evolution ring in dome (intensifies from 0 -> 100% restored)
    const auroraGeo = new THREE.TorusGeometry(9.6, 0.14, 12, 64);
    auroraGeo.rotateX(Math.PI / 2);
    const auroraMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.12,
    });
    this.auroraRing = new THREE.Mesh(auroraGeo, auroraMat);
    this.auroraRing.position.y = 7.2;
    this.root.add(this.auroraRing);
    this.disposables.push(auroraGeo, auroraMat);

    // Celestial Rotunda Dome Lattice (overhead ribs meeting at apex crown)
    const domeRibGeo = new THREE.TorusGeometry(11.9, 0.075, 8, 48, Math.PI);
    const domeCrownGeo = new THREE.TorusGeometry(2.8, 0.11, 10, 36);
    domeCrownGeo.rotateX(Math.PI / 2);
    const latticeMat = new THREE.MeshStandardMaterial({
      color: theme === 'dark' ? 0x2a3663 : 0xb5c2ea,
      emissive: theme === 'dark' ? 0x1b2b6b : 0x4b6bfb,
      emissiveIntensity: theme === 'dark' ? 0.35 : 0.12,
      roughness: 0.4,
      metalness: 0.55,
    });
    this.disposables.push(domeRibGeo, domeCrownGeo, latticeMat);
    for (let i = 0; i < 4; i++) {
      const domeRib = new THREE.Mesh(domeRibGeo, latticeMat);
      domeRib.position.y = 7.6;
      domeRib.rotation.y = (i * Math.PI) / 4;
      this.root.add(domeRib);
    }
    const domeCrown = new THREE.Mesh(domeCrownGeo, latticeMat);
    domeCrown.position.y = 11.45;
    this.root.add(domeCrown);

    const pillarGeo = new THREE.CylinderGeometry(0.36, 0.42, 7.6, 16);
    this.disposables.push(pillarGeo);
    const pillarAngles = [22, 68, 112, 158, 202, 248, 292, 338];
    for (const aDeg of pillarAngles) {
      const a = deg(aDeg);
      const px = Math.sin(a) * 11.4;
      const pz = Math.cos(a) * 11.4;
      const pillar = new THREE.Mesh(pillarGeo, this.pillarMaterial);
      pillar.position.set(px, 3.8, pz);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      this.root.add(pillar);
      this.colliders.push({ x: px, z: pz, r: 0.75 });
    }

    const hallFloorGeo = new THREE.BoxGeometry(9.0, 0.2, 17.2);
    const sideWallGeo = new THREE.BoxGeometry(0.4, 6.2, 17.2);
    const backWallGeo = new THREE.BoxGeometry(9.4, 6.2, 0.4);
    const ribGeo = new THREE.BoxGeometry(9.0, 0.26, 0.32);
    const pilasterGeo = new THREE.BoxGeometry(0.28, 6.0, 0.36);
    const runnerGeo = new THREE.PlaneGeometry(0.16, 15.2);
    runnerGeo.rotateX(-Math.PI / 2);
    const coveGeo = new THREE.BoxGeometry(0.14, 0.14, 16.4);
    const signPlaneGeo = new THREE.PlaneGeometry(4.0, 1.0); // Strict 4:1 ratio
    this.disposables.push(
      hallFloorGeo,
      sideWallGeo,
      backWallGeo,
      ribGeo,
      pilasterGeo,
      runnerGeo,
      coveGeo,
      signPlaneGeo,
    );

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
      this.disposables.push(accentMat, runnerMat);

      const floor = new THREE.Mesh(hallFloorGeo, this.floorMaterial);
      floor.position.set(0, -0.1, 19.2);
      floor.receiveShadow = true;
      this.floorMeshes.push(floor);

      const leftWall = new THREE.Mesh(sideWallGeo, this.wallMaterial);
      leftWall.position.set(-4.5, 3.1, 19.2);
      leftWall.receiveShadow = true;

      const rightWall = new THREE.Mesh(sideWallGeo, this.wallMaterial);
      rightWall.position.set(4.5, 3.1, 19.2);
      rightWall.receiveShadow = true;

      const endWall = new THREE.Mesh(backWallGeo, this.wallMaterial);
      endWall.position.set(0, 3.1, 27.6);
      endWall.receiveShadow = true;

      const coveL = new THREE.Mesh(coveGeo, accentMat);
      coveL.position.set(-4.22, 5.8, 19.2);
      const coveR = new THREE.Mesh(coveGeo, accentMat);
      coveR.position.set(4.22, 5.8, 19.2);

      // Luminous floor guide runners along each corridor (y >= 0.016, zero Z-fighting)
      const runnerL = new THREE.Mesh(runnerGeo, runnerMat);
      runnerL.position.set(-3.45, 0.017, 19.0);
      const runnerR = new THREE.Mesh(runnerGeo, runnerMat);
      runnerR.position.set(3.45, 0.017, 19.0);

      // Colored architectural PointLight per wing
      const hallLight = new THREE.PointLight(hall.color, theme === 'dark' ? 2.1 : 1.1, 24);
      hallLight.position.set(0, 5.1, 18.5);
      hallGroup.add(hallLight);

      for (const zPos of [12.5, 17.0, 21.5, 26.0]) {
        const rib = new THREE.Mesh(ribGeo, this.pillarMaterial);
        rib.position.set(0, 6.08, zPos);
        const pilL = new THREE.Mesh(pilasterGeo, this.pillarMaterial);
        pilL.position.set(-4.25, 3.0, zPos);
        const pilR = new THREE.Mesh(pilasterGeo, this.pillarMaterial);
        pilR.position.set(4.25, 3.0, zPos);
        hallGroup.add(rib, pilL, pilR);
      }

      const signTex = createSignTexture(
        hall.title[locale],
        hall.subtitle[locale],
        hall.color,
        locale,
        theme,
      );
      this.disposables.push(signTex);
      const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true });
      this.disposables.push(signMat);

      const signMesh = new THREE.Mesh(signPlaneGeo, signMat);
      signMesh.position.set(0, 5.2, 11.4);
      signMesh.rotation.y = Math.PI;

      this.hallSigns.push({ hall, signTexture: signTex });
      hallGroup.add(floor, leftWall, rightWall, endWall, coveL, coveR, runnerL, runnerR, signMesh);

      const rotY =
        hall.direction === 'south'
          ? 0
          : hall.direction === 'east'
            ? Math.PI / 2
            : hall.direction === 'north'
              ? Math.PI
              : -Math.PI / 2;
      hallGroup.rotation.y = rotY;
      this.root.add(hallGroup);
    }
  }

  private buildCentralMonolith(locale: Locale) {
    const group = new THREE.Group();
    const baseGeo = new THREE.CylinderGeometry(1.75, 1.95, 0.35, 32);
    const pillarGeo = new THREE.OctahedronGeometry(0.65, 1);
    const ringGeo1 = new THREE.TorusGeometry(1.35, 0.045, 12, 48);
    const ringGeo2 = new THREE.TorusGeometry(1.05, 0.035, 12, 48);
    const hitGeo = new THREE.CylinderGeometry(2.0, 2.0, 3.2, 16);

    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x1e2647,
      roughness: 0.35,
      metalness: 0.5,
    });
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

    this.disposables.push(baseGeo, pillarGeo, ringGeo1, ringGeo2, hitGeo, baseMat, coreMat, ringMat, hitMat);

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
      label:
        locale === 'ar'
          ? 'ذكاء 2046 الغامض'
          : locale === 'en'
            ? '2046 AI Oracle'
            : 'Oracle IA 2046',
      accentColor: '#FFD166',
      position: [0, 0, 0],
    };
    hitMesh.userData.target = target;

    this.monolithRings.push(ring1, ring2);
    group.add(base, core, ring1, ring2, hitMesh);
    this.root.add(group);
    this.interactableMeshes.push(hitMesh);
    this.targets.push(target);
    this.colliders.push({ x: 0, z: 0, r: 2.25 });
  }

  /**
   * South Hall End (z = 23.6..27.15):
   * Giant 2:1 TV Screen + Grounded Futuristic Command Chair facing +Z.
   */
  private buildCommandLounge(locale: Locale, theme: 'dark' | 'light') {
    const group = new THREE.Group();

    // Giant 3D TV mounted at back wall z = 27.15 facing -Z
    const tvFrameGeo = new THREE.BoxGeometry(5.9, 3.1, 0.18);
    const tvScreenGeo = new THREE.PlaneGeometry(5.6, 2.8); // Strict 2:1 ratio matching 1024x512
    const tvFrameMat = new THREE.MeshStandardMaterial({
      color: 0x10152a,
      roughness: 0.3,
      metalness: 0.7,
    });
    this.giantTVTex = createGiantTVTexture(
      locale,
      theme,
      this.tvHeadline,
      this.tvCredits,
      this.tvQuantumPct,
    );
    const tvScreenMat = new THREE.MeshBasicMaterial({ map: this.giantTVTex });
    this.disposables.push(tvFrameGeo, tvScreenGeo, tvFrameMat, this.giantTVTex, tvScreenMat);

    const tvFrame = new THREE.Mesh(tvFrameGeo, tvFrameMat);
    tvFrame.position.set(0, 2.85, 27.18);

    const tvScreen = new THREE.Mesh(tvScreenGeo, tvScreenMat);
    tvScreen.position.set(0, 2.85, 27.07);
    tvScreen.rotation.y = Math.PI; // Faces -Z toward visitor & chair

    // Futuristic Ergonomic Lounge Chair grounded at (0, 0, 23.6) facing +Z
    const chairGroup = new THREE.Group();
    chairGroup.position.set(0, 0, 23.6);

    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x253054,
      roughness: 0.35,
      metalness: 0.65,
    });
    const cushionMat = new THREE.MeshStandardMaterial({
      color: 0x3b4ec9,
      roughness: 0.55,
      metalness: 0.15,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x53dbc9,
      emissive: 0x53dbc9,
      emissiveIntensity: 0.9,
    });

    const basePedGeo = new THREE.CylinderGeometry(0.45, 0.55, 0.36, 24);
    const seatGeo = new THREE.BoxGeometry(0.86, 0.14, 0.78);
    const backGeo = new THREE.BoxGeometry(0.84, 0.92, 0.14);
    const armGeo = new THREE.BoxGeometry(0.12, 0.28, 0.68);
    const ringGeo = new THREE.RingGeometry(0.82, 0.96, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const hitGeo = new THREE.CylinderGeometry(1.1, 1.1, 2.2, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    this.disposables.push(
      metalMat,
      cushionMat,
      glowMat,
      basePedGeo,
      seatGeo,
      backGeo,
      armGeo,
      ringGeo,
      hitGeo,
      hitMat,
    );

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
    const chairRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0x53dbc9,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    chairRing.position.y = 0.018;

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = 1.1;

    const target: InteractableTarget = {
      kind: 'command-chair',
      id: 'command-chair',
      label:
        locale === 'ar'
          ? 'صالة الوكيل والتلفاز 3D'
          : locale === 'en'
            ? '3D AI & TV Lounge'
            : 'Salon IA & TV 3D',
      accentColor: '#53DBC9',
      position: [0, 0, 23.6],
    };
    hitMesh.userData.target = target;

    chairGroup.add(ped, seat, backrest, armL, armR, chairRing, hitMesh);
    group.add(tvFrame, tvScreen, chairGroup);
    this.root.add(group);

    this.interactableMeshes.push(hitMesh);
    this.targets.push(target);
    this.colliders.push({ x: 0, z: 23.6, r: 0.95, id: 'command-chair' });
  }

  public buildExhibits(items: ExhibitItem[], locale: Locale, theme: 'dark' | 'light') {
    for (const item of items) {
      this.spawnExhibitPlinth(item, locale, theme);
    }
  }

  public spawnExhibitPlinth(
    item: ExhibitItem,
    locale: Locale,
    theme: 'dark' | 'light',
    isEphemeralDynamic = false,
  ) {
    const group = new THREE.Group();
    let [px, , pz] = item.position;

    if (isEphemeralDynamic) {
      const angleDeg = 294 + (this.ephemeralSlotsCount % 3) * 18;
      const rad = (angleDeg * Math.PI) / 180;
      const radius = 7.9 - Math.floor(this.ephemeralSlotsCount / 3) * 2.2;
      px = Math.sin(rad) * radius;
      pz = Math.cos(rad) * radius;
      this.ephemeralSlotsCount += 1;
    }

    group.position.set(px, 0, pz);

    const plinthMat = new THREE.MeshStandardMaterial({
      color: theme === 'dark' ? 0x1b2340 : 0xd5dcf0,
      roughness: 0.45,
      metalness: 0.25,
    });
    const isRestoredInitially = item.era === 'archive' || item.era === 'ephemeral';
    const ringMat = new THREE.MeshStandardMaterial({
      color: item.accentColor,
      emissive: item.accentColor,
      emissiveIntensity: isRestoredInitially ? 1.1 : 0.35,
      roughness: 0.25,
    });

    const baseGeo = new THREE.CylinderGeometry(0.68, 0.78, 0.96, 24);
    const ringGeo = new THREE.TorusGeometry(0.7, 0.04, 10, 32);
    ringGeo.rotateX(Math.PI / 2);
    const coneGeo = new THREE.CylinderGeometry(0.46, 0.66, 0.72, 24, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: item.accentColor,
      transparent: true,
      opacity: isRestoredInitially ? 0.16 : 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.disposables.push(plinthMat, ringMat, baseGeo, ringGeo, coneGeo, coneMat);

    const base = new THREE.Mesh(baseGeo, plinthMat);
    base.position.y = 0.48;
    base.castShadow = true;
    base.receiveShadow = true;

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.98;

    const holoCone = new THREE.Mesh(coneGeo, coneMat);
    holoCone.position.y = 1.34;

    const haloGeo = new THREE.RingGeometry(0.84, 1.02, 32);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: item.accentColor,
      transparent: true,
      opacity: isRestoredInitially ? 0.45 : 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.disposables.push(haloGeo, haloMat);
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.y = 0.02;

    const sculptureGroup = this.createSculpture(
      item.sculptureType,
      item.accentColor,
      isRestoredInitially,
    );
    sculptureGroup.position.y = 1.72;

    const hitGeo = new THREE.CylinderGeometry(0.95, 0.95, 2.5, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.disposables.push(hitGeo, hitMat);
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
      pedestalGroup: group,
      sculptureGroup,
      ringMesh: ring,
      haloMesh,
      restored: isRestoredInitially,
      baseY: 1.72,
      timeDimmed: false,
    });
  }

  private createSculpture(type: SculptureType, colorHex: string, restored: boolean): THREE.Group {
    const g = new THREE.Group();
    const mat = this.track(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: restored ? 0.68 : 0.22,
        roughness: 0.24,
        metalness: 0.58,
        transparent: !restored,
        opacity: restored ? 1 : 0.48,
        wireframe: !restored,
      }),
    );
    const secMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: colorHex,
        emissiveIntensity: restored ? 0.38 : 0.14,
        roughness: 0.18,
        metalness: 0.72,
        transparent: !restored,
        opacity: restored ? 0.96 : 0.42,
      }),
    );

    switch (type) {
      case 'turbine': {
        const rotor = new THREE.Group();
        const hub = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.15, 16, 16)), secMat);
        const bladeGeo = this.track(new THREE.BoxGeometry(0.09, 0.54, 0.035));
        for (let i = 0; i < 3; i++) {
          const b = new THREE.Mesh(bladeGeo, mat);
          const a = (i * Math.PI * 2) / 3;
          b.position.set(Math.sin(a) * 0.28, Math.cos(a) * 0.28, 0);
          b.rotation.z = -a;
          rotor.add(b);
        }
        const shroud = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.56, 0.025, 10, 32)), secMat);
        rotor.add(hub);
        g.add(rotor, shroud);
        this.sculptureSpinParts.push({ obj: rotor, axis: 'z', speed: 2.2 });
        break;
      }
      case 'orbital-solar': {
        const core = new THREE.Mesh(this.track(new THREE.OctahedronGeometry(0.18, 1)), secMat);
        const wingGeo = this.track(new THREE.BoxGeometry(0.46, 0.03, 0.24));
        const wingL = new THREE.Mesh(wingGeo, mat);
        wingL.position.x = -0.44;
        const wingR = new THREE.Mesh(wingGeo, mat);
        wingR.position.x = 0.44;
        const ring = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.48, 0.022, 8, 32)), secMat);
        ring.rotation.x = Math.PI / 2;
        const beam = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.04, 0.14, 0.52, 12)), secMat);
        beam.position.y = -0.34;
        g.add(core, wingL, wingR, ring, beam);
        this.sculptureSpinParts.push({ obj: ring, axis: 'z', speed: 1.4 });
        break;
      }
      case 'dna':
      case 'mrna': {
        const sphereGeo = this.track(new THREE.SphereGeometry(0.075, 12, 12));
        const rungGeo = this.track(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 8));
        rungGeo.rotateZ(Math.PI / 2);
        for (let i = -3; i <= 3; i++) {
          const y = i * 0.125;
          const a = i * 0.72;
          const s1 = new THREE.Mesh(sphereGeo, mat);
          s1.position.set(Math.cos(a) * 0.24, y, Math.sin(a) * 0.24);
          const s2 = new THREE.Mesh(sphereGeo, secMat);
          s2.position.set(-Math.cos(a) * 0.24, y, -Math.sin(a) * 0.24);
          const rung = new THREE.Mesh(rungGeo, secMat);
          rung.position.y = y;
          rung.rotation.y = -a;
          g.add(s1, s2, rung);
        }
        break;
      }
      case 'bci':
      case 'neural': {
        const brain = new THREE.Mesh(this.track(new THREE.IcosahedronGeometry(0.25, 1)), mat);
        const halo1 = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.44, 0.032, 10, 28)), secMat);
        halo1.rotation.x = Math.PI / 2.6;
        const halo2 = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.36, 0.02, 8, 24)), mat);
        halo2.rotation.y = Math.PI / 2.4;
        const nodeGeo = this.track(new THREE.SphereGeometry(0.042, 8, 8));
        for (let i = 0; i < 4; i++) {
          const ang = (i * Math.PI) / 2;
          const n = new THREE.Mesh(nodeGeo, secMat);
          n.position.set(Math.cos(ang) * 0.44, 0, Math.sin(ang) * 0.44);
          halo1.add(n);
        }
        g.add(brain, halo1, halo2);
        this.sculptureSpinParts.push({ obj: halo1, axis: 'z', speed: 1.5 });
        this.sculptureSpinParts.push({ obj: halo2, axis: 'x', speed: -1.1 });
        break;
      }
      case 'quantum':
      case 'agentic': {
        const core = new THREE.Mesh(this.track(new THREE.OctahedronGeometry(0.22, 1)), secMat);
        const ringGeo = this.track(new THREE.TorusGeometry(0.44, 0.028, 10, 32));
        for (let i = 0; i < 3; i++) {
          const ring = new THREE.Mesh(ringGeo, mat);
          ring.rotation.x = (i * Math.PI) / 3;
          ring.rotation.y = (i * Math.PI) / 4;
          g.add(ring);
          this.sculptureSpinParts.push({ obj: ring, axis: i % 2 === 0 ? 'x' : 'z', speed: 0.9 + i * 0.35 });
        }
        g.add(core);
        break;
      }
      case 'humanoid': {
        const head = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.14, 14, 14)), secMat);
        head.position.y = 0.36;
        const visor = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.18, 0.06, 0.08)), mat);
        visor.position.set(0, 0.37, 0.11);
        const body = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.16, 0.12, 0.38, 12)), mat);
        const core = new THREE.Mesh(this.track(new THREE.OctahedronGeometry(0.06, 0)), secMat);
        core.position.set(0, 0.05, 0.14);
        const armGeo = this.track(new THREE.BoxGeometry(0.075, 0.28, 0.075));
        const armL = new THREE.Mesh(armGeo, secMat);
        armL.position.set(-0.22, 0.02, 0);
        const armR = new THREE.Mesh(armGeo, secMat);
        armR.position.set(0.22, 0.02, 0);
        const baseRing = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.36, 0.02, 8, 28)), secMat);
        baseRing.rotation.x = Math.PI / 2;
        baseRing.position.y = -0.24;
        g.add(head, visor, body, core, armL, armR, baseRing);
        this.sculptureSpinParts.push({ obj: baseRing, axis: 'z', speed: 1.2 });
        break;
      }
      case 'vr-edu': {
        const visor = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.48, 0.22, 0.22)), mat);
        const lens = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.42, 0.12, 0.05)), secMat);
        lens.position.z = 0.12;
        const orbit1 = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.44, 0.026, 10, 28)), secMat);
        orbit1.rotation.x = Math.PI / 2.2;
        const orbit2 = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.36, 0.018, 8, 24)), mat);
        orbit2.rotation.y = Math.PI / 3;
        g.add(visor, lens, orbit1, orbit2);
        this.sculptureSpinParts.push({ obj: orbit1, axis: 'z', speed: 1.3 });
        break;
      }
      case 'telescope':
      case 'lunar-base': {
        const hex = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 6)), mat);
        hex.rotation.x = Math.PI / 3;
        const dish = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.24, 0.36, 8)), secMat);
        dish.position.z = 0.22;
        dish.rotation.x = -Math.PI / 2;
        const halo = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.48, 0.02, 8, 28)), secMat);
        g.add(hex, dish, halo);
        this.sculptureSpinParts.push({ obj: halo, axis: 'x', speed: 0.9 });
        break;
      }
      case 'n2i-moon': {
        const moon = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.28, 20, 20)), mat);
        const orbit1 = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.46, 0.03, 10, 32)), secMat);
        orbit1.rotation.x = Math.PI / 2.5;
        const sat = new THREE.Mesh(this.track(new THREE.OctahedronGeometry(0.06, 0)), secMat);
        sat.position.set(0.46, 0, 0);
        orbit1.add(sat);
        g.add(moon, orbit1);
        this.sculptureSpinParts.push({ obj: orbit1, axis: 'z', speed: 1.7 });
        break;
      }
      case 'bulb': {
        const glass = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.28, 18, 18)), mat);
        glass.position.y = 0.1;
        const filament = new THREE.Mesh(this.track(new THREE.TorusKnotGeometry(0.1, 0.02, 32, 8)), secMat);
        filament.position.y = 0.1;
        const screw = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.14, 0.12, 0.2, 12)), secMat);
        screw.position.y = -0.22;
        g.add(glass, filament, screw);
        this.sculptureSpinParts.push({ obj: filament, axis: 'y', speed: 1.6 });
        break;
      }
      default: {
        const oct = new THREE.Mesh(this.track(new THREE.OctahedronGeometry(0.32, 0)), mat);
        const halo = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.46, 0.028, 8, 28)), secMat);
        halo.rotation.x = Math.PI / 2.2;
        g.add(oct, halo);
        this.sculptureSpinParts.push({ obj: halo, axis: 'z', speed: 1.3 });
        break;
      }
    }

    return g;
  }

  private buildDefiPortals(locale: Locale, theme: 'dark' | 'light') {
    const portalAnglesDeg = [33, 57, 123, 147, 225];
    const radius = 10.2;

    const archGeo = new THREE.TorusGeometry(1.15, 0.11, 12, 32, Math.PI);
    const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.65, 12);
    const discGeo = new THREE.CircleGeometry(1.06, 32);
    const signGeo = new THREE.PlaneGeometry(2.6, 0.65); // Strict 4:1 ratio
    const hitGeo = new THREE.BoxGeometry(2.3, 3.0, 1.2);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.disposables.push(archGeo, postGeo, discGeo, signGeo, hitGeo, hitMat);

    DEFI_PLUGINS.slice(0, 5).forEach((plugin, index) => {
      const angleDeg = portalAnglesDeg[index] ?? 225;
      const rad = (angleDeg * Math.PI) / 180;
      const px = Math.sin(rad) * radius;
      const pz = Math.cos(rad) * radius;

      const portalGroup = new THREE.Group();
      portalGroup.position.set(px, 0, pz);
      portalGroup.lookAt(0, 0, 0);

      const frameMat = new THREE.MeshStandardMaterial({
        color: plugin.portalColor,
        emissive: plugin.portalColor,
        emissiveIntensity: 0.75,
        roughness: 0.25,
        metalness: 0.6,
      });
      const discMat = new THREE.MeshBasicMaterial({
        color: plugin.portalColor,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
      });
      this.disposables.push(frameMat, discMat);

      const postL = new THREE.Mesh(postGeo, frameMat);
      postL.position.set(-1.15, 0.825, 0);
      const postR = new THREE.Mesh(postGeo, frameMat);
      postR.position.set(1.15, 0.825, 0);
      const arch = new THREE.Mesh(archGeo, frameMat);
      arch.position.set(0, 1.65, 0);

      const disc = new THREE.Mesh(discGeo, discMat);
      disc.position.set(0, 1.6, 0);

      const signTex = createSignTexture(
        plugin.title[locale],
        plugin.sponsor ?? `Portal #${plugin.slot}`,
        plugin.portalColor,
        locale,
        theme,
      );
      const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true });
      this.disposables.push(signTex, signMat);

      const signMesh = new THREE.Mesh(signGeo, signMat);
      signMesh.position.set(0, 3.25, 0.08);

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.set(0, 1.5, 0);

      const target: InteractableTarget = {
        kind: 'portal',
        slug: plugin.slug,
        label: plugin.title[locale],
        accentColor: plugin.portalColor,
        position: [px, 0, pz],
      };
      hitMesh.userData.target = target;

      portalGroup.add(postL, postR, arch, disc, signMesh, hitMesh);
      this.root.add(portalGroup);

      this.interactableMeshes.push(hitMesh);
      this.targets.push(target);
      this.colliders.push({ x: px, z: pz, r: 1.25 });
      this.portalEntries.push({
        slug: plugin.slug,
        discMesh: disc,
        ringMesh: arch,
        signTexture: signTex,
        accentColor: plugin.portalColor,
        titleMap: plugin.title,
        subtitleMap: {
          fr: plugin.sponsor ?? `Portail #${plugin.slot}`,
          en: plugin.sponsor ?? `Portal #${plugin.slot}`,
          ar: plugin.sponsor ?? `بوابة #${plugin.slot}`,
        },
      });
    });
  }

  private buildEphemeralBay(locale: Locale, theme: 'dark' | 'light') {
    const rad = (315 * Math.PI) / 180;
    const px = Math.sin(rad) * 9.8;
    const pz = Math.cos(rad) * 9.8;

    const group = new THREE.Group();
    group.position.set(px, 0, pz);
    group.lookAt(0, 0, 0);

    const baseGeo = new THREE.CylinderGeometry(0.95, 1.05, 1.0, 24);
    const holoGeo = new THREE.OctahedronGeometry(0.45, 1);
    const signGeo = new THREE.PlaneGeometry(2.8, 0.7); // 4:1 ratio
    const hitGeo = new THREE.CylinderGeometry(1.1, 1.1, 2.6, 12);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x261f47,
      roughness: 0.35,
      metalness: 0.5,
    });
    const holoMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0xa855f7,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.5,
    });
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    const labelTitle =
      locale === 'ar'
        ? 'المعرض المؤقت'
        : locale === 'en'
          ? 'Ephemeral Gallery'
          : 'Exposition Éphémère';
    const labelSub =
      locale === 'ar'
        ? '+ أضف اختراعك لـ 2046'
        : locale === 'en'
          ? '+ Add your 2046 invention'
          : '+ Proposer une réussite';

    this.kioskSignTex = createSignTexture(labelTitle, labelSub, '#C084FC', locale, theme);
    const signMat = new THREE.MeshBasicMaterial({ map: this.kioskSignTex, transparent: true });
    this.disposables.push(baseGeo, holoGeo, signGeo, hitGeo, baseMat, holoMat, hitMat, this.kioskSignTex, signMat);

    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.5;
    this.kioskHolo = new THREE.Mesh(holoGeo, holoMat);
    this.kioskHolo.position.y = 1.65;

    const signMesh = new THREE.Mesh(signGeo, signMat);
    signMesh.position.set(0, 2.65, 0.1);

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = 1.3;

    const target: InteractableTarget = {
      kind: 'ephemeral-kiosk',
      id: 'ephemeral-kiosk',
      label: labelTitle,
      accentColor: '#C084FC',
      position: [px, 0, pz],
    };
    hitMesh.userData.target = target;

    group.add(base, this.kioskHolo, signMesh, hitMesh);
    this.root.add(group);
    this.interactableMeshes.push(hitMesh);
    this.targets.push(target);
    this.colliders.push({ x: px, z: pz, r: 1.35 });
  }

  private buildStarfield(theme: 'dark' | 'light') {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i * 137.5 * Math.PI) / 180;
      const r = 8 + (i % 24) * 1.1;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = 8.5 + (i % 9) * 1.2;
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
    this.disposables.push(geo, mat);
    this.starPoints = new THREE.Points(geo, mat);
    this.root.add(this.starPoints);
  }

  private buildGuideBeads() {
    const beadGeo = new THREE.SphereGeometry(0.08, 10, 10);
    const beadMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.75,
    });
    this.disposables.push(beadGeo, beadMat);
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(beadGeo, beadMat);
      m.position.set(0, 0.04, 0);
      m.visible = false;
      this.guideBeads.push(m);
      this.root.add(m);
    }
  }

  private buildWalkTargetIndicator() {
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
    this.disposables.push(outerGeo, innerGeo, mat);
    grp.add(new THREE.Mesh(outerGeo, mat), new THREE.Mesh(innerGeo, mat));
    grp.position.y = 0.026;
    grp.visible = false;
    this.walkTargetGroup = grp;
    this.root.add(grp);
  }

  public setWalkTargetIndicator(x: number, z: number, visible: boolean) {
    this.walkTargetActive = visible;
    if (!this.walkTargetGroup) return;
    this.walkTargetGroup.visible = visible;
    if (visible) {
      this.walkTargetGroup.position.set(x, 0.026, z);
    }
  }

  public setSeatedMode(seated: boolean) {
    this.seatedMode = seated;
  }

  public setRestoredProgress(ratio: number) {
    if (this.auroraRing && this.auroraRing.material instanceof THREE.MeshBasicMaterial) {
      this.auroraRing.material.opacity = 0.12 + ratio * 0.78;
      this.auroraRing.material.color.setHex(ratio >= 1 ? 0x53dbc9 : 0xffd166);
    }
    if (this.starPoints && this.starPoints.material instanceof THREE.PointsMaterial) {
      this.starPoints.material.size = 0.17 + ratio * 0.12;
    }
  }

  public setTimeWarpYear(year: number) {
    for (const entry of this.exhibitMap.values()) {
      const visibleInEra = entry.item.year <= year;
      entry.timeDimmed = !visibleInEra;
      entry.pedestalGroup.scale.setScalar(visibleInEra ? 1 : 0.88);
      if (entry.haloMesh.material instanceof THREE.MeshBasicMaterial) {
        entry.haloMesh.material.opacity = visibleInEra ? (entry.restored ? 0.45 : 0.2) : 0.05;
      }
    }
  }

  public triggerAnniversaryBurst() {
    if (this.burstPoints) {
      this.root.remove(this.burstPoints);
    }
    const count = 64;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.8;
      pos[i * 3] = 0;
      pos[i * 3 + 1] = 2.0;
      pos[i * 3 + 2] = 0;
      vel[i * 3] = Math.cos(a) * spd;
      vel[i * 3 + 1] = 3.2 + Math.random() * 3.0;
      vel[i * 3 + 2] = Math.sin(a) * spd;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffd166,
      size: 0.24,
      transparent: true,
      opacity: 1,
    });
    this.disposables.push(geo, mat);
    this.burstPoints = new THREE.Points(geo, mat);
    this.burstVelocities = vel;
    this.burstLife = 2.4;
    this.root.add(this.burstPoints);
  }

  public setExhibitRestored(id: string, animateFx: boolean) {
    const entry = this.exhibitMap.get(id);
    if (!entry) return;
    entry.restored = true;

    entry.sculptureGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        obj.material.wireframe = false;
        obj.material.transparent = false;
        obj.material.opacity = 1;
        obj.material.emissiveIntensity = 0.78;
      }
    });

    if (entry.ringMesh.material instanceof THREE.MeshStandardMaterial) {
      entry.ringMesh.material.emissiveIntensity = 1.25;
    }
    if (entry.haloMesh.material instanceof THREE.MeshBasicMaterial) {
      entry.haloMesh.material.opacity = 0.55;
    }

    if (animateFx) {
      const fx = { scale: 1 };
      animate(fx, {
        scale: [
          { to: 1.45, duration: 280, ease: 'out(3)' },
          { to: 1, duration: 480, ease: 'out(4)' },
        ],
        onUpdate: () => {
          entry.sculptureGroup.scale.setScalar(fx.scale);
        },
      });

      // Spawn golden beam from exhibit to Central Monolith
      const start = new THREE.Vector3(entry.item.position[0], 2.2, entry.item.position[2]);
      const end = new THREE.Vector3(0, 2.2, 0);
      const dist = start.distanceTo(end);
      const beamGeo = new THREE.CylinderGeometry(0.05, 0.05, dist, 8);
      const beamMat = new THREE.MeshBasicMaterial({
        color: entry.item.accentColor,
        transparent: true,
        opacity: 0.9,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.copy(start).lerp(end, 0.5);
      beam.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        end.clone().sub(start).normalize(),
      );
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
  }

  public updateTVScreen(
    locale: Locale,
    theme: 'dark' | 'light',
    headline: string,
    creditsText: string,
    quantumPct: number,
  ) {
    this.tvHeadline = headline;
    this.tvCredits = creditsText;
    this.tvQuantumPct = quantumPct;
    if (this.giantTVTex) {
      updateGiantTVTexture(this.giantTVTex, locale, theme, headline, creditsText, quantumPct);
    }
  }

  public updateLocaleAndTheme(locale: Locale, theme: 'dark' | 'light') {
    for (const hs of this.hallSigns) {
      updateSignTexture(
        hs.signTexture,
        hs.hall.title[locale],
        hs.hall.subtitle[locale],
        hs.hall.color,
        locale,
        theme,
      );
    }
    for (const pe of this.portalEntries) {
      updateSignTexture(
        pe.signTexture,
        pe.titleMap[locale],
        pe.subtitleMap[locale],
        pe.accentColor,
        locale,
        theme,
      );
    }
    if (this.kioskSignTex) {
      const labelTitle =
        locale === 'ar'
          ? 'المعرض المؤقت'
          : locale === 'en'
            ? 'Ephemeral Gallery'
            : 'Exposition Éphémère';
      const labelSub =
        locale === 'ar'
          ? '+ أضف اختراعك لـ 2046'
          : locale === 'en'
            ? '+ Add your 2046 invention'
            : '+ Proposer une réussite';
      updateSignTexture(this.kioskSignTex, labelTitle, labelSub, '#C084FC', locale, theme);
    }
    if (this.giantTVTex) {
      updateGiantTVTexture(
        this.giantTVTex,
        locale,
        theme,
        this.tvHeadline,
        this.tvCredits,
        this.tvQuantumPct,
      );
    }

    for (const t of this.targets) {
      if (t.kind === 'exhibit') {
        const entry = this.exhibitMap.get(t.id);
        if (entry) t.label = entry.item.title[locale] ?? entry.item.title.fr;
      } else if (t.kind === 'portal') {
        const portal = this.portalEntries.find((p) => p.slug === t.slug);
        if (portal) t.label = portal.titleMap[locale];
      } else if (t.kind === 'monolith-oracle') {
        t.label =
          locale === 'ar'
            ? 'ذكاء 2046 الغامض'
            : locale === 'en'
              ? '2046 AI Oracle'
              : 'Oracle IA 2046';
      } else if (t.kind === 'command-chair') {
        t.label =
          locale === 'ar'
            ? 'صالة الوكيل والتلفاز 3D'
            : locale === 'en'
              ? '3D AI & TV Lounge'
              : 'Salon IA & TV 3D';
      } else {
        t.label =
          locale === 'ar'
            ? 'المعرض المؤقت'
            : locale === 'en'
              ? 'Ephemeral Gallery'
              : 'Exposition Éphémère';
      }
    }

    this.wallMaterial.color.setHex(theme === 'dark' ? 0x161d36 : 0xe8ecf8);
    this.pillarMaterial.color.setHex(theme === 'dark' ? 0x222c4f : 0xcbd4ee);
  }

  public updateAnimations(
    elapsed: number,
    dt: number,
    motionPaused: boolean,
    playerX: number,
    playerZ: number,
  ) {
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
      if (pe.discMesh.material instanceof THREE.MeshBasicMaterial) {
        pe.discMesh.material.opacity = 0.24 + Math.sin(elapsed * 2.6) * 0.09;
      }
    }
    if (this.starPoints) {
      this.starPoints.rotation.y += dt * 0.015;
    }
    if (this.walkTargetGroup && this.walkTargetActive) {
      const pulse = 0.92 + Math.sin(elapsed * 6.5) * 0.14;
      this.walkTargetGroup.scale.setScalar(pulse);
    }

    // Update subtle floor guide beads toward nearest unrestored future exhibit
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

    if (nearestUnrestored && minD > 3.0) {
      const tx = nearestUnrestored.item.position[0];
      const tz = nearestUnrestored.item.position[2];
      const dirX = tx - playerX;
      const dirZ = tz - playerZ;
      const len = Math.hypot(dirX, dirZ) || 1;
      const ux = dirX / len;
      const uz = dirZ / len;

      this.guideBeads.forEach((bead, idx) => {
        bead.visible = true;
        const stepDist = 1.15 + idx * 0.65;
        const clampedDist = Math.min(stepDist, Math.max(0.8, minD - 1.2));
        bead.position.set(
          playerX + ux * clampedDist,
          0.035 + Math.sin(elapsed * 4 - idx * 0.6) * 0.015,
          playerZ + uz * clampedDist,
        );
      });
    } else {
      for (const bead of this.guideBeads) bead.visible = false;
    }
  }

  public findNearestTarget(px: number, pz: number, maxDist = 3.2): InteractableTarget | null {
    let best: InteractableTarget | null = null;
    let bestDist = maxDist;
    for (const t of this.targets) {
      const d = Math.hypot(t.position[0] - px, t.position[2] - pz);
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    return best;
  }

  public clampPlayerPosition(x: number, z: number): [number, number] {
    let nx = x;
    let nz = z;

    for (const c of this.colliders) {
      if (this.seatedMode && c.id === 'command-chair') continue;
      const dx = nx - c.x;
      const dz = nz - c.z;
      const dist = Math.hypot(dx, dz);
      if (dist < c.r) {
        const ang = dist > 0.0001 ? Math.atan2(dz, dx) : 0;
        nx = c.x + Math.cos(ang) * c.r;
        nz = c.z + Math.sin(ang) * c.r;
      }
    }

    const r = Math.hypot(nx, nz);
    const inNorth = Math.abs(nx) <= 3.7 && nz <= -9.5 && nz >= -26.5;
    const inSouth = Math.abs(nx) <= 3.7 && nz >= 9.5 && nz <= 26.2;
    const inEast = Math.abs(nz) <= 3.7 && nx >= 9.5 && nx <= 26.5;
    const inWest = Math.abs(nz) <= 3.7 && nx <= -9.5 && nx >= -26.5;

    if (r <= 10.4 || inNorth || inSouth || inEast || inWest) {
      return [nx, nz];
    }

    if (Math.abs(nx) <= 4.3 && nz < -9.5) {
      return [Math.max(-3.7, Math.min(3.7, nx)), Math.max(-26.5, nz)];
    }
    if (Math.abs(nx) <= 4.3 && nz > 9.5) {
      return [Math.max(-3.7, Math.min(3.7, nx)), Math.min(26.2, nz)];
    }
    if (Math.abs(nz) <= 4.3 && nx > 9.5) {
      return [Math.min(26.5, nx), Math.max(-3.7, Math.min(3.7, nz))];
    }
    if (Math.abs(nz) <= 4.3 && nx < -9.5) {
      return [Math.max(-26.5, nx), Math.max(-3.7, Math.min(3.7, nz))];
    }

    const scale = 10.4 / Math.max(r, 0.001);
    return [nx * scale, nz * scale];
  }

  /**
   * Smooth sliding physics resolution: projects colliding normal component out of velocity
   * so momentum carries smoothly around pedestals, monoliths, and hall walls.
   */
  public resolvePlayerMovement(
    nextX: number,
    nextZ: number,
    vx: number,
    vz: number,
  ): { x: number; z: number; vx: number; vz: number } {
    let rvx = vx;
    let rvz = vz;
    for (const c of this.colliders) {
      if (this.seatedMode && c.id === 'command-chair') continue;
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
    const [cx, cz] = this.clampPlayerPosition(nextX, nextZ);
    if (Math.abs(cx - nextX) > 0.001) rvx *= 0.2;
    if (Math.abs(cz - nextZ) > 0.001) rvz *= 0.2;
    return { x: cx, z: cz, vx: rvx, vz: rvz };
  }

  public clampCameraPosition = (cx: number, cz: number): [number, number] => {
    const r = Math.hypot(cx, cz);
    const inNorth = Math.abs(cx) <= 3.9 && cz <= -9.0 && cz >= -26.8;
    const inSouth = Math.abs(cx) <= 3.9 && cz >= 9.0 && cz <= 26.8;
    const inEast = Math.abs(cz) <= 3.9 && cx >= 9.0 && cx <= 26.8;
    const inWest = Math.abs(cz) <= 3.9 && cx <= -9.0 && cx >= -26.8;

    if (r <= 11.1 || inNorth || inSouth || inEast || inWest) {
      return [cx, cz];
    }
    if (Math.abs(cx) <= 4.4 && cz < -9.0) {
      return [Math.max(-3.9, Math.min(3.9, cx)), Math.max(-26.8, cz)];
    }
    if (Math.abs(cx) <= 4.4 && cz > 9.0) {
      return [Math.max(-3.9, Math.min(3.9, cx)), Math.min(26.8, cz)];
    }
    if (Math.abs(cz) <= 4.4 && cx > 9.0) {
      return [Math.min(26.8, cx), Math.max(-3.9, Math.min(3.9, cz))];
    }
    if (Math.abs(cz) <= 4.4 && cx < -9.0) {
      return [Math.max(-26.8, cx), Math.max(-3.9, Math.min(3.9, cz))];
    }
    const scale = 11.1 / Math.max(r, 0.001);
    return [cx * scale, cz * scale];
  };

  public detectZone(x: number, z: number) {
    if (z < -11.5 && Math.abs(x) < 5) return 'climate' as const;
    if (z > 11.5 && Math.abs(x) < 5) return 'tech' as const;
    if (x > 11.5 && Math.abs(z) < 5) return 'health' as const;
    if (x < -11.5 && Math.abs(z) < 5) return 'insolite' as const;
    return 'rotunda' as const;
  }

  public dispose() {
    for (const d of this.disposables) d.dispose();
  }
}
