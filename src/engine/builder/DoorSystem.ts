import * as THREE from 'three';
import type { HallDefinition, HallId } from '@/data/types';
import type { Locale } from '@/i18n/config';
import type { DoorControlMode, InteractableTarget } from '../types';
import { soundEngine } from '../SoundEngine';
import type { Disposable, HallDoorEntry } from './types';

export interface SharedDoorAssets {
  doorStileGeo: THREE.BoxGeometry;
  doorTopRailGeo: THREE.BoxGeometry;
  doorBotRailGeo: THREE.BoxGeometry;
  doorMidBarGeo: THREE.BoxGeometry;
  doorGlassGeo: THREE.BoxGeometry;
  doorEdgeStripGeo: THREE.BoxGeometry;
  doorHitGeo: THREE.BoxGeometry;
  doorFrameMat: THREE.MeshStandardMaterial;
  doorGlassMat: THREE.MeshStandardMaterial;
  doorHitMat: THREE.MeshBasicMaterial;
}

/** Creates shared geometries and materials reused by all 4 sliding glass hall airlocks. */
export function createSharedDoorAssets(disposables: Disposable[]): SharedDoorAssets {
  const assets: SharedDoorAssets = {
    doorStileGeo: new THREE.BoxGeometry(0.18, 4.35, 0.14),
    doorTopRailGeo: new THREE.BoxGeometry(2.78, 0.24, 0.14),
    doorBotRailGeo: new THREE.BoxGeometry(2.78, 0.32, 0.14),
    doorMidBarGeo: new THREE.BoxGeometry(2.42, 0.08, 0.13),
    doorGlassGeo: new THREE.BoxGeometry(2.42, 3.82, 0.06),
    doorEdgeStripGeo: new THREE.BoxGeometry(0.1, 4.15, 0.18),
    doorHitGeo: new THREE.BoxGeometry(5.8, 4.4, 2.6),
    doorFrameMat: new THREE.MeshStandardMaterial({
      color: 0x10172c,
      roughness: 0.35,
      metalness: 0.65,
    }),
    doorGlassMat: new THREE.MeshStandardMaterial({
      color: 0x74e7ff,
      emissive: 0x1a5f7a,
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.2,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
    doorHitMat: new THREE.MeshBasicMaterial({ visible: false }),
  };

  disposables.push(
    assets.doorStileGeo,
    assets.doorTopRailGeo,
    assets.doorBotRailGeo,
    assets.doorMidBarGeo,
    assets.doorGlassGeo,
    assets.doorEdgeStripGeo,
    assets.doorHitGeo,
    assets.doorFrameMat,
    assets.doorGlassMat,
    assets.doorHitMat,
  );

  return assets;
}

function buildDoorLeaf(
  assets: SharedDoorAssets,
  centerX: number,
  stripX: number,
  edgeMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const leaf = new THREE.Group();
  leaf.position.set(centerX, 2.18, 17.8);

  const stileL = new THREE.Mesh(assets.doorStileGeo, assets.doorFrameMat);
  stileL.position.x = -1.3;
  const stileR = new THREE.Mesh(assets.doorStileGeo, assets.doorFrameMat);
  stileR.position.x = 1.3;
  const railTop = new THREE.Mesh(assets.doorTopRailGeo, assets.doorFrameMat);
  railTop.position.y = 2.055;
  const railBot = new THREE.Mesh(assets.doorBotRailGeo, assets.doorFrameMat);
  railBot.position.y = -2.015;
  const midBar = new THREE.Mesh(assets.doorMidBarGeo, assets.doorFrameMat);
  midBar.position.y = -0.15;
  const glass = new THREE.Mesh(assets.doorGlassGeo, assets.doorGlassMat);
  const strip = new THREE.Mesh(assets.doorEdgeStripGeo, edgeMat);
  strip.position.x = stripX;

  leaf.add(stileL, stileR, railTop, railBot, midBar, glass, strip);
  return leaf;
}

/** Formats localized open/close action prompt label for a hall's airlock door. */
export function formatDoorLabel(locale: Locale, hall: HallDefinition, isOpen: boolean): string {
  const hallName = hall.title[locale].split(',')[0].split('&')[0].trim();
  if (locale === 'ar') return `${isOpen ? 'إغلاق الباب' : 'فتح الباب'} — ${hallName}`;
  if (locale === 'en') return `${isOpen ? 'Close Door' : 'Open Door'} — ${hallName}`;
  return `${isOpen ? 'Fermer' : 'Ouvrir'} — ${hallName}`;
}

/** Manages sliding glass hall airlocks (`auto` proximity vs `button` toggle) and animation state. */
export class DoorSystem {
  public readonly entries: HallDoorEntry[] = [];
  private mode: DoorControlMode;

  constructor(initialMode: DoorControlMode) {
    this.mode = initialMode;
  }

  public setMode(mode: DoorControlMode): void {
    this.mode = mode;
  }

  public getMode(): DoorControlMode {
    return this.mode;
  }

  /** Builds a sliding twin-leaf hall door and registers it into `interactableMeshes` and `targets`. */
  public addHallDoor(
    hall: HallDefinition,
    hallGroup: THREE.Group,
    assets: SharedDoorAssets,
    locale: Locale,
    interactableMeshes: THREE.Object3D[],
    targets: InteractableTarget[],
    disposables: Disposable[],
  ): void {
    const statusMat = new THREE.MeshStandardMaterial({
      color: 0xf9ab00,
      emissive: 0xf9ab00,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    disposables.push(statusMat);

    const leftLeaf = buildDoorLeaf(assets, -1.39, 1.32, statusMat);
    const rightLeaf = buildDoorLeaf(assets, 1.39, -1.32, statusMat);

    const worldX = hall.direction === 'east' ? 17.8 : hall.direction === 'west' ? -17.8 : 0;
    const worldZ = hall.direction === 'south' ? 17.8 : hall.direction === 'north' ? -17.8 : 0;

    const doorTarget: InteractableTarget & { kind: 'door' } = {
      kind: 'door',
      hallId: hall.id,
      isOpen: false,
      label: formatDoorLabel(locale, hall, false),
      accentColor: hall.color,
      position: [worldX, 0, worldZ],
    };

    const doorHitMesh = new THREE.Mesh(assets.doorHitGeo, assets.doorHitMat);
    doorHitMesh.position.set(0, 2.2, 17.8);
    doorHitMesh.userData.target = doorTarget;

    hallGroup.add(leftLeaf, rightLeaf, doorHitMesh);
    interactableMeshes.push(doorHitMesh);
    targets.push(doorTarget);

    this.entries.push({
      hall,
      worldPos: [worldX, worldZ],
      axis: hall.direction === 'east' || hall.direction === 'west' ? 'x' : 'z',
      sign: hall.direction === 'south' || hall.direction === 'east' ? 1 : -1,
      leftLeaf,
      rightLeaf,
      statusMat,
      hitMesh: doorHitMesh,
      targetData: doorTarget,
      openProgress: 0,
      targetOpen: 0,
      autoCloseTimer: 0,
    });
  }

  public openDoorForHall(hallId: HallId, locale: Locale): void {
    const door = this.entries.find((d) => d.hall.id === hallId);
    if (!door) return;
    if (door.targetOpen !== 1) {
      door.targetOpen = 1;
      door.openProgress = Math.max(door.openProgress, 0.85);
      door.targetData.isOpen = true;
      door.targetData.label = formatDoorLabel(locale, door.hall, true);
      soundEngine.playDoorToggle(true);
    }
    door.autoCloseTimer = 4.0;
  }

  public toggleDoor(hallId: HallId, locale: Locale): boolean {
    const door = this.entries.find((d) => d.hall.id === hallId);
    if (!door) return false;
    const nextOpen = door.targetOpen === 1 ? 0 : 1;
    door.targetOpen = nextOpen;
    door.autoCloseTimer = nextOpen === 1 ? 4.0 : 0;
    door.targetData.isOpen = nextOpen === 1;
    door.targetData.label = formatDoorLabel(locale, door.hall, nextOpen === 1);
    soundEngine.playDoorToggle(nextOpen === 1);
    return nextOpen === 1;
  }

  public refreshLabels(locale: Locale): void {
    for (const door of this.entries) {
      door.targetData.label = formatDoorLabel(locale, door.hall, door.targetOpen === 1);
    }
  }

  public update(
    dt: number,
    motionPaused: boolean,
    playerX: number,
    playerZ: number,
    locale: Locale,
    remotePlayers: Array<{ x: number; z: number; viewMode: '3d' | '2d'; activeDefi: string | null }>,
    onAutoDoorOpened?: (hallId: HallId) => void,
  ): void {
    for (const d of this.entries) {
      let minDist = Math.hypot(d.worldPos[0] - playerX, d.worldPos[1] - playerZ);
      for (const peer of remotePlayers) {
        if (peer.viewMode !== '3d' || peer.activeDefi) continue;
        const pd = Math.hypot(d.worldPos[0] - peer.x, d.worldPos[1] - peer.z);
        if (pd < minDist) minDist = pd;
      }

      if (this.mode === 'auto') {
        if (minDist < 3.85) {
          if (d.targetOpen !== 1) {
            d.targetOpen = 1;
            d.targetData.isOpen = true;
            d.targetData.label = formatDoorLabel(locale, d.hall, true);
            soundEngine.playDoorToggle(true);
            if (Math.hypot(d.worldPos[0] - playerX, d.worldPos[1] - playerZ) < 3.85) {
              onAutoDoorOpened?.(d.hall.id);
            }
          }
          d.autoCloseTimer = 3.2;
        } else if (d.targetOpen === 1 && minDist >= 4.4) {
          d.autoCloseTimer = Math.max(0, d.autoCloseTimer - dt);
          if (d.autoCloseTimer === 0) {
            d.targetOpen = 0;
            d.targetData.isOpen = false;
            d.targetData.label = formatDoorLabel(locale, d.hall, false);
            soundEngine.playDoorToggle(false);
          }
        }
      }

      const step = motionPaused ? 1 : Math.min(1, dt * 6.5);
      d.openProgress += (d.targetOpen - d.openProgress) * step;
      if (Math.abs(d.targetOpen - d.openProgress) < 0.005) d.openProgress = d.targetOpen;

      d.leftLeaf.position.x = -1.39 - d.openProgress * 2.55;
      d.rightLeaf.position.x = 1.39 + d.openProgress * 2.55;
      if (d.openProgress > 0.55) {
        d.statusMat.color.set(d.hall.color);
        d.statusMat.emissive.set(d.hall.color);
      } else {
        d.statusMat.color.setHex(0xf9ab00);
        d.statusMat.emissive.setHex(0xf9ab00);
      }
    }
  }
}
