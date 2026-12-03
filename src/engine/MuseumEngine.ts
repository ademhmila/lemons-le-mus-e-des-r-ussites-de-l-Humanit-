import * as THREE from 'three';
import type { ExhibitItem, HallId } from '@/data/types';
import type { Locale } from '@/i18n/config';
import { ExplorerCharacter } from './ExplorerCharacter';
import { InputController } from './InputController';
import { CameraRig } from './CameraRig';
import { MuseumBuilder } from './MuseumBuilder';
import type { EngineCallbacks, InteractableTarget, QualityTier, ThemeMode } from './types';

export class MuseumEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private builder: MuseumBuilder;
  private explorer: ExplorerCharacter;
  private cameraRig: CameraRig;
  private input: InputController;
  private callbacks: EngineCallbacks;

  private raycaster = new THREE.Raycaster();
  private resizeObserver: ResizeObserver;
  private rafId: number | null = null;
  private lastTime = performance.now();
  private elapsed = 0;

  private motionPaused = false;
  private currentZone: HallId | 'rotunda' = 'rotunda';
  private nearestTarget: InteractableTarget | null = null;
  private lastReportedX = Number.NaN;
  private lastReportedZ = Number.NaN;
  private disposed = false;

  constructor(
    container: HTMLElement,
    options: {
      locale: Locale;
      theme: ThemeMode;
      quality: QualityTier;
      motionPaused: boolean;
      restoredIds: string[];
      ephemeralExhibits: ExhibitItem[];
      callbacks: EngineCallbacks;
    },
  ) {
    this.container = container;
    this.callbacks = options.callbacks;
    this.motionPaused = options.motionPaused;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: options.quality !== 'eco',
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = options.quality === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyQuality(options.quality, width, height);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.setSceneBackground(options.theme);

    const aspect = width / height;
    this.camera = new THREE.PerspectiveCamera(aspect < 0.85 ? 58 : 48, aspect, 0.1, 140);

    this.setupLighting(options.theme);

    this.builder = new MuseumBuilder(options.locale, options.theme);
    this.scene.add(this.builder.root);

    for (const id of options.restoredIds) {
      this.builder.setExhibitRestored(id, false);
    }
    for (const eph of options.ephemeralExhibits) {
      this.builder.spawnExhibitPlinth(eph, options.locale, options.theme, true);
    }

    this.explorer = new ExplorerCharacter();
    // Spawn cleanly south of Central Monolith facing north (-Z) toward the monolith & North Hall
    this.explorer.group.position.set(0, 0, 5.2);
    this.explorer.setYawInstant(Math.PI);
    this.scene.add(this.explorer.group);

    this.cameraRig = new CameraRig();
    this.cameraRig.yaw = Math.PI;

    this.input = new InputController({
      onInteract: () => {
        if (this.nearestTarget) {
          this.callbacks.onActivateTarget?.(this.nearestTarget);
        }
      },
      onLookDelta: (dx, dy) => {
        this.cameraRig.rotate(dx, dy);
      },
      onTapCanvas: (clientX, clientY) => {
        this.handleCanvasTap(clientX, clientY);
      },
    });
    this.input.attach(this.renderer.domElement);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.loop(performance.now());
  }

  private setupLighting(theme: ThemeMode) {
    const hemi = new THREE.HemisphereLight(
      theme === 'dark' ? 0xd8e2ff : 0xffffff,
      theme === 'dark' ? 0x161c34 : 0xb0bddc,
      theme === 'dark' ? 1.15 : 1.45,
    );
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4de, 1.4);
    keyLight.position.set(10, 18, 12);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 60;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    this.scene.add(keyLight);

    const fillLight = new THREE.PointLight(0x7c9eff, 1.8, 34);
    fillLight.position.set(0, 5.5, 0);
    this.scene.add(fillLight);
  }

  private setSceneBackground(theme: ThemeMode) {
    const bgHex = theme === 'dark' ? 0x090d1b : 0xdde3f4;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, theme === 'dark' ? 0.014 : 0.009);
  }

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.85 ? 58 : 48;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private handleCanvasTap(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.builder.interactableMeshes, false);
    if (hits.length > 0) {
      const target = hits[0].object.userData.target as InteractableTarget | undefined;
      if (target) {
        this.callbacks.onActivateTarget?.(target);
      }
    }
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    if (!this.motionPaused) {
      this.elapsed += dt;
    }

    const inputState = this.input.getState();
    const moveMag = Math.hypot(inputState.moveX, inputState.moveZ);

    if (moveMag > 0.03) {
      this.cameraRig.releaseFocus();
      const speed = inputState.sprint ? 7.4 : 4.8;
      // Compute movement relative to camera yaw so Forward always moves away from camera!
      const forwardX = Math.sin(this.cameraRig.yaw);
      const forwardZ = Math.cos(this.cameraRig.yaw);
      const rightX = -forwardZ;
      const rightZ = forwardX;

      const worldDx = forwardX * -inputState.moveZ + rightX * inputState.moveX;
      const worldDz = forwardZ * -inputState.moveZ + rightZ * inputState.moveX;

      const nextX = this.explorer.group.position.x + worldDx * speed * dt;
      const nextZ = this.explorer.group.position.z + worldDz * speed * dt;

      const [clampedX, clampedZ] = this.builder.clampPlayerPosition(nextX, nextZ);
      this.explorer.group.position.set(clampedX, 0, clampedZ);

      const moveYaw = Math.atan2(worldDx, worldDz);
      this.explorer.setTargetYaw(moveYaw);
    }

    const px = this.explorer.group.position.x;
    const pz = this.explorer.group.position.z;

    const nearest = this.builder.findNearestTarget(px, pz, 3.2);
    if (
      nearest?.kind !== this.nearestTarget?.kind ||
      (nearest?.kind === 'exhibit' &&
        this.nearestTarget?.kind === 'exhibit' &&
        nearest.id !== this.nearestTarget.id) ||
      (nearest?.kind === 'portal' &&
        this.nearestTarget?.kind === 'portal' &&
        nearest.slug !== this.nearestTarget.slug)
    ) {
      this.nearestTarget = nearest;
      this.callbacks.onNearestTargetChange?.(nearest);
    }

    const zone = this.builder.detectZone(px, pz);
    if (zone !== this.currentZone) {
      this.currentZone = zone;
      this.callbacks.onZoneChange?.(zone);
    }

    if (
      Number.isNaN(this.lastReportedX) ||
      Math.hypot(px - this.lastReportedX, pz - this.lastReportedZ) > 0.25
    ) {
      this.lastReportedX = px;
      this.lastReportedZ = pz;
      this.callbacks.onPlayerMove?.(px, pz, this.explorer.group.rotation.y);
    }

    this.explorer.update(dt, moveMag, Boolean(nearest), this.motionPaused);
    this.builder.updateAnimations(this.elapsed, dt, this.motionPaused);
    this.cameraRig.update(
      this.camera,
      this.explorer.group.position,
      this.builder.clampCameraPosition,
      dt,
    );

    this.renderer.render(this.scene, this.camera);
  };

  // Public Control APIs for HUD, Tour, and Accessibility
  public setTouchMove(x: number, z: number) {
    this.input.setTouchMove(x, z);
  }

  public setTouchSprint(sprint: boolean) {
    this.input.setTouchSprint(sprint);
  }

  public resetCamera() {
    this.cameraRig.resetBehind(this.explorer.group.rotation.y);
  }

  public triggerInteract() {
    if (this.nearestTarget) {
      this.callbacks.onActivateTarget?.(this.nearestTarget);
    }
  }

  public teleportTo(x: number, z: number, yaw = Math.PI) {
    const [cx, cz] = this.builder.clampPlayerPosition(x, z);
    this.cameraRig.releaseFocus();
    this.explorer.group.position.set(cx, 0, cz);
    this.explorer.setYawInstant(yaw);
    this.cameraRig.yaw = yaw;
  }

  public focusExhibit(pos: [number, number, number], durationMs = 700) {
    const targetLook = new THREE.Vector3(pos[0], 1.65, pos[2]);
    // Step camera radially toward Rotunda/corridor center for clear framing
    const toCenter = new THREE.Vector3(-pos[0], 0, -pos[2]);
    if (toCenter.lengthSq() < 0.01) toCenter.set(0, 0, 1);
    toCenter.normalize();
    const camPos = new THREE.Vector3(
      pos[0] + toCenter.x * 3.8,
      2.55,
      pos[2] + toCenter.z * 3.8,
    );
    this.cameraRig.focusOn(camPos, targetLook, this.motionPaused ? 0 : durationMs);
  }

  public releaseFocus() {
    this.cameraRig.releaseFocus();
  }

  public triggerMemoryRestoreFX(exhibitId: string) {
    this.builder.setExhibitRestored(exhibitId, !this.motionPaused);
  }

  public spawnEphemeralExhibit(item: ExhibitItem, locale: Locale, theme: ThemeMode) {
    this.builder.spawnExhibitPlinth(item, locale, theme, true);
  }

  public setMotionPaused(paused: boolean) {
    this.motionPaused = paused;
  }

  public updateLocaleAndTheme(locale: Locale, theme: ThemeMode) {
    this.setSceneBackground(theme);
    this.builder.updateLocaleAndTheme(locale, theme);
  }

  public applyQuality(quality: QualityTier, width?: number, height?: number) {
    const maxDpr = quality === 'high' ? 2 : quality === 'balanced' ? 1.5 : 1.0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = quality === 'high';
    const w = width ?? Math.max(this.container.clientWidth, 1);
    const h = height ?? Math.max(this.container.clientHeight, 1);
    this.renderer.setSize(w, h, false);
  }

  public dispose() {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.input.detach();
    this.explorer.dispose();
    this.builder.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
