import * as THREE from 'three';
import { animate } from 'animejs';

/**
 * Smooth 3rd-person orbit camera with anti-wall-clipping clamping
 * and Anime.js v4 cinematic focus transitions.
 */
export class CameraRig {
  public yaw = 0; // Camera sits behind +Z looking toward -Z
  public pitch = 0.34;
  public distance = 5.4;

  private currentPos = new THREE.Vector3(0, 3.2, 10.2);
  private currentLook = new THREE.Vector3(0, 1.35, 4.5);
  private cinematicActive = false;
  private cinematicPos = new THREE.Vector3();
  private cinematicLook = new THREE.Vector3();
  private animTargets = { px: 0, py: 3, pz: 10, lx: 0, ly: 1.4, lz: 0 };

  public rotate(dx: number, dy: number) {
    if (this.cinematicActive) return;
    this.yaw -= dx * 0.0055;
    this.pitch = Math.max(0.16, Math.min(0.78, this.pitch + dy * 0.0042));
  }

  public zoom(deltaY: number) {
    this.distance = Math.max(3.2, Math.min(10.5, this.distance + deltaY * 0.004));
  }

  public resetBehind(playerYaw: number) {
    this.cinematicActive = false;
    this.yaw = playerYaw;
    this.pitch = 0.34;
  }

  public focusOn(targetPos: THREE.Vector3, lookAt: THREE.Vector3, durationMs = 750) {
    this.cinematicActive = true;
    this.animTargets.px = this.currentPos.x;
    this.animTargets.py = this.currentPos.y;
    this.animTargets.pz = this.currentPos.z;
    this.animTargets.lx = this.currentLook.x;
    this.animTargets.ly = this.currentLook.y;
    this.animTargets.lz = this.currentLook.z;

    if (durationMs <= 10) {
      this.cinematicPos.copy(targetPos);
      this.cinematicLook.copy(lookAt);
      return;
    }

    animate(this.animTargets, {
      px: targetPos.x,
      py: targetPos.y,
      pz: targetPos.z,
      lx: lookAt.x,
      ly: lookAt.y,
      lz: lookAt.z,
      duration: durationMs,
      ease: 'out(3)',
      onUpdate: () => {
        this.cinematicPos.set(this.animTargets.px, this.animTargets.py, this.animTargets.pz);
        this.cinematicLook.set(this.animTargets.lx, this.animTargets.ly, this.animTargets.lz);
      },
    });
  }

  public releaseFocus() {
    this.cinematicActive = false;
  }

  public snapToPlayer(
    px: number,
    pz: number,
    yaw: number,
    clampCameraFn: (x: number, z: number) => [number, number],
  ) {
    this.cinematicActive = false;
    this.yaw = yaw;
    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertDist = Math.sin(this.pitch) * this.distance;
    const rawX = px - Math.sin(yaw) * horizDist;
    const rawZ = pz - Math.cos(yaw) * horizDist;
    const [clampedX, clampedZ] = clampCameraFn(rawX, rawZ);
    this.currentPos.set(clampedX, 1.45 + vertDist, clampedZ);
    this.currentLook.set(px, 1.32, pz);
  }

  public update(
    camera: THREE.PerspectiveCamera,
    playerPos: THREE.Vector3,
    clampCameraFn: (x: number, z: number) => [number, number],
    dt: number,
    sprinting = false,
  ) {
    // Smooth FOV sprint kick without changing portrait/landscape base FOV ratio
    const baseFov = camera.aspect < 0.85 ? 58 : 48;
    const targetFov = baseFov + (sprinting && !this.cinematicActive ? 5 : 0);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
      camera.updateProjectionMatrix();
    }

    if (this.cinematicActive) {
      this.currentPos.lerp(this.cinematicPos, Math.min(1, dt * 10));
      this.currentLook.lerp(this.cinematicLook, Math.min(1, dt * 10));
      camera.position.copy(this.currentPos);
      camera.lookAt(this.currentLook);
      return;
    }

    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertDist = Math.sin(this.pitch) * this.distance;

    const rawX = playerPos.x - Math.sin(this.yaw) * horizDist;
    const rawZ = playerPos.z - Math.cos(this.yaw) * horizDist;
    const [clampedX, clampedZ] = clampCameraFn(rawX, rawZ);

    const desiredPos = new THREE.Vector3(clampedX, playerPos.y + 1.45 + vertDist, clampedZ);
    const desiredLook = new THREE.Vector3(playerPos.x, playerPos.y + 1.32, playerPos.z);

    const alpha = Math.min(1, dt * 9.5);
    this.currentPos.lerp(desiredPos, alpha);
    this.currentLook.lerp(desiredLook, alpha);

    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLook);
  }
}
