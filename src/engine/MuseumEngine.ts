import * as THREE from 'three';
import type { ArcadeSlotConfig } from '@/arcade/types';
import type { ExhibitItem, HallId } from '@/data/types';
import { FUTURE_EXHIBITS } from '@/data/exhibits';
import type { Locale } from '@/i18n/config';
import { ExplorerCharacter } from './ExplorerCharacter';
import { InputController } from './InputController';
import { CameraRig } from './CameraRig';
import { MuseumBuilder } from './MuseumBuilder';
import { RemoteSquadManager } from './RemoteSquadManager';
import { soundEngine } from './SoundEngine';
import type { CharacterArchetype, SquadPlayerState } from '@/multiplayer/types';
import type {
  DoorControlMode,
  EngineCallbacks,
  InteractableTarget,
  QualityTier,
  ThemeMode,
} from './types';

export class MuseumEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private builder: MuseumBuilder;
  private explorer: ExplorerCharacter;
  private remoteSquad: RemoteSquadManager;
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
  private lastNearestDoorOpen: boolean | null = null;
  private latestRemotePlayers: SquadPlayerState[] = [];
  private lastReportedX = Number.NaN;
  private lastReportedZ = Number.NaN;
  private lastReportedYaw = Number.NaN;
  private lastReportedY = 0;
  private lastReportedSeated = false;
  private velX = 0;
  private velZ = 0;
  private playerY = 0;
  private playerVy = 0;
  private walkTarget: { x: number; z: number } | null = null;
  private disposed = false;
  private contextLost = false;
  private squadCount = 1;
  private localSeatIndex = 0;
  private currentQuality: QualityTier = 'balanced';
  private slowFrameStreak = 0;
  private adaptiveSteppedDown = false;

  constructor(
    container: HTMLElement,
    options: {
      locale: Locale;
      theme: ThemeMode;
      quality: QualityTier;
      motionPaused: boolean;
      doorMode?: DoorControlMode;
      timeWarpYear?: number;
      initialX?: number;
      localArchetype?: CharacterArchetype;
      localSuitColor?: string;
      restoredIds: string[];
      ephemeralExhibits: ExhibitItem[];
      callbacks: EngineCallbacks;
    },
  ) {
    this.container = container;
    this.callbacks = options.callbacks;
    this.motionPaused = options.motionPaused;
    this.currentQuality = options.quality;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: options.quality === 'high',
        powerPreference: options.quality === 'eco' ? 'low-power' : 'default',
        preserveDrawingBuffer: false,
      });
    } catch {
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'low-power',
        preserveDrawingBuffer: false,
        failIfMajorPerformanceCaveat: false,
      });
    }
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored, false);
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
    this.camera = new THREE.PerspectiveCamera(aspect < 0.85 ? 58 : 48, aspect, 0.1, 220);

    this.setupLighting(options.theme);

    this.builder = new MuseumBuilder(options.locale, options.theme, options.doorMode ?? 'auto');
    this.scene.add(this.builder.root);

    for (const id of options.restoredIds) {
      this.builder.setExhibitRestored(id, false);
    }
    this.builder.setRestoredProgress(
      FUTURE_EXHIBITS.length > 0 ? options.restoredIds.length / FUTURE_EXHIBITS.length : 0,
    );
    for (const eph of options.ephemeralExhibits) {
      this.builder.spawnExhibitPlinth(eph, options.locale, options.theme, true);
    }
    if (typeof options.timeWarpYear === 'number') {
      this.builder.setTimeWarpYear(options.timeWarpYear);
    }

    this.explorer = new ExplorerCharacter({
      archetype: options.localArchetype,
      suitColor: options.localSuitColor,
    });
    const startX = typeof options.initialX === 'number' && Number.isFinite(options.initialX) ? options.initialX : 0;
    this.explorer.group.position.set(startX, 0, 7.2);
    this.explorer.setYawInstant(Math.PI);
    this.scene.add(this.explorer.group);

    this.remoteSquad = new RemoteSquadManager();
    this.scene.add(this.remoteSquad.root);

    this.cameraRig = new CameraRig();
    this.cameraRig.yaw = Math.PI;

    this.input = new InputController({
      onInteract: () => {
        if (this.nearestTarget) {
          this.activateTarget(this.nearestTarget);
        }
      },
      onJumpWave: () => {
        this.triggerJumpWave();
      },
      onLookDelta: (dx, dy) => {
        this.cameraRig.rotate(dx, dy);
      },
      onZoomDelta: (deltaY) => {
        this.cameraRig.zoom(deltaY);
      },
      onQuickSlot: (slot) => {
        const presets: Array<[number, number, number]> = [
          [0, 7.2, Math.PI], // 1: Rotunda
          [0, -20.6, Math.PI], // 2: Energy & Space (North)
          [20.6, 0, Math.PI / 2], // 3: Biotech & Health (East)
          [0, 41.2, 0], // 4: AI & Quantum Lounge (South)
          [-20.6, 0, -Math.PI / 2], // 5: Education & Robotics (West)
        ];
        const p = presets[slot - 1];
        if (p) this.teleportTo(p[0], p[1], p[2]);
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
    keyLight.castShadow = this.currentQuality === 'high';
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 90;
    keyLight.shadow.camera.left = -50;
    keyLight.shadow.camera.right = 50;
    keyLight.shadow.camera.top = 50;
    keyLight.shadow.camera.bottom = -50;
    this.scene.add(keyLight);

    const fillLight = new THREE.PointLight(0x7c9eff, 1.8, 52);
    fillLight.position.set(0, 5.5, 0);
    this.scene.add(fillLight);
  }

  private setSceneBackground(theme: ThemeMode) {
    const bgHex = theme === 'dark' ? 0x090d1b : 0xdde3f4;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, theme === 'dark' ? 0.008 : 0.005);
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

  private activateTarget(target: InteractableTarget) {
    if (target.kind === 'door') {
      this.builder.toggleDoor(target.hallId);
      this.explorer.triggerDoorOpenAnim();
      this.callbacks.onDoorAction?.(target.hallId);
      const refreshed = this.builder.findNearestTarget(
        this.explorer.group.position.x,
        this.explorer.group.position.z,
        3.2,
      );
      this.nearestTarget = refreshed;
      this.lastNearestDoorOpen = refreshed?.kind === 'door' ? refreshed.isOpen : null;
      this.callbacks.onNearestTargetChange?.(refreshed);
      return;
    }
    this.callbacks.onActivateTarget?.(target);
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
        this.walkTarget = null;
        this.builder.setWalkTargetIndicator(0, 0, false);
        this.activateTarget(target);
        return;
      }
    }

    // Click / Tap-to-Walk on Museum Floor
    const floorHits = this.raycaster.intersectObjects(this.builder.floorMeshes, false);
    if (floorHits.length > 0 && !this.explorer.isSeated()) {
      const pt = floorHits[0].point;
      const [wx, wz] = this.builder.clampPlayerPosition(pt.x, pt.z);
      this.walkTarget = { x: wx, z: wz };
      this.builder.setWalkTargetIndicator(wx, wz, true);
      soundEngine.playClick();
    }
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private onContextRestored = () => {
    this.contextLost = false;
    this.lastTime = performance.now();
  };

  private loop = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    if (this.contextLost || (typeof document !== 'undefined' && document.hidden)) {
      this.lastTime = now;
      return;
    }

    const rawMs = Math.max(1, now - this.lastTime);
    if (!this.adaptiveSteppedDown && this.currentQuality !== 'eco') {
      if (rawMs > 40) {
        this.slowFrameStreak += 1;
        if (this.slowFrameStreak >= 45) {
          this.adaptiveSteppedDown = true;
          this.applyQuality('eco');
        }
      } else {
        this.slowFrameStreak = 0;
      }
    }

    const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));
    this.lastTime = now;
    if (!this.motionPaused) {
      this.elapsed += dt;
    }

    const inputState = this.input.getState();
    const moveMag = Math.hypot(inputState.moveX, inputState.moveZ);
    const seated = this.explorer.isSeated();

    let desiredVx = 0;
    let desiredVz = 0;

    if (moveMag > 0.03 && !seated) {
      // Manual input cancels any active click-to-walk target immediately
      if (this.walkTarget) {
        this.walkTarget = null;
        this.builder.setWalkTargetIndicator(0, 0, false);
      }
      this.cameraRig.releaseFocus();
      const maxSpeed = inputState.sprint ? 9.6 : 6.2;
      const forwardX = Math.sin(this.cameraRig.yaw);
      const forwardZ = Math.cos(this.cameraRig.yaw);
      const rightX = -forwardZ;
      const rightZ = forwardX;

      desiredVx = (forwardX * -inputState.moveZ + rightX * inputState.moveX) * maxSpeed;
      desiredVz = (forwardZ * -inputState.moveZ + rightZ * inputState.moveX) * maxSpeed;
    } else if (this.walkTarget && !seated) {
      const dx = this.walkTarget.x - this.explorer.group.position.x;
      const dz = this.walkTarget.z - this.explorer.group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        this.walkTarget = null;
        this.builder.setWalkTargetIndicator(0, 0, false);
      } else {
        this.cameraRig.releaseFocus();
        const walkSpeed = Math.min(6.2, Math.max(2.4, dist * 2.6));
        desiredVx = (dx / dist) * walkSpeed;
        desiredVz = (dz / dist) * walkSpeed;
      }
    }

    if (!seated) {
      const accelFactor = 1 - Math.exp(-(moveMag > 0.03 || this.walkTarget ? 12 : 9.5) * dt);
      this.velX += (desiredVx - this.velX) * accelFactor;
      this.velZ += (desiredVz - this.velZ) * accelFactor;

      const curSpeed = Math.hypot(this.velX, this.velZ);
      if (curSpeed > 0.04) {
        const nextX = this.explorer.group.position.x + this.velX * dt;
        const nextZ = this.explorer.group.position.z + this.velZ * dt;
        const resolved = this.builder.resolvePlayerMovement(nextX, nextZ, this.velX, this.velZ);
        this.explorer.group.position.set(resolved.x, 0, resolved.z);
        this.velX = resolved.vx;
        this.velZ = resolved.vz;
        this.explorer.setTargetYaw(Math.atan2(this.velX, this.velZ));
      } else {
        this.velX = 0;
        this.velZ = 0;
      }
    } else {
      this.velX = 0;
      this.velZ = 0;
    }

    // Real parabolic vertical jump & gravity physics
    if (this.playerY > 0 || this.playerVy > 0) {
      this.playerVy -= 17.5 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
      }
    }

    const px = this.explorer.group.position.x;
    const pz = this.explorer.group.position.z;

    const nearest = this.builder.findNearestTarget(px, pz, 3.2);
    const doorStateChanged =
      nearest?.kind === 'door' &&
      this.nearestTarget?.kind === 'door' &&
      (nearest.hallId !== this.nearestTarget.hallId ||
        nearest.isOpen !== this.lastNearestDoorOpen ||
        nearest.label !== this.nearestTarget.label);

    if (
      nearest?.kind !== this.nearestTarget?.kind ||
      doorStateChanged ||
      (nearest?.kind === 'exhibit' &&
        this.nearestTarget?.kind === 'exhibit' &&
        nearest.id !== this.nearestTarget.id) ||
      (nearest?.kind === 'portal' &&
        this.nearestTarget?.kind === 'portal' &&
        nearest.slug !== this.nearestTarget.slug)
    ) {
      this.nearestTarget = nearest;
      this.lastNearestDoorOpen = nearest?.kind === 'door' ? nearest.isOpen : null;
      this.callbacks.onNearestTargetChange?.(nearest);
    }

    const zone = this.builder.detectZone(px, pz);
    if (zone !== this.currentZone) {
      this.currentZone = zone;
      this.callbacks.onZoneChange?.(zone);
    }

    const curYaw = this.explorer.group.rotation.y;
    const curSeated = this.explorer.isSeated();
    const curSprint = inputState.sprint && moveMag > 0.03;

    if (
      Number.isNaN(this.lastReportedX) ||
      Math.hypot(px - this.lastReportedX, pz - this.lastReportedZ) > 0.14 ||
      Math.abs(curYaw - this.lastReportedYaw) > 0.18 ||
      Math.abs(this.playerY - this.lastReportedY) > 0.08 ||
      curSeated !== this.lastReportedSeated
    ) {
      this.lastReportedX = px;
      this.lastReportedZ = pz;
      this.lastReportedYaw = curYaw;
      this.lastReportedY = this.playerY;
      this.lastReportedSeated = curSeated;
      this.callbacks.onPlayerMove?.(px, pz, curYaw, this.playerY, curSprint, curSeated);
    }

    const speedRatio = Math.hypot(this.velX, this.velZ) / 6.2;
    this.explorer.update(
      dt,
      speedRatio,
      Boolean(nearest),
      this.motionPaused,
      this.playerY,
      curSprint,
    );
    this.remoteSquad.update(dt, this.motionPaused, px, pz);
    this.builder.updateAnimations(
      this.elapsed,
      dt,
      this.motionPaused,
      px,
      pz,
      this.latestRemotePlayers,
      (hallId) => {
        this.explorer.triggerDoorOpenAnim();
        this.callbacks.onDoorAction?.(hallId);
      },
    );
    this.cameraRig.update(
      this.camera,
      this.explorer.group.position,
      this.builder.clampCameraPosition,
      dt,
      inputState.sprint && speedRatio > 0.4,
    );

    this.renderer.render(this.scene, this.camera);
  };

  // Public Control APIs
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
      this.activateTarget(this.nearestTarget);
    }
  }

  public triggerJumpWave() {
    if (this.explorer.isSeated()) return;
    if (this.playerY <= 0.02) {
      this.playerVy = 6.2;
    }
    this.explorer.triggerJumpWave();
    soundEngine.playJump();
  }

  public zoomCamera(deltaY: number) {
    this.cameraRig.zoom(deltaY);
  }

  public sitInCommandChair() {
    this.walkTarget = null;
    this.velX = 0;
    this.velZ = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.builder.setWalkTargetIndicator(0, 0, false);
    this.builder.setSeatedMode(true);
    this.explorer.setSeated(true);
    const seat = this.builder.getLoungeSeatForPlayer(this.localSeatIndex, this.squadCount);
    this.explorer.group.position.set(seat.x, 0, seat.z);
    this.explorer.setYawInstant(seat.yaw);
    // Focus camera right behind seated character looking at the Giant 3D TV!
    this.cameraRig.focusOn(
      new THREE.Vector3(seat.x * 0.7, 2.55, seat.z - 4.2),
      new THREE.Vector3(0, 3.15, 46.02),
      this.motionPaused ? 0 : 700,
    );
    soundEngine.playTeleport();
  }

  public standUpFromCommandChair() {
    const seat = this.builder.getLoungeSeatForPlayer(this.localSeatIndex, this.squadCount);
    this.explorer.setSeated(false);
    this.builder.setSeatedMode(false);
    this.explorer.group.position.set(
      seat.x - Math.sin(seat.yaw) * 1.9,
      0,
      Math.min(44.2, seat.z - Math.cos(seat.yaw) * 1.9),
    );
    this.cameraRig.releaseFocus();
  }

  public syncLoungeSquad(squadCount: number, localSeatIndex = 0) {
    this.squadCount = Math.max(1, Math.min(8, squadCount));
    this.localSeatIndex = Math.max(0, Math.min(7, localSeatIndex));
    this.builder.syncLoungeChairs(this.squadCount);
    if (this.explorer.isSeated()) {
      const seat = this.builder.getLoungeSeatForPlayer(this.localSeatIndex, this.squadCount);
      this.explorer.group.position.set(seat.x, 0, seat.z);
      this.explorer.setYawInstant(seat.yaw);
    }
  }

  public updateTVScreen(
    locale: Locale,
    theme: ThemeMode,
    headline: string,
    creditsText: string,
    quantumPct: number,
  ) {
    this.builder.updateTVScreen(locale, theme, headline, creditsText, quantumPct);
  }

  public teleportTo(x: number, z: number, yaw = Math.PI) {
    if (this.explorer.isSeated()) {
      this.standUpFromCommandChair();
    }
    this.walkTarget = null;
    this.velX = 0;
    this.velZ = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.builder.setWalkTargetIndicator(0, 0, false);
    const [cx, cz] = this.builder.clampPlayerPosition(x, z);
    const destZone = this.builder.detectZone(cx, cz);
    if (destZone !== 'rotunda') {
      this.builder.openDoorForHall(destZone);
    }
    this.currentZone = destZone;
    this.callbacks.onZoneChange?.(destZone);
    this.cameraRig.releaseFocus();
    this.explorer.group.position.set(cx, 0, cz);
    this.explorer.setYawInstant(yaw);
    this.cameraRig.snapToPlayer(cx, cz, yaw, this.builder.clampCameraPosition);
    soundEngine.playTeleport();
  }

  public focusExhibit(pos: [number, number, number], durationMs = 700) {
    const targetLook = new THREE.Vector3(pos[0], 1.65, pos[2]);
    let camPos: THREE.Vector3;
    if (Math.abs(pos[2]) > 18) {
      // Wide pavilion aisle along Z: view across the open hall center so doorways never occlude
      const signZ = Math.sign(pos[2]);
      camPos = new THREE.Vector3(
        Math.sign(pos[0]) * -1.4,
        2.55,
        pos[2] - signZ * 2.2,
      );
    } else if (Math.abs(pos[0]) > 18) {
      // Wide pavilion aisle along X: view across the open hall center
      const signX = Math.sign(pos[0]);
      camPos = new THREE.Vector3(
        pos[0] - signX * 2.2,
        2.55,
        Math.sign(pos[2]) * -1.4,
      );
    } else {
      const toCenter = new THREE.Vector3(-pos[0], 0, -pos[2]);
      if (toCenter.lengthSq() < 0.01) toCenter.set(0, 0, 1);
      toCenter.normalize();
      camPos = new THREE.Vector3(
        pos[0] + toCenter.x * 3.8,
        2.55,
        pos[2] + toCenter.z * 3.8,
      );
    }
    this.cameraRig.focusOn(camPos, targetLook, this.motionPaused ? 0 : durationMs);
  }

  public focusExhibitById(id: string, fallbackPos: [number, number, number], durationMs = 700) {
    const worldPos = this.builder.getExhibitWorldPosition(id) ?? fallbackPos;
    this.focusExhibit(worldPos, durationMs);
  }

  public teleportToExhibit(id: string, fallbackPos: [number, number, number]) {
    const pos = this.builder.getExhibitWorldPosition(id) ?? fallbackPos;
    let tx: number;
    let tz: number;
    if (Math.abs(pos[2]) > 18) {
      tx = 0.6 * -Math.sign(pos[0] || 1);
      tz = pos[2];
    } else if (Math.abs(pos[0]) > 18) {
      tx = pos[0];
      tz = 0.6 * -Math.sign(pos[2] || 1);
    } else {
      const dist = Math.hypot(pos[0], pos[2]) || 1;
      tx = pos[0] - (pos[0] / dist) * 2.6;
      tz = pos[2] - (pos[2] / dist) * 2.6;
    }
    const yaw = Math.atan2(pos[0] - tx, pos[2] - tz);
    this.teleportTo(tx, tz, yaw);
  }

  public releaseFocus() {
    this.cameraRig.releaseFocus();
  }

  public triggerMemoryRestoreFX(exhibitId: string, restoredCount?: number) {
    this.builder.setExhibitRestored(exhibitId, !this.motionPaused);
    if (typeof restoredCount === 'number' && FUTURE_EXHIBITS.length > 0) {
      this.builder.setRestoredProgress(restoredCount / FUTURE_EXHIBITS.length);
    }
  }

  public triggerAnniversaryBurst() {
    this.builder.triggerAnniversaryBurst();
    soundEngine.playCelebration();
  }

  public setTimeWarpYear(year: number) {
    this.builder.setTimeWarpYear(year);
  }

  public spawnEphemeralExhibit(item: ExhibitItem, locale: Locale, theme: ThemeMode) {
    this.builder.spawnExhibitPlinth(item, locale, theme, true);
  }

  public setLocalSuitColor(color: string) {
    this.explorer.setSuitColor(color);
  }

  public setLocalArchetype(archetype: CharacterArchetype) {
    this.explorer.setArchetype(archetype);
  }

  public setDoorMode(mode: DoorControlMode) {
    this.builder.setDoorMode(mode);
  }

  public syncRemotePlayers(players: SquadPlayerState[]) {
    this.latestRemotePlayers = players;
    this.remoteSquad.syncPlayers(players);
  }

  public updateArcadeCabinets(
    slots: ArcadeSlotConfig[],
    scoresBySlug: Record<string, Array<{ score: number }>> = {},
  ) {
    this.builder.updateArcadeCabinets(slots, scoresBySlug);
  }

  public spawnTacticalPing3D(x: number, z: number, label: string, colorHex: string) {
    this.remoteSquad.spawnTacticalBeacon(x, z, label, colorHex);
    soundEngine.playAlert(true);
  }

  public triggerRemoteEmote(playerId: string, emote: 'wave' | 'door' | string = 'wave') {
    this.remoteSquad.triggerRemoteEmote(playerId, emote);
  }

  public capturePhotoDataUrl(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  public setMotionPaused(paused: boolean) {
    this.motionPaused = paused;
  }

  public updateLocaleAndTheme(locale: Locale, theme: ThemeMode) {
    this.setSceneBackground(theme);
    this.builder.updateLocaleAndTheme(locale, theme);
  }

  public applyQuality(quality: QualityTier, width?: number, height?: number) {
    this.currentQuality = quality;
    const maxDpr = quality === 'high' ? 1.75 : quality === 'balanced' ? 1.25 : 1.0;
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
    this.remoteSquad.dispose();
    this.builder.dispose();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost, false);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored, false);
    this.renderer.dispose();
    try {
      this.renderer.forceContextLoss();
    } catch {
      // Ignore if context was already lost
    }
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
