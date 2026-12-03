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
  createRotundaCompassTexture,
  createSignTexture,
  updateSignTexture,
} from './ProceduralMaterials';

interface AnimatedExhibitEntry {
  item: ExhibitItem;
  sculptureGroup: THREE.Group;
  ringMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  restored: boolean;
  baseY: number;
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
}

export class MuseumBuilder {
  public readonly root = new THREE.Group();
  public readonly interactableMeshes: THREE.Object3D[] = [];

  private exhibitMap = new Map<string, AnimatedExhibitEntry>();
  private portalEntries: PortalEntry[] = [];
  private hallSigns: HallSignEntry[] = [];
  private ephemeralSlotsCount = 0;
  private colliders: ColliderCircle[] = [];
  private targets: InteractableTarget[] = [];

  private monolithRings: THREE.Mesh[] = [];
  private starPoints: THREE.Points | null = null;
  private kioskHolo: THREE.Mesh | null = null;
  private kioskSignTex: THREE.CanvasTexture | null = null;

  private floorMaterial!: THREE.MeshStandardMaterial;
  private wallMaterial!: THREE.MeshStandardMaterial;
  private pillarMaterial!: THREE.MeshStandardMaterial;
  private compassMaterial!: THREE.MeshBasicMaterial;
  private floorTexture!: THREE.CanvasTexture;
  private compassTexture!: THREE.CanvasTexture;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(locale: Locale, theme: 'dark' | 'light') {
    this.buildMaterials(theme);
    this.buildRotundaAndHalls(locale, theme);
    this.buildCentralMonolith();
    this.buildExhibits(EXHIBITS, locale, theme);
    this.buildDefiPortals(locale, theme);
    this.buildEphemeralBay(locale, theme);
    this.buildStarfield(theme);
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
    // Rotunda floor (top surface strictly at y = 0)
    const rotundaFloorGeo = new THREE.CylinderGeometry(12.2, 12.2, 0.2, 64);
    const rotundaFloor = new THREE.Mesh(rotundaFloorGeo, this.floorMaterial);
    rotundaFloor.position.y = -0.1;
    rotundaFloor.receiveShadow = true;
    this.root.add(rotundaFloor);
    this.disposables.push(rotundaFloorGeo);

    // Compass decal at y = 0.015 (no z-fighting)
    const compassGeo = new THREE.CircleGeometry(9.8, 64);
    compassGeo.rotateX(-Math.PI / 2);
    const compassMesh = new THREE.Mesh(compassGeo, this.compassMaterial);
    compassMesh.position.y = 0.015;
    this.root.add(compassMesh);
    this.disposables.push(compassGeo);

    // 4 curved Rotunda perimeter wall bays between the 4 cardinal corridors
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

    // Overhead Rotunda dome ring
    const ringGeo = new THREE.TorusGeometry(11.9, 0.28, 12, 64);
    ringGeo.rotateX(Math.PI / 2);
    const domeRing = new THREE.Mesh(ringGeo, this.pillarMaterial);
    domeRing.position.y = 7.6;
    this.root.add(domeRing);
    this.disposables.push(ringGeo);

    // 8 Architectural Pillars framing the 4 hall entrances cleanly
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

    // Build 4 Cardinal Halls (length 17m from r=10.6 to r=27.6, width 9.0m)
    const hallFloorGeo = new THREE.BoxGeometry(9.0, 0.2, 17.2);
    const sideWallGeo = new THREE.BoxGeometry(0.4, 6.2, 17.2);
    const backWallGeo = new THREE.BoxGeometry(9.4, 6.2, 0.4);
    const ribGeo = new THREE.BoxGeometry(9.0, 0.26, 0.32);
    const coveGeo = new THREE.BoxGeometry(0.14, 0.14, 16.4);
    const signPlaneGeo = new THREE.PlaneGeometry(4.0, 1.0); // Strict 4:1 ratio!
    this.disposables.push(hallFloorGeo, sideWallGeo, backWallGeo, ribGeo, coveGeo, signPlaneGeo);

    for (const hall of HALLS) {
      const hallGroup = new THREE.Group();
      const accentMat = new THREE.MeshStandardMaterial({
        color: hall.color,
        emissive: hall.color,
        emissiveIntensity: 0.9,
        roughness: 0.3,
      });
      this.disposables.push(accentMat);

      const floor = new THREE.Mesh(hallFloorGeo, this.floorMaterial);
      floor.position.set(0, -0.1, 19.2);
      floor.receiveShadow = true;

      const leftWall = new THREE.Mesh(sideWallGeo, this.wallMaterial);
      leftWall.position.set(-4.5, 3.1, 19.2);
      leftWall.receiveShadow = true;

      const rightWall = new THREE.Mesh(sideWallGeo, this.wallMaterial);
      rightWall.position.set(4.5, 3.1, 19.2);
      rightWall.receiveShadow = true;

      const endWall = new THREE.Mesh(backWallGeo, this.wallMaterial);
      endWall.position.set(0, 3.1, 27.6);
      endWall.receiveShadow = true;

      // Emissive architectural light strips
      const coveL = new THREE.Mesh(coveGeo, accentMat);
      coveL.position.set(-4.22, 5.8, 19.2);
      const coveR = new THREE.Mesh(coveGeo, accentMat);
      coveR.position.set(4.22, 5.8, 19.2);

      // Ceiling ribs
      for (const zPos of [12.5, 17.0, 21.5, 26.0]) {
        const rib = new THREE.Mesh(ribGeo, this.pillarMaterial);
        rib.position.set(0, 6.08, zPos);
        hallGroup.add(rib);
      }

      // Entrance Sign Lintel (4:1 ratio -> 4.0 x 1.0 facing Rotunda at -Z local)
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
      signMesh.rotation.y = Math.PI; // Faces back toward center (0,0,0)

      this.hallSigns.push({ hall, signTexture: signTex });
      hallGroup.add(floor, leftWall, rightWall, endWall, coveL, coveR, signMesh);

      // Rotate hall group around origin according to cardinal direction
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

  private buildCentralMonolith() {
    const group = new THREE.Group();
    const baseGeo = new THREE.CylinderGeometry(1.75, 1.95, 0.35, 32);
    const pillarGeo = new THREE.OctahedronGeometry(0.65, 1);
    const ringGeo1 = new THREE.TorusGeometry(1.35, 0.045, 12, 48);
    const ringGeo2 = new THREE.TorusGeometry(1.05, 0.035, 12, 48);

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

    this.disposables.push(baseGeo, pillarGeo, ringGeo1, ringGeo2, baseMat, coreMat, ringMat);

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

    this.monolithRings.push(ring1, ring2);
    group.add(base, core, ring1, ring2);
    this.root.add(group);
    this.colliders.push({ x: 0, z: 0, r: 2.25 });
  }

  public buildExhibits(items: ExhibitItem[], locale: Locale, theme: 'dark' | 'light') {
    for (const item of items) {
      this.spawnExhibitPlinth(item, locale, theme);
    }
  }

  public spawnExhibitPlinth(item: ExhibitItem, locale: Locale, theme: 'dark' | 'light', isEphemeralDynamic = false) {
    const group = new THREE.Group();
    let [px, , pz] = item.position;

    if (isEphemeralDynamic) {
      // Place in Ephemeral Bay cleanly with >= 2.4m spacing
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

    this.disposables.push(plinthMat, ringMat, baseGeo, ringGeo);

    const base = new THREE.Mesh(baseGeo, plinthMat);
    base.position.y = 0.48;
    base.castShadow = true;
    base.receiveShadow = true;

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.98;

    // Ground aura halo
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

    // Sculpture atop pedestal
    const sculptureGroup = this.createSculpture(
      item.sculptureType,
      item.accentColor,
      isRestoredInitially,
    );
    sculptureGroup.position.y = 1.68;

    // Invisible larger hit cylinder for effortless click/tap raycasting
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

    group.add(base, ring, haloMesh, sculptureGroup, hitMesh);
    this.root.add(group);

    this.interactableMeshes.push(hitMesh);
    this.targets.push(targetData);
    this.colliders.push({ x: px, z: pz, r: 1.15 });

    this.exhibitMap.set(item.id, {
      item,
      sculptureGroup,
      ringMesh: ring,
      haloMesh,
      restored: isRestoredInitially,
      baseY: 1.68,
    });
  }

  private createSculpture(type: SculptureType, colorHex: string, restored: boolean): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: restored ? 0.65 : 0.2,
      roughness: 0.25,
      metalness: 0.55,
      transparent: !restored,
      opacity: restored ? 1 : 0.45,
      wireframe: !restored,
    });
    const secMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: colorHex,
      emissiveIntensity: restored ? 0.35 : 0.12,
      roughness: 0.2,
      metalness: 0.7,
      transparent: !restored,
      opacity: restored ? 0.95 : 0.4,
    });
    this.disposables.push(mat, secMat);

    switch (type) {
      case 'turbine': {
        const hub = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), secMat);
        const bladeGeo = new THREE.BoxGeometry(0.1, 0.52, 0.04);
        for (let i = 0; i < 3; i++) {
          const b = new THREE.Mesh(bladeGeo, mat);
          const a = (i * Math.PI * 2) / 3;
          b.position.set(Math.sin(a) * 0.28, Math.cos(a) * 0.28, 0);
          b.rotation.z = -a;
          g.add(b);
        }
        g.add(hub);
        break;
      }
      case 'dna':
      case 'mrna': {
        const sphereGeo = new THREE.SphereGeometry(0.085, 12, 12);
        for (let i = -3; i <= 3; i++) {
          const y = i * 0.13;
          const a = i * 0.75;
          const s1 = new THREE.Mesh(sphereGeo, mat);
          s1.position.set(Math.cos(a) * 0.24, y, Math.sin(a) * 0.24);
          const s2 = new THREE.Mesh(sphereGeo, secMat);
          s2.position.set(-Math.cos(a) * 0.24, y, -Math.sin(a) * 0.24);
          g.add(s1, s2);
        }
        break;
      }
      case 'fusion':
      case 'neural': {
        const torus = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.11, 14, 32), mat);
        const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), secMat);
        g.add(torus, core);
        break;
      }
      case 'telescope':
      case 'lunar-base': {
        const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 6), mat);
        hex.rotation.x = Math.PI / 3;
        const dish = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.38, 6), secMat);
        dish.position.z = 0.22;
        dish.rotation.x = -Math.PI / 2;
        g.add(hex, dish);
        break;
      }
      case 'n2i-moon': {
        const moon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), mat);
        const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 10, 32), secMat);
        orbit.rotation.x = Math.PI / 2.5;
        g.add(moon, orbit);
        break;
      }
      case 'bulb': {
        const glass = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 18), mat);
        glass.position.y = 0.1;
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.2, 12), secMat);
        screw.position.y = -0.22;
        g.add(glass, screw);
        break;
      }
      default: {
        const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 8, 28), secMat);
        halo.rotation.x = Math.PI / 2.2;
        g.add(oct, halo);
        break;
      }
    }

    return g;
  }

  private buildDefiPortals(locale: Locale, theme: 'dark' | 'light') {
    // 5 non-overlapping diagonal positions along Rotunda wall bays
    const portalAnglesDeg = [33, 57, 123, 147, 225];
    const radius = 10.2;

    const archGeo = new THREE.TorusGeometry(1.15, 0.11, 12, 32, Math.PI);
    const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.65, 12);
    const discGeo = new THREE.CircleGeometry(1.06, 32);
    const signGeo = new THREE.PlaneGeometry(2.6, 0.65); // Strict 4:1 ratio!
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
      portalGroup.lookAt(0, 0, 0); // +Z faces directly into the center of Rotunda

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
    const count = 240;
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
      size: 0.16,
      transparent: true,
      opacity: theme === 'dark' ? 0.78 : 0.35,
    });
    this.disposables.push(geo, mat);
    this.starPoints = new THREE.Points(geo, mat);
    this.root.add(this.starPoints);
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
        obj.material.emissiveIntensity = 0.75;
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

    // Update target labels
    for (const t of this.targets) {
      if (t.kind === 'exhibit') {
        const entry = this.exhibitMap.get(t.id);
        if (entry) t.label = entry.item.title[locale] ?? entry.item.title.fr;
      } else if (t.kind === 'portal') {
        const portal = this.portalEntries.find((p) => p.slug === t.slug);
        if (portal) t.label = portal.titleMap[locale];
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

  public updateAnimations(elapsed: number, dt: number, motionPaused: boolean) {
    if (motionPaused) return;

    for (const entry of this.exhibitMap.values()) {
      const speed = entry.restored ? 0.65 : 1.15;
      entry.sculptureGroup.rotation.y += dt * speed;
      entry.sculptureGroup.position.y = entry.baseY + Math.sin(elapsed * 1.8 + entry.item.year) * 0.08;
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

    // 1. Push out of solid obstacle colliders
    for (const c of this.colliders) {
      const dx = nx - c.x;
      const dz = nz - c.z;
      const dist = Math.hypot(dx, dz);
      if (dist < c.r) {
        const ang = dist > 0.0001 ? Math.atan2(dz, dx) : 0;
        nx = c.x + Math.cos(ang) * c.r;
        nz = c.z + Math.sin(ang) * c.r;
      }
    }

    // 2. Check walkable region: Rotunda (r <= 10.4) OR one of 4 corridors
    const r = Math.hypot(nx, nz);
    const inNorth = Math.abs(nx) <= 3.7 && nz <= -9.5 && nz >= -26.5;
    const inSouth = Math.abs(nx) <= 3.7 && nz >= 9.5 && nz <= 26.5;
    const inEast = Math.abs(nz) <= 3.7 && nx >= 9.5 && nx <= 26.5;
    const inWest = Math.abs(nz) <= 3.7 && nx <= -9.5 && nx >= -26.5;

    if (r <= 10.4 || inNorth || inSouth || inEast || inWest) {
      return [nx, nz];
    }

    // Clamp back to nearest walkable region (corridor vs rotunda)
    if (Math.abs(nx) <= 4.3 && nz < -9.5) {
      return [Math.max(-3.7, Math.min(3.7, nx)), Math.max(-26.5, nz)];
    }
    if (Math.abs(nx) <= 4.3 && nz > 9.5) {
      return [Math.max(-3.7, Math.min(3.7, nx)), Math.min(26.5, nz)];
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
