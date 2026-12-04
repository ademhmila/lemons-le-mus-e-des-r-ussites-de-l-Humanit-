import * as THREE from 'three';
import type { ExhibitItem, HallDefinition } from '@/data/types';
import type { Locale } from '@/i18n/config';
import type { InteractableTarget } from '../types';

export interface Disposable {
  dispose: () => void;
}

export interface ColliderCircle {
  x: number;
  z: number;
  r: number;
  id?: string;
}

export interface AnimatedExhibitEntry {
  item: ExhibitItem;
  worldPos: [number, number, number];
  pedestalGroup: THREE.Group;
  sculptureGroup: THREE.Group;
  ringMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  restored: boolean;
  baseY: number;
  timeDimmed: boolean;
}

export interface HallDoorEntry {
  hall: HallDefinition;
  worldPos: [number, number];
  axis: 'x' | 'z';
  sign: 1 | -1;
  leftLeaf: THREE.Group;
  rightLeaf: THREE.Group;
  statusMat: THREE.MeshStandardMaterial;
  hitMesh: THREE.Mesh;
  targetData: InteractableTarget & { kind: 'door' };
  openProgress: number;
  targetOpen: number;
  autoCloseTimer: number;
}

export interface PortalEntry {
  slot: number;
  slug: string;
  screenMesh: THREE.Mesh;
  bezelMesh: THREE.Mesh;
  bezelMat: THREE.MeshStandardMaterial;
  crtTexture: THREE.CanvasTexture;
  signTexture: THREE.CanvasTexture;
  accentColor: string;
  isOnline: boolean;
  topScore: number;
  titleMap: Record<Locale, string>;
  subtitleMap: Record<Locale, string>;
}

export interface HallSignEntry {
  hall: HallDefinition;
  signTexture: THREE.CanvasTexture;
}

export interface SculptureSpinPart {
  obj: THREE.Object3D;
  axis: 'x' | 'y' | 'z';
  speed: number;
}

export interface ArchitectureMaterials {
  floorTexture: THREE.CanvasTexture;
  compassTexture: THREE.CanvasTexture;
  floorMaterial: THREE.MeshStandardMaterial;
  wallMaterial: THREE.MeshStandardMaterial;
  pillarMaterial: THREE.MeshStandardMaterial;
  compassMaterial: THREE.MeshBasicMaterial;
}

/** Shared target & kiosk localization tables used identically on build and locale updates. */
export const MONOLITH_LABELS: Record<Locale, string> = {
  fr: 'Oracle IA 2046',
  en: '2046 AI Oracle',
  ar: 'ذكاء 2046 الغامض',
};

export const LOUNGE_LABELS: Record<Locale, string> = {
  fr: 'Salon IA & TV 3D',
  en: '3D AI & TV Lounge',
  ar: 'صالة الوكيل والتلفاز 3D',
};

export const EPHEMERAL_KIOSK_TITLE: Record<Locale, string> = {
  fr: 'Exposition Éphémère',
  en: 'Ephemeral Gallery',
  ar: 'المعرض المؤقت',
};

export const EPHEMERAL_KIOSK_SUBTITLE: Record<Locale, string> = {
  fr: '+ Proposer une réussite',
  en: '+ Add your 2046 invention',
  ar: '+ أضف اختراعك لـ 2046',
};

export const TV_DEFAULT_HEADLINES: Record<Locale, string> = {
  fr: 'Solaire Orbital +7,4 % : coûts électriques en baisse !',
  en: 'Orbital Solar +7.4%: plant power costs dropping!',
  ar: 'الطاقة الشمسية المدارية +7.4%: انخفاض تكلفة المصانع',
};

const TEXTURE_MAP_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'iridescenceMap',
  'transmissionMap',
] as const;

/** Recursively registers geometry, materials, and texture maps from an Object3D for clean disposal. */
export function trackObject3DDisposables(root: THREE.Object3D, disposables: Disposable[]): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.geometry) disposables.push(obj.geometry);
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      disposables.push(mat);
      const record = mat as unknown as Record<string, unknown>;
      for (const key of TEXTURE_MAP_KEYS) {
        const tex = record[key];
        if (tex instanceof THREE.Texture) disposables.push(tex);
      }
    }
  });
}
