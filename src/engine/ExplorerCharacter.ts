import * as THREE from 'three';
import { createPlayerBadgeTexture } from './ProceduralMaterials';

export interface ExplorerCharacterOptions {
  suitColor?: string | number;
  callsign?: string;
}

/**
 * Articulated stylized 3D explorer character.
 * Local origin (0, 0, 0) sits strictly at the soles of the feet so the character
 * never floats or clips into the museum floor. Forward direction is +Z.
 */
export class ExplorerCharacter {
  public readonly group = new THREE.Group();
  private readonly bodyPivot = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly leftLegPivot = new THREE.Group();
  private readonly rightLegPivot = new THREE.Group();
  private readonly leftArmPivot = new THREE.Group();
  private readonly rightArmPivot = new THREE.Group();
  private readonly packCore: THREE.Mesh;
  private readonly packHalo: THREE.Mesh;
  private readonly auraRing: THREE.Mesh;
  private readonly suitMat: THREE.MeshStandardMaterial;
  private readonly thrusterMat: THREE.MeshStandardMaterial;
  private badgeSprite: THREE.Sprite | null = null;
  private badgeTexture: THREE.CanvasTexture | null = null;
  private badgeMaterial: THREE.SpriteMaterial | null = null;

  private walkPhase = 0;
  private targetYaw = 0;
  private currentYaw = 0;
  private jumpTimer = 0;
  private seated = false;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(options?: ExplorerCharacterOptions) {
    this.group.name = 'ExplorerCharacter';

    this.suitMat = new THREE.MeshStandardMaterial({
      color: options?.suitColor ?? 0x3b4ec9,
      roughness: 0.36,
      metalness: 0.24,
    });
    const suitMat = this.suitMat;
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xf1f4ff,
      roughness: 0.28,
      metalness: 0.32,
    });
    const bootMat = new THREE.MeshStandardMaterial({
      color: 0x161d38,
      roughness: 0.48,
      metalness: 0.3,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x58e6d3,
      emissive: 0x2fdac4,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.4,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x09132a,
      emissive: 0x3a7bff,
      emissiveIntensity: 0.72,
      roughness: 0.12,
      metalness: 0.9,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffd470,
      emissive: 0xffb703,
      emissiveIntensity: 1.55,
      roughness: 0.18,
      metalness: 0.2,
    });
    this.thrusterMat = new THREE.MeshStandardMaterial({
      color: 0x58e6d3,
      emissive: 0x58e6d3,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x050814,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0x58e6d3,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.disposables.push(
      suitMat,
      trimMat,
      bootMat,
      cyanGlowMat,
      visorMat,
      coreMat,
      this.thrusterMat,
      shadowMat,
      auraMat,
    );

    // Contact shadow disc grounded just above y=0 + subtle neon explorer beacon ring
    const shadowGeo = new THREE.CircleGeometry(0.45, 24);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.y = 0.018;

    const auraGeo = new THREE.RingGeometry(0.44, 0.5, 32);
    auraGeo.rotateX(-Math.PI / 2);
    this.auraRing = new THREE.Mesh(auraGeo, auraMat);
    this.auraRing.position.y = 0.02;

    this.group.add(shadowMesh, this.auraRing);
    this.disposables.push(shadowGeo, auraGeo);

    this.group.add(this.bodyPivot);

    // Legs (hip pivot at y = 0.72; boot bottom strictly at local y = 0.00)
    const legGeo = new THREE.CylinderGeometry(0.088, 0.075, 0.54, 14);
    const bootGeo = new THREE.BoxGeometry(0.165, 0.16, 0.25);
    const bootTrimGeo = new THREE.BoxGeometry(0.172, 0.032, 0.258);
    this.disposables.push(legGeo, bootGeo, bootTrimGeo);

    const buildLeg = (pivot: THREE.Group, xOffset: number) => {
      pivot.position.set(xOffset, 0.72, 0);
      const legMesh = new THREE.Mesh(legGeo, suitMat);
      legMesh.position.y = -0.29;
      legMesh.castShadow = true;

      const bootMesh = new THREE.Mesh(bootGeo, bootMat);
      bootMesh.position.set(0, -0.64, 0.04); // bottom sits cleanly at -0.72 => world y = 0.00
      bootMesh.castShadow = true;

      const bootTrim = new THREE.Mesh(bootTrimGeo, cyanGlowMat);
      bootTrim.position.set(0, -0.695, 0.04);

      pivot.add(legMesh, bootMesh, bootTrim);
      this.bodyPivot.add(pivot);
    };

    buildLeg(this.leftLegPivot, -0.145);
    buildLeg(this.rightLegPivot, 0.145);

    // Armored Torso + Chrono Chest Emblem (y = 0.72 to 1.38)
    const torsoGeo = new THREE.CylinderGeometry(0.245, 0.205, 0.62, 18);
    const collarGeo = new THREE.TorusGeometry(0.18, 0.034, 10, 24);
    collarGeo.rotateX(Math.PI / 2);
    const chestEmblemGeo = new THREE.OctahedronGeometry(0.06, 0);
    this.disposables.push(torsoGeo, collarGeo, chestEmblemGeo);

    const torsoMesh = new THREE.Mesh(torsoGeo, trimMat);
    torsoMesh.position.y = 1.05;
    torsoMesh.castShadow = true;

    const chestBandGeo = new THREE.CylinderGeometry(0.252, 0.23, 0.27, 18);
    this.disposables.push(chestBandGeo);
    const chestBand = new THREE.Mesh(chestBandGeo, suitMat);
    chestBand.position.y = 1.12;
    chestBand.castShadow = true;

    const chestEmblem = new THREE.Mesh(chestEmblemGeo, coreMat);
    chestEmblem.position.set(0, 1.14, 0.24);

    const collar = new THREE.Mesh(collarGeo, cyanGlowMat);
    collar.position.y = 1.36;

    // Twin-Thruster Chrono-Pack on back (-Z)
    const packGeo = new THREE.BoxGeometry(0.3, 0.36, 0.16);
    const coreGeo = new THREE.OctahedronGeometry(0.075, 1);
    const packHaloGeo = new THREE.TorusGeometry(0.13, 0.016, 8, 24);
    const nozzleGeo = new THREE.CylinderGeometry(0.045, 0.06, 0.11, 12);
    this.disposables.push(packGeo, coreGeo, packHaloGeo, nozzleGeo);

    const packMesh = new THREE.Mesh(packGeo, bootMat);
    packMesh.position.set(0, 1.1, -0.25);
    packMesh.castShadow = true;

    this.packCore = new THREE.Mesh(coreGeo, coreMat);
    this.packCore.position.set(0, 1.12, -0.35);

    this.packHalo = new THREE.Mesh(packHaloGeo, cyanGlowMat);
    this.packHalo.position.set(0, 1.12, -0.35);

    const nozzleL = new THREE.Mesh(nozzleGeo, this.thrusterMat);
    nozzleL.position.set(-0.09, 0.89, -0.26);
    const nozzleR = new THREE.Mesh(nozzleGeo, this.thrusterMat);
    nozzleR.position.set(0.09, 0.89, -0.26);

    this.bodyPivot.add(
      torsoMesh,
      chestBand,
      chestEmblem,
      collar,
      packMesh,
      this.packCore,
      this.packHalo,
      nozzleL,
      nozzleR,
    );

    // Arms with Shoulder Pauldrons (shoulder pivot at y = 1.30)
    const pauldronGeo = new THREE.SphereGeometry(0.105, 12, 10);
    const armGeo = new THREE.CylinderGeometry(0.068, 0.056, 0.46, 12);
    const handGeo = new THREE.SphereGeometry(0.068, 12, 12);
    this.disposables.push(pauldronGeo, armGeo, handGeo);

    const buildArm = (pivot: THREE.Group, xOffset: number) => {
      pivot.position.set(xOffset, 1.3, 0);
      const pauldron = new THREE.Mesh(pauldronGeo, trimMat);
      pauldron.scale.set(1.15, 0.75, 1.1);
      pauldron.castShadow = true;

      const armMesh = new THREE.Mesh(armGeo, suitMat);
      armMesh.position.y = -0.24;
      armMesh.castShadow = true;

      const handMesh = new THREE.Mesh(handGeo, cyanGlowMat);
      handMesh.position.y = -0.49;
      handMesh.castShadow = true;

      pivot.add(pauldron, armMesh, handMesh);
      this.bodyPivot.add(pivot);
    };

    buildArm(this.leftArmPivot, -0.32);
    buildArm(this.rightArmPivot, 0.32);

    // Sculpted Helmet + Visor + Ear Comms + Crest (+Z forward)
    this.headGroup.position.set(0, 1.58, 0);
    const headGeo = new THREE.SphereGeometry(0.215, 22, 18);
    const visorGeo = new THREE.SphereGeometry(0.192, 20, 16, 0, Math.PI, 0.35, 1.15);
    const earPodGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.06, 14);
    earPodGeo.rotateZ(Math.PI / 2);
    const crestGeo = new THREE.BoxGeometry(0.04, 0.08, 0.24);
    this.disposables.push(headGeo, visorGeo, earPodGeo, crestGeo);

    const headMesh = new THREE.Mesh(headGeo, trimMat);
    headMesh.castShadow = true;
    const visorMesh = new THREE.Mesh(visorGeo, visorMat);
    visorMesh.position.set(0, 0.01, 0.05);
    const earL = new THREE.Mesh(earPodGeo, cyanGlowMat);
    earL.position.set(-0.21, 0, 0);
    const earR = new THREE.Mesh(earPodGeo, cyanGlowMat);
    earR.position.set(0.21, 0, 0);
    const crest = new THREE.Mesh(crestGeo, suitMat);
    crest.position.set(0, 0.21, -0.02);

    this.headGroup.add(headMesh, visorMesh, earL, earR, crest);
    this.bodyPivot.add(this.headGroup);

    if (options?.callsign) {
      this.setCallsign(options.callsign, typeof options.suitColor === 'string' ? options.suitColor : '#5C9EFF');
    }
  }

  public setSuitColor(color: string | number) {
    this.suitMat.color.set(color);
  }

  public setCallsign(name: string, accentColor: string) {
    if (this.badgeTexture) this.badgeTexture.dispose();
    const tex = createPlayerBadgeTexture(name, accentColor);
    this.badgeTexture = tex;
    if (!this.badgeMaterial || !this.badgeSprite) {
      this.badgeMaterial = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      this.badgeSprite = new THREE.Sprite(this.badgeMaterial);
      this.badgeSprite.scale.set(1.52, 0.38, 1); // Strict 4:1 ratio
      this.badgeSprite.position.set(0, 2.15, 0);
      this.badgeSprite.renderOrder = 10;
      this.group.add(this.badgeSprite);
    } else {
      this.badgeMaterial.map = tex;
      this.badgeMaterial.needsUpdate = true;
    }
  }

  public setYawInstant(yaw: number) {
    this.targetYaw = yaw;
    this.currentYaw = yaw;
    this.group.rotation.y = yaw;
  }

  public triggerJumpWave() {
    if (this.seated) return;
    this.jumpTimer = 0.72;
  }

  public setSeated(seated: boolean) {
    this.seated = seated;
    if (seated) {
      this.jumpTimer = 0;
    }
  }

  public isSeated() {
    return this.seated;
  }

  public update(
    dt: number,
    speedRatio: number,
    isNearInteractable: boolean,
    motionPaused: boolean,
    airborneY = 0,
    sprinting = false,
  ) {
    // Smooth shortest-angle yaw rotation & subtle banking tilt into turns
    const diff = Math.atan2(
      Math.sin(this.targetYaw - this.currentYaw),
      Math.cos(this.targetYaw - this.currentYaw),
    );
    this.currentYaw += diff * Math.min(1, dt * 12);
    this.group.rotation.y = this.currentYaw;

    this.auraRing.visible = !this.seated && airborneY < 0.12;
    if (this.auraRing.visible) {
      this.auraRing.scale.setScalar(isNearInteractable ? 1.18 : 1.0);
    }

    if (this.seated) {
      this.bodyPivot.position.y = -0.22;
      this.bodyPivot.rotation.set(0, 0, 0);
      this.leftLegPivot.rotation.x = -1.42;
      this.rightLegPivot.rotation.x = -1.42;
      this.leftArmPivot.rotation.x = -0.58;
      this.rightArmPivot.rotation.x = -0.58;
      this.rightArmPivot.rotation.z = 0;
      this.thrusterMat.emissiveIntensity = 0.25;
      if (!motionPaused) {
        this.packCore.rotation.y += dt * 1.6;
        this.packHalo.rotation.z -= dt * 1.1;
      }
      return;
    }

    let waveZ = 0;
    if (this.jumpTimer > 0 && !motionPaused) {
      this.jumpTimer = Math.max(0, this.jumpTimer - dt);
      const p = 1 - this.jumpTimer / 0.72;
      waveZ = Math.sin(p * Math.PI * 3) * 0.34;
    }

    const isAirborne = airborneY > 0.03;
    this.thrusterMat.emissiveIntensity = isAirborne ? 2.2 : sprinting ? 1.4 : 0.45;

    if (motionPaused) {
      this.leftLegPivot.rotation.x = 0;
      this.rightLegPivot.rotation.x = 0;
      this.leftArmPivot.rotation.x = 0;
      this.rightArmPivot.rotation.x = isNearInteractable ? -0.65 : 0;
      this.rightArmPivot.rotation.z = 0;
      this.bodyPivot.position.y = airborneY;
      this.bodyPivot.rotation.set(0, 0, 0);
      return;
    }

    const damp = Math.min(1, dt * 11);
    const targetForwardLean = isAirborne ? 0.1 : sprinting && speedRatio > 0.25 ? 0.15 : speedRatio * 0.06;
    const targetBank = Math.max(-0.16, Math.min(0.16, -diff * 0.22)) * Math.min(1, speedRatio);
    this.bodyPivot.rotation.x += (targetForwardLean - this.bodyPivot.rotation.x) * damp;
    this.bodyPivot.rotation.z += (targetBank - this.bodyPivot.rotation.z) * damp;

    if (isAirborne) {
      this.leftLegPivot.rotation.x += (-0.52 - this.leftLegPivot.rotation.x) * damp;
      this.rightLegPivot.rotation.x += (0.35 - this.rightLegPivot.rotation.x) * damp;
      this.leftArmPivot.rotation.x += (-0.9 - this.leftArmPivot.rotation.x) * damp;
      this.rightArmPivot.rotation.x += (-2.25 - this.rightArmPivot.rotation.x) * damp;
      this.rightArmPivot.rotation.z = waveZ;
      this.bodyPivot.position.y = airborneY;
    } else if (speedRatio > 0.05) {
      this.walkPhase += dt * (6.8 + speedRatio * 5.2);
      const swing = Math.sin(this.walkPhase) * 0.62 * Math.min(1, speedRatio);
      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;
      this.leftArmPivot.rotation.x = -swing * 0.88;
      this.rightArmPivot.rotation.x = this.jumpTimer > 0 ? -2.3 : isNearInteractable ? -0.75 : swing * 0.88;
      this.rightArmPivot.rotation.z = waveZ;
      this.bodyPivot.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.048;
      this.headGroup.rotation.y = Math.max(-0.22, Math.min(0.22, diff * 0.35));
    } else {
      // Idle breathing & subtle settle
      this.walkPhase += dt * 2.2;
      this.leftLegPivot.rotation.x += (0 - this.leftLegPivot.rotation.x) * damp;
      this.rightLegPivot.rotation.x += (0 - this.rightLegPivot.rotation.x) * damp;
      this.leftArmPivot.rotation.x += (0 - this.leftArmPivot.rotation.x) * damp;
      const targetRightArm = this.jumpTimer > 0 ? -2.45 : isNearInteractable ? -0.78 : Math.sin(this.walkPhase) * 0.04;
      this.rightArmPivot.rotation.x += (targetRightArm - this.rightArmPivot.rotation.x) * damp;
      this.rightArmPivot.rotation.z = waveZ;
      this.bodyPivot.position.y = Math.sin(this.walkPhase) * 0.015;
      this.headGroup.rotation.y += (0 - this.headGroup.rotation.y) * damp;
    }

    this.packCore.rotation.y += dt * 1.8;
    this.packHalo.rotation.z -= dt * 1.3;
  }

  public setTargetYaw(yaw: number) {
    this.targetYaw = yaw;
  }

  public dispose() {
    this.badgeTexture?.dispose();
    this.badgeMaterial?.dispose();
    for (const d of this.disposables) d.dispose();
  }
}
