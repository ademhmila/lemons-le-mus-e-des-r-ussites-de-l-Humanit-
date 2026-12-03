import * as THREE from 'three';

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

  private walkPhase = 0;
  private targetYaw = 0;
  private currentYaw = 0;
  private jumpTimer = 0;
  private seated = false;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor() {
    this.group.name = 'ExplorerCharacter';

    const suitMat = new THREE.MeshStandardMaterial({
      color: 0x3b4ec9,
      roughness: 0.42,
      metalness: 0.15,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xe8ecff,
      roughness: 0.35,
      metalness: 0.25,
    });
    const bootMat = new THREE.MeshStandardMaterial({
      color: 0x1b223d,
      roughness: 0.55,
      metalness: 0.2,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x0b1224,
      emissive: 0x2548a8,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.85,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffb703,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.1,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x050814,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });

    this.disposables.push(suitMat, trimMat, bootMat, visorMat, coreMat, shadowMat);

    // Contact shadow disc grounded just above y=0
    const shadowGeo = new THREE.CircleGeometry(0.42, 24);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.y = 0.018;
    this.group.add(shadowMesh);
    this.disposables.push(shadowGeo);

    this.group.add(this.bodyPivot);

    // Legs (hip pivot at y = 0.72; leg extends down 0.72m to y = 0.0)
    const legGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.54, 14);
    const bootGeo = new THREE.BoxGeometry(0.16, 0.16, 0.24);
    this.disposables.push(legGeo, bootGeo);

    const buildLeg = (pivot: THREE.Group, xOffset: number) => {
      pivot.position.set(xOffset, 0.72, 0);
      const legMesh = new THREE.Mesh(legGeo, suitMat);
      legMesh.position.y = -0.29;
      legMesh.castShadow = true;

      const bootMesh = new THREE.Mesh(bootGeo, bootMat);
      bootMesh.position.set(0, -0.64, 0.04); // bottom sits cleanly at -0.72 => world y = 0.00
      bootMesh.castShadow = true;

      pivot.add(legMesh, bootMesh);
      this.bodyPivot.add(pivot);
    };

    buildLeg(this.leftLegPivot, -0.14);
    buildLeg(this.rightLegPivot, 0.14);

    // Torso (y = 0.72 to 1.38)
    const torsoGeo = new THREE.CylinderGeometry(0.24, 0.2, 0.62, 18);
    const collarGeo = new THREE.TorusGeometry(0.17, 0.032, 10, 24);
    collarGeo.rotateX(Math.PI / 2);
    this.disposables.push(torsoGeo, collarGeo);

    const torsoMesh = new THREE.Mesh(torsoGeo, trimMat);
    torsoMesh.position.y = 1.05;
    torsoMesh.castShadow = true;

    const chestBandGeo = new THREE.CylinderGeometry(0.245, 0.225, 0.26, 18);
    this.disposables.push(chestBandGeo);
    const chestBand = new THREE.Mesh(chestBandGeo, suitMat);
    chestBand.position.y = 1.12;
    chestBand.castShadow = true;

    const collar = new THREE.Mesh(collarGeo, trimMat);
    collar.position.y = 1.36;

    // Chrono-Pack on back (-Z)
    const packGeo = new THREE.BoxGeometry(0.28, 0.34, 0.15);
    const coreGeo = new THREE.OctahedronGeometry(0.07, 1);
    this.disposables.push(packGeo, coreGeo);
    const packMesh = new THREE.Mesh(packGeo, bootMat);
    packMesh.position.set(0, 1.1, -0.24);
    packMesh.castShadow = true;

    this.packCore = new THREE.Mesh(coreGeo, coreMat);
    this.packCore.position.set(0, 1.1, -0.33);

    this.bodyPivot.add(torsoMesh, chestBand, collar, packMesh, this.packCore);

    // Arms (shoulder pivot at y = 1.30)
    const armGeo = new THREE.CylinderGeometry(0.065, 0.055, 0.46, 12);
    const handGeo = new THREE.SphereGeometry(0.068, 12, 12);
    this.disposables.push(armGeo, handGeo);

    const buildArm = (pivot: THREE.Group, xOffset: number) => {
      pivot.position.set(xOffset, 1.3, 0);
      const armMesh = new THREE.Mesh(armGeo, suitMat);
      armMesh.position.y = -0.24;
      armMesh.castShadow = true;

      const handMesh = new THREE.Mesh(handGeo, trimMat);
      handMesh.position.y = -0.49;
      handMesh.castShadow = true;

      pivot.add(armMesh, handMesh);
      this.bodyPivot.add(pivot);
    };

    buildArm(this.leftArmPivot, -0.31);
    buildArm(this.rightArmPivot, 0.31);

    // Head + Visor (+Z forward)
    this.headGroup.position.set(0, 1.57, 0);
    const headGeo = new THREE.SphereGeometry(0.21, 20, 16);
    const visorGeo = new THREE.SphereGeometry(0.185, 18, 14, 0, Math.PI, 0.35, 1.15);
    this.disposables.push(headGeo, visorGeo);

    const headMesh = new THREE.Mesh(headGeo, trimMat);
    headMesh.castShadow = true;
    const visorMesh = new THREE.Mesh(visorGeo, visorMat);
    visorMesh.position.set(0, 0.01, 0.05);

    this.headGroup.add(headMesh, visorMesh);
    this.bodyPivot.add(this.headGroup);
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

  public update(dt: number, speedRatio: number, isNearInteractable: boolean, motionPaused: boolean) {
    // Smooth shortest-angle yaw rotation
    const diff = Math.atan2(
      Math.sin(this.targetYaw - this.currentYaw),
      Math.cos(this.targetYaw - this.currentYaw),
    );
    this.currentYaw += diff * Math.min(1, dt * 12);
    this.group.rotation.y = this.currentYaw;

    if (this.seated) {
      this.bodyPivot.position.y = -0.22;
      this.leftLegPivot.rotation.x = -1.42;
      this.rightLegPivot.rotation.x = -1.42;
      this.leftArmPivot.rotation.x = -0.58;
      this.rightArmPivot.rotation.x = -0.58;
      this.rightArmPivot.rotation.z = 0;
      if (!motionPaused) {
        this.packCore.rotation.y += dt * 1.6;
      }
      return;
    }

    let jumpOffset = 0;
    let waveZ = 0;
    if (this.jumpTimer > 0 && !motionPaused) {
      this.jumpTimer = Math.max(0, this.jumpTimer - dt);
      const p = 1 - this.jumpTimer / 0.72;
      jumpOffset = Math.sin(p * Math.PI) * 0.68;
      waveZ = Math.sin(p * Math.PI * 3) * 0.32;
    }

    if (motionPaused) {
      this.leftLegPivot.rotation.x = 0;
      this.rightLegPivot.rotation.x = 0;
      this.leftArmPivot.rotation.x = 0;
      this.rightArmPivot.rotation.x = isNearInteractable ? -0.65 : 0;
      this.rightArmPivot.rotation.z = 0;
      this.bodyPivot.position.y = 0;
      return;
    }

    if (speedRatio > 0.05) {
      this.walkPhase += dt * (6.5 + speedRatio * 5.0);
      const swing = Math.sin(this.walkPhase) * 0.58 * Math.min(1, speedRatio);
      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;
      this.leftArmPivot.rotation.x = -swing * 0.85;
      this.rightArmPivot.rotation.x = this.jumpTimer > 0 ? -2.3 : isNearInteractable ? -0.75 : swing * 0.85;
      this.rightArmPivot.rotation.z = waveZ;
      this.bodyPivot.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.045 + jumpOffset;
      this.headGroup.rotation.y = 0;
    } else {
      // Idle breathing & subtle settle
      this.walkPhase += dt * 2.2;
      const damp = Math.min(1, dt * 10);
      this.leftLegPivot.rotation.x += (0 - this.leftLegPivot.rotation.x) * damp;
      this.rightLegPivot.rotation.x += (0 - this.rightLegPivot.rotation.x) * damp;
      this.leftArmPivot.rotation.x += (0 - this.leftArmPivot.rotation.x) * damp;
      const targetRightArm = this.jumpTimer > 0 ? -2.45 : isNearInteractable ? -0.78 : Math.sin(this.walkPhase) * 0.04;
      this.rightArmPivot.rotation.x += (targetRightArm - this.rightArmPivot.rotation.x) * damp;
      this.rightArmPivot.rotation.z = waveZ;
      this.bodyPivot.position.y = Math.sin(this.walkPhase) * 0.015 + jumpOffset;
    }

    this.packCore.rotation.y += dt * 1.6;
  }

  public setTargetYaw(yaw: number) {
    this.targetYaw = yaw;
  }

  public dispose() {
    for (const d of this.disposables) d.dispose();
  }
}
