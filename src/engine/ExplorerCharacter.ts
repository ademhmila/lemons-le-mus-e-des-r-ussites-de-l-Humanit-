import * as THREE from 'three';
import type { CharacterArchetype } from '@/multiplayer/types';
import { createPlayerBadgeTexture } from './ProceduralMaterials';

export interface ExplorerCharacterOptions {
  suitColor?: string | number;
  archetype?: CharacterArchetype;
  callsign?: string;
}

/**
 * Articulated stylized 3D explorer character supporting 4 distinct archetypes:
 * - 'chrono': Sleek spacefarer with curved visor, dorsal crest & twin-thruster gyro pack
 * - 'nova': Bio-mage with cyber-crown, twin orbiting crystal orbs & floating star-halo
 * - 'titan': Heavy mech-guardian with armored pauldrons, dual antennae & twin-rotor turbines
 * - 'echo': Agile cyber-lynx with twitching cyber-ears & segmented swaying neon tail
 *
 * Local origin (0, 0, 0) rests strictly at boot soles so the character never floats or clips.
 * Forward direction is +Z.
 */
export class ExplorerCharacter {
  public readonly group = new THREE.Group();
  private bodyPivot = new THREE.Group();
  private headGroup = new THREE.Group();
  private leftLegPivot = new THREE.Group();
  private rightLegPivot = new THREE.Group();
  private leftArmPivot = new THREE.Group();
  private rightArmPivot = new THREE.Group();

  private auraRing!: THREE.Mesh;
  private auraMat!: THREE.MeshBasicMaterial;
  private suitMat!: THREE.MeshStandardMaterial;
  private thrusterMat!: THREE.MeshStandardMaterial;

  // Dynamic animated accessories populated per archetype
  private spinZParts: THREE.Object3D[] = [];
  private spinYParts: THREE.Object3D[] = [];
  private orbitOrbs: THREE.Object3D[] = [];
  private tailSegments: THREE.Object3D[] = [];
  private earPivots: THREE.Object3D[] = [];

  private badgeSprite: THREE.Sprite | null = null;
  private badgeTexture: THREE.CanvasTexture | null = null;
  private badgeMaterial: THREE.SpriteMaterial | null = null;

  private archetype: CharacterArchetype;
  private suitColorHex: string | number;
  private walkPhase = 0;
  private idleClock = 0;
  private targetYaw = 0;
  private currentYaw = 0;
  private jumpTimer = 0;
  private doorAnimTimer = 0;
  private prevAirborneY = 0;
  private landingSquash = 0;
  private seated = false;
  private sitBlend = 0;

  private baseDisposables: Array<{ dispose: () => void }> = [];
  private bodyDisposables: Array<{ dispose: () => void }> = [];

  constructor(options?: ExplorerCharacterOptions) {
    this.group.name = 'ExplorerCharacter';
    this.archetype = options?.archetype ?? 'chrono';
    this.suitColorHex = options?.suitColor ?? '#5C9EFF';

    this.suitMat = new THREE.MeshStandardMaterial({
      color: this.suitColorHex,
      roughness: 0.34,
      metalness: 0.28,
    });
    this.thrusterMat = new THREE.MeshStandardMaterial({
      color: 0x58e6d3,
      emissive: 0x58e6d3,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x050814,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });
    this.auraMat = new THREE.MeshBasicMaterial({
      color: this.suitColorHex,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const shadowGeo = new THREE.CircleGeometry(0.46, 24);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.y = 0.018;

    const auraGeo = new THREE.RingGeometry(0.45, 0.52, 32);
    auraGeo.rotateX(-Math.PI / 2);
    this.auraRing = new THREE.Mesh(auraGeo, this.auraMat);
    this.auraRing.position.y = 0.02;

    this.group.add(shadowMesh, this.auraRing, this.bodyPivot);
    this.baseDisposables.push(
      this.suitMat,
      this.thrusterMat,
      shadowMat,
      this.auraMat,
      shadowGeo,
      auraGeo,
    );

    this.rebuildBody();

    if (options?.callsign) {
      this.setCallsign(
        options.callsign,
        typeof this.suitColorHex === 'string' ? this.suitColorHex : '#5C9EFF',
      );
    }
  }

  private clearBody() {
    this.bodyPivot.clear();
    for (const d of this.bodyDisposables) d.dispose();
    this.bodyDisposables = [];
    this.spinZParts = [];
    this.spinYParts = [];
    this.orbitOrbs = [];
    this.tailSegments = [];
    this.earPivots = [];
  }

  private track<T extends { dispose: () => void }>(d: T): T {
    this.bodyDisposables.push(d);
    return d;
  }

  private rebuildBody() {
    this.clearBody();

    this.headGroup = new THREE.Group();
    this.leftLegPivot = new THREE.Group();
    this.rightLegPivot = new THREE.Group();
    this.leftArmPivot = new THREE.Group();
    this.rightArmPivot = new THREE.Group();

    const trimMat = this.track(
      new THREE.MeshStandardMaterial({
        color: this.archetype === 'titan' ? 0xdbe3f7 : 0xf1f4ff,
        roughness: 0.28,
        metalness: 0.34,
      }),
    );
    const darkMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x151c35,
        roughness: 0.45,
        metalness: 0.36,
      }),
    );
    const glowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x58e6d3,
        emissive: this.archetype === 'echo' ? 0xff70b5 : this.archetype === 'titan' ? 0xffb703 : 0x2fdac4,
        emissiveIntensity: 1.0,
        roughness: 0.2,
        metalness: 0.4,
      }),
    );
    const visorMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x08132a,
        emissive:
          this.archetype === 'nova'
            ? 0x00e5ff
            : this.archetype === 'titan'
              ? 0xff9f1c
              : this.archetype === 'echo'
                ? 0xff5ca8
                : 0x3a7bff,
        emissiveIntensity: 0.85,
        roughness: 0.12,
        metalness: 0.9,
      }),
    );
    const coreMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xffd470,
        emissive: this.archetype === 'nova' ? 0x58e6d3 : 0xffb703,
        emissiveIntensity: 1.6,
        roughness: 0.18,
        metalness: 0.25,
      }),
    );

    // 1. Legs (strictly grounded: boot sole at local y = 0.00)
    const isTitan = this.archetype === 'titan';
    const legHipOffset = isTitan ? 0.175 : 0.145;
    const legRadiusTop = isTitan ? 0.115 : this.archetype === 'nova' ? 0.075 : 0.088;
    const legRadiusBot = isTitan ? 0.105 : 0.072;
    const bootW = isTitan ? 0.21 : 0.165;
    const bootH = 0.16;
    const bootD = isTitan ? 0.3 : 0.25;

    const legGeo = this.track(new THREE.CylinderGeometry(legRadiusTop, legRadiusBot, 0.54, 14));
    const bootGeo = this.track(new THREE.BoxGeometry(bootW, bootH, bootD));
    const bootTrimGeo = this.track(new THREE.BoxGeometry(bootW + 0.01, 0.032, bootD + 0.01));

    const buildLeg = (pivot: THREE.Group, xOffset: number) => {
      pivot.position.set(xOffset, 0.72, 0);
      const legMesh = new THREE.Mesh(legGeo, isTitan ? darkMat : this.suitMat);
      legMesh.position.y = -0.29;
      legMesh.castShadow = true;

      const bootMesh = new THREE.Mesh(bootGeo, darkMat);
      bootMesh.position.set(0, -0.64, 0.04); // bottom at -0.72 => local y = 0.00
      bootMesh.castShadow = true;

      const bootTrim = new THREE.Mesh(bootTrimGeo, glowMat);
      bootTrim.position.set(0, -0.695, 0.04);

      pivot.add(legMesh, bootMesh, bootTrim);
      this.bodyPivot.add(pivot);
    };
    buildLeg(this.leftLegPivot, -legHipOffset);
    buildLeg(this.rightLegPivot, legHipOffset);

    // 2. Torso & Archetype Silhouette
    const collarGeo = this.track(new THREE.TorusGeometry(0.18, 0.032, 10, 24));
    collarGeo.rotateX(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, glowMat);
    collar.position.y = 1.36;
    this.bodyPivot.add(collar);

    if (this.archetype === 'titan') {
      // Heavy hexagonal armored chassis + twin back turbines
      const torsoGeo = this.track(new THREE.CylinderGeometry(0.32, 0.25, 0.64, 6));
      const chestPlateGeo = this.track(new THREE.BoxGeometry(0.46, 0.34, 0.36));
      const chestCoreGeo = this.track(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 8));
      chestCoreGeo.rotateX(Math.PI / 2);

      const torso = new THREE.Mesh(torsoGeo, this.suitMat);
      torso.position.y = 1.06;
      torso.castShadow = true;
      const plate = new THREE.Mesh(chestPlateGeo, trimMat);
      plate.position.set(0, 1.15, 0.04);
      const chestCore = new THREE.Mesh(chestCoreGeo, coreMat);
      chestCore.position.set(0, 1.16, 0.23);

      const packGeo = this.track(new THREE.BoxGeometry(0.38, 0.38, 0.2));
      const pack = new THREE.Mesh(packGeo, darkMat);
      pack.position.set(0, 1.12, -0.27);
      const rotorHubGeo = this.track(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16));
      rotorHubGeo.rotateX(Math.PI / 2);
      const rotorBladeGeo = this.track(new THREE.BoxGeometry(0.24, 0.035, 0.02));
      for (const sx of [-0.14, 0.14]) {
        const rotorGrp = new THREE.Group();
        rotorGrp.position.set(sx, 1.15, -0.39);
        const hub = new THREE.Mesh(rotorHubGeo, this.thrusterMat);
        const b1 = new THREE.Mesh(rotorBladeGeo, glowMat);
        const b2 = new THREE.Mesh(rotorBladeGeo, glowMat);
        b2.rotation.z = Math.PI / 2;
        rotorGrp.add(hub, b1, b2);
        this.spinZParts.push(rotorGrp);
        this.bodyPivot.add(rotorGrp);
      }
      this.bodyPivot.add(torso, plate, chestCore, pack);
    } else if (this.archetype === 'nova') {
      // Sleek bio-mage tunic + glowing floating star-halo + twin orbiting crystal orbs
      const torsoGeo = this.track(new THREE.CylinderGeometry(0.21, 0.18, 0.58, 18));
      const tunicSkirtGeo = this.track(new THREE.CylinderGeometry(0.21, 0.31, 0.32, 18, 1, true));
      const tunicMat = this.track(
        new THREE.MeshStandardMaterial({
          color: this.suitColorHex,
          roughness: 0.35,
          metalness: 0.25,
          side: THREE.DoubleSide,
        }),
      );
      const torso = new THREE.Mesh(torsoGeo, trimMat);
      torso.position.y = 1.05;
      torso.castShadow = true;
      const skirt = new THREE.Mesh(tunicSkirtGeo, tunicMat);
      skirt.position.y = 0.78;
      const sashGeo = this.track(new THREE.OctahedronGeometry(0.07, 0));
      const sash = new THREE.Mesh(sashGeo, coreMat);
      sash.position.set(0, 1.15, 0.21);

      const haloGeo = this.track(new THREE.TorusGeometry(0.38, 0.022, 10, 32));
      const starHalo = new THREE.Mesh(haloGeo, glowMat);
      starHalo.position.set(0, 1.24, -0.25);
      this.spinZParts.push(starHalo);

      const orbGeo = this.track(new THREE.OctahedronGeometry(0.085, 0));
      const orbL = new THREE.Mesh(orbGeo, this.thrusterMat);
      orbL.position.set(-0.46, 1.46, -0.05);
      const orbR = new THREE.Mesh(orbGeo, this.thrusterMat);
      orbR.position.set(0.46, 1.46, -0.05);
      this.orbitOrbs.push(orbL, orbR);
      this.spinYParts.push(orbL, orbR);

      this.bodyPivot.add(torso, skirt, sash, starHalo, orbL, orbR);
    } else if (this.archetype === 'echo') {
      // Nimble cyber-courier torso + audio chest bar + articulated multi-segment neon tail (-Z)
      const torsoGeo = this.track(new THREE.CylinderGeometry(0.22, 0.18, 0.6, 18));
      const vestGeo = this.track(new THREE.CylinderGeometry(0.23, 0.2, 0.34, 18));
      const barGeo = this.track(new THREE.BoxGeometry(0.18, 0.04, 0.04));
      const torso = new THREE.Mesh(torsoGeo, darkMat);
      torso.position.y = 1.05;
      torso.castShadow = true;
      const vest = new THREE.Mesh(vestGeo, this.suitMat);
      vest.position.y = 1.12;
      const eqBar = new THREE.Mesh(barGeo, glowMat);
      eqBar.position.set(0, 1.16, 0.22);

      const segGeo = this.track(new THREE.CapsuleGeometry(0.036, 0.12, 6, 8));
      segGeo.rotateX(Math.PI / 2);
      const tailRoot = new THREE.Group();
      tailRoot.position.set(0, 0.84, -0.22);
      let parentNode: THREE.Object3D = tailRoot;
      for (let i = 0; i < 4; i++) {
        const segPivot = new THREE.Group();
        segPivot.position.set(0, i === 0 ? 0 : 0.05, i === 0 ? 0 : -0.17);
        const segMesh = new THREE.Mesh(segGeo, i === 3 ? glowMat : this.suitMat);
        segMesh.position.set(0, 0.02, -0.08);
        segPivot.add(segMesh);
        parentNode.add(segPivot);
        this.tailSegments.push(segPivot);
        parentNode = segPivot;
      }
      this.bodyPivot.add(torso, vest, eqBar, tailRoot);
    } else {
      // 'chrono' Voyager: Armored torso + chest diamond + twin-thruster gyro pack
      const torsoGeo = this.track(new THREE.CylinderGeometry(0.245, 0.205, 0.62, 18));
      const chestBandGeo = this.track(new THREE.CylinderGeometry(0.252, 0.23, 0.27, 18));
      const chestEmblemGeo = this.track(new THREE.OctahedronGeometry(0.06, 0));

      const torsoMesh = new THREE.Mesh(torsoGeo, trimMat);
      torsoMesh.position.y = 1.05;
      torsoMesh.castShadow = true;
      const chestBand = new THREE.Mesh(chestBandGeo, this.suitMat);
      chestBand.position.y = 1.12;
      const chestEmblem = new THREE.Mesh(chestEmblemGeo, coreMat);
      chestEmblem.position.set(0, 1.14, 0.24);

      const packGeo = this.track(new THREE.BoxGeometry(0.3, 0.36, 0.16));
      const coreGeo = this.track(new THREE.OctahedronGeometry(0.075, 1));
      const haloGeo = this.track(new THREE.TorusGeometry(0.13, 0.016, 8, 24));
      const nozzleGeo = this.track(new THREE.CylinderGeometry(0.045, 0.06, 0.11, 12));

      const packMesh = new THREE.Mesh(packGeo, darkMat);
      packMesh.position.set(0, 1.1, -0.25);
      const packCore = new THREE.Mesh(coreGeo, coreMat);
      packCore.position.set(0, 1.12, -0.35);
      const packHalo = new THREE.Mesh(haloGeo, glowMat);
      packHalo.position.set(0, 1.12, -0.35);
      const nozzleL = new THREE.Mesh(nozzleGeo, this.thrusterMat);
      nozzleL.position.set(-0.09, 0.89, -0.26);
      const nozzleR = new THREE.Mesh(nozzleGeo, this.thrusterMat);
      nozzleR.position.set(0.09, 0.89, -0.26);

      this.spinYParts.push(packCore);
      this.spinZParts.push(packHalo);
      this.bodyPivot.add(torsoMesh, chestBand, chestEmblem, packMesh, packCore, packHalo, nozzleL, nozzleR);
    }

    // 3. Arms with Archetype Pauldrons & Hands
    const armX = isTitan ? 0.39 : 0.31;
    const pauldronGeo = this.track(
      isTitan ? new THREE.BoxGeometry(0.22, 0.18, 0.24) : new THREE.SphereGeometry(0.105, 12, 10),
    );
    const armGeo = this.track(new THREE.CylinderGeometry(isTitan ? 0.088 : 0.066, isTitan ? 0.078 : 0.056, 0.46, 12));
    const handGeo = this.track(
      isTitan ? new THREE.BoxGeometry(0.13, 0.13, 0.14) : new THREE.SphereGeometry(0.068, 12, 12),
    );

    const buildArm = (pivot: THREE.Group, xOffset: number) => {
      pivot.position.set(xOffset, 1.3, 0);
      const pauldron = new THREE.Mesh(pauldronGeo, trimMat);
      if (!isTitan) pauldron.scale.set(1.15, 0.75, 1.1);
      pauldron.castShadow = true;

      const armMesh = new THREE.Mesh(armGeo, this.suitMat);
      armMesh.position.y = -0.24;
      armMesh.castShadow = true;

      const handMesh = new THREE.Mesh(handGeo, glowMat);
      handMesh.position.y = -0.49;
      handMesh.castShadow = true;

      pivot.add(pauldron, armMesh, handMesh);
      this.bodyPivot.add(pivot);
    };
    buildArm(this.leftArmPivot, -armX);
    buildArm(this.rightArmPivot, armX);

    // 4. Sculpted Head (+Z forward) per Archetype
    this.headGroup.position.set(0, 1.58, 0);

    if (this.archetype === 'titan') {
      const helmGeo = this.track(new THREE.BoxGeometry(0.38, 0.34, 0.36));
      const visorBarGeo = this.track(new THREE.BoxGeometry(0.32, 0.1, 0.06));
      const antennaGeo = this.track(new THREE.CylinderGeometry(0.015, 0.022, 0.22, 8));
      const helm = new THREE.Mesh(helmGeo, trimMat);
      helm.castShadow = true;
      const visor = new THREE.Mesh(visorBarGeo, visorMat);
      visor.position.set(0, 0.02, 0.17);
      const antL = new THREE.Mesh(antennaGeo, glowMat);
      antL.position.set(-0.15, 0.25, -0.05);
      const antR = new THREE.Mesh(antennaGeo, glowMat);
      antR.position.set(0.15, 0.25, -0.05);
      this.headGroup.add(helm, visor, antL, antR);
    } else if (this.archetype === 'nova') {
      const headGeo = this.track(new THREE.SphereGeometry(0.205, 22, 18));
      const visorGeo = this.track(new THREE.SphereGeometry(0.185, 20, 16, 0, Math.PI, 0.35, 1.1));
      const crownGeo = this.track(new THREE.TorusGeometry(0.22, 0.024, 8, 24));
      crownGeo.rotateX(Math.PI / 2.3);
      const gemGeo = this.track(new THREE.OctahedronGeometry(0.055, 0));
      const head = new THREE.Mesh(headGeo, trimMat);
      const visor = new THREE.Mesh(visorGeo, visorMat);
      visor.position.set(0, 0.01, 0.045);
      const crown = new THREE.Mesh(crownGeo, coreMat);
      crown.position.set(0, 0.16, 0);
      const gem = new THREE.Mesh(gemGeo, glowMat);
      gem.position.set(0, 0.22, 0.16);
      this.headGroup.add(head, visor, crown, gem);
    } else if (this.archetype === 'echo') {
      const headGeo = this.track(new THREE.SphereGeometry(0.21, 22, 18));
      const visorGeo = this.track(new THREE.SphereGeometry(0.195, 20, 16, 0, Math.PI, 0.3, 1.15));
      const earConeGeo = this.track(new THREE.ConeGeometry(0.085, 0.2, 4));
      const head = new THREE.Mesh(headGeo, darkMat);
      const visor = new THREE.Mesh(visorGeo, visorMat);
      visor.position.set(0, 0, 0.04);

      const earL = new THREE.Group();
      earL.position.set(-0.14, 0.17, 0);
      earL.rotation.z = 0.28;
      earL.add(new THREE.Mesh(earConeGeo, glowMat));

      const earR = new THREE.Group();
      earR.position.set(0.14, 0.17, 0);
      earR.rotation.z = -0.28;
      earR.add(new THREE.Mesh(earConeGeo, glowMat));

      this.earPivots.push(earL, earR);
      this.headGroup.add(head, visor, earL, earR);
    } else {
      const headGeo = this.track(new THREE.SphereGeometry(0.215, 22, 18));
      const visorGeo = this.track(new THREE.SphereGeometry(0.192, 20, 16, 0, Math.PI, 0.35, 1.15));
      const earPodGeo = this.track(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 14));
      earPodGeo.rotateZ(Math.PI / 2);
      const crestGeo = this.track(new THREE.BoxGeometry(0.04, 0.08, 0.24));

      const headMesh = new THREE.Mesh(headGeo, trimMat);
      headMesh.castShadow = true;
      const visorMesh = new THREE.Mesh(visorGeo, visorMat);
      visorMesh.position.set(0, 0.01, 0.05);
      const earL = new THREE.Mesh(earPodGeo, glowMat);
      earL.position.set(-0.21, 0, 0);
      const earR = new THREE.Mesh(earPodGeo, glowMat);
      earR.position.set(0.21, 0, 0);
      const crest = new THREE.Mesh(crestGeo, this.suitMat);
      crest.position.set(0, 0.21, -0.02);

      this.headGroup.add(headMesh, visorMesh, earL, earR, crest);
    }

    this.bodyPivot.add(this.headGroup);
  }

  public setArchetype(archetype: CharacterArchetype) {
    if (this.archetype === archetype) return;
    this.archetype = archetype;
    this.rebuildBody();
  }

  public getArchetype(): CharacterArchetype {
    return this.archetype;
  }

  public setSuitColor(color: string | number) {
    this.suitColorHex = color;
    this.suitMat.color.set(color);
    this.auraMat.color.set(color);
  }

  public setCallsign(name: string, accentColor: string) {
    if (this.badgeTexture) this.badgeTexture.dispose();
    const tex = createPlayerBadgeTexture(name, accentColor);
    this.badgeTexture = tex;
    if (!this.badgeMaterial || !this.badgeSprite) {
      this.badgeMaterial = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      this.badgeSprite = new THREE.Sprite(this.badgeMaterial);
      this.badgeSprite.scale.set(1.52, 0.38, 1); // Strict 4:1 ratio
      this.badgeSprite.position.set(0, 2.22, 0);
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
    this.jumpTimer = 0.78;
  }

  public triggerDoorOpenAnim() {
    if (this.seated) return;
    this.doorAnimTimer = 0.72;
  }

  public setSeated(seated: boolean) {
    this.seated = seated;
    if (seated) this.jumpTimer = 0;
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
    const diff = Math.atan2(
      Math.sin(this.targetYaw - this.currentYaw),
      Math.cos(this.targetYaw - this.currentYaw),
    );
    this.currentYaw += diff * Math.min(1, dt * 12);
    this.group.rotation.y = this.currentYaw;

    // Subtle landing squash impulse when boots touch floor after a jump
    if (this.prevAirborneY > 0.05 && airborneY <= 0.02) {
      this.landingSquash = 0.16;
    }
    this.prevAirborneY = airborneY;
    if (this.landingSquash > 0.001) {
      this.landingSquash = Math.max(0, this.landingSquash - dt * 1.1);
    }
    const squashY = 1 - this.landingSquash;
    const squashXZ = 1 + this.landingSquash * 0.55;
    this.bodyPivot.scale.set(squashXZ, squashY, squashXZ);

    const targetSit = this.seated ? 1 : 0;
    if (motionPaused) {
      this.sitBlend = targetSit;
    } else {
      const sitRate = Math.min(1, dt * 7.5);
      this.sitBlend += (targetSit - this.sitBlend) * sitRate;
      if (Math.abs(this.sitBlend - targetSit) < 0.002) this.sitBlend = targetSit;
    }

    this.auraRing.visible = this.sitBlend < 0.25 && airborneY < 0.12;
    if (this.auraRing.visible) {
      const auraPulse = isNearInteractable
        ? 1.18 + Math.sin(this.idleClock * 5) * 0.05
        : 1.0 + Math.sin(this.idleClock * 2.4) * 0.025;
      this.auraRing.scale.setScalar(auraPulse);
    }

    if (this.seated || this.sitBlend > 0.01) {
      const sb = this.sitBlend;
      const hipDrop = this.archetype === 'titan' ? -0.24 : -0.22;
      const armRest = this.archetype === 'titan' ? -0.64 : -0.58;
      this.bodyPivot.position.y = hipDrop * sb + (motionPaused ? 0 : Math.sin(this.idleClock * 1.8) * 0.008 * sb);
      this.bodyPivot.rotation.set(0.04 * sb, 0, 0);
      this.leftLegPivot.rotation.x = -1.42 * sb;
      this.rightLegPivot.rotation.x = -1.42 * sb;
      this.leftArmPivot.rotation.x = armRest * sb;
      this.rightArmPivot.rotation.x = armRest * sb;
      this.leftArmPivot.rotation.z = -0.08 * sb;
      this.rightArmPivot.rotation.z = 0.08 * sb;
      this.headGroup.rotation.x = motionPaused ? -0.04 * sb : (-0.04 + Math.sin(this.idleClock * 1.1) * 0.035) * sb;
      this.headGroup.rotation.y = motionPaused ? 0 : Math.sin(this.idleClock * 0.6) * 0.08 * sb;
      this.thrusterMat.emissiveIntensity = 0.3 + (1 - sb) * 0.25;
      if (!motionPaused) {
        this.idleClock += dt;
        this.animateAccessories(dt, 0.32 + (1 - sb) * 0.4, false, sb);
      }
      if (this.seated || sb > 0.05) {
        return;
      }
    }

    let waveZ = 0;
    if (this.jumpTimer > 0 && !motionPaused) {
      this.jumpTimer = Math.max(0, this.jumpTimer - dt);
      const p = 1 - this.jumpTimer / 0.78;
      waveZ = Math.sin(p * Math.PI * 3.5) * 0.42;
    }

    let doorEnv = 0;
    if (this.doorAnimTimer > 0 && !motionPaused) {
      this.doorAnimTimer = Math.max(0, this.doorAnimTimer - dt);
      const dp = 1 - this.doorAnimTimer / 0.72;
      doorEnv = Math.sin(dp * Math.PI);
    }

    const isAirborne = airborneY > 0.03;
    this.thrusterMat.emissiveIntensity =
      (isAirborne ? 2.4 : sprinting ? 1.55 : 0.55) + doorEnv * 1.1;

    if (motionPaused) {
      this.leftLegPivot.rotation.x = 0;
      this.rightLegPivot.rotation.x = 0;
      this.leftArmPivot.rotation.x = 0;
      this.leftArmPivot.rotation.z = 0;
      this.rightArmPivot.rotation.x = isNearInteractable ? -0.65 : 0;
      this.rightArmPivot.rotation.z = 0;
      this.bodyPivot.position.y = airborneY;
      this.bodyPivot.rotation.set(0, 0, 0);
      return;
    }

    this.idleClock += dt;
    const damp = Math.min(1, dt * 11);
    const targetForwardLean =
      (isAirborne ? 0.1 : sprinting && speedRatio > 0.25 ? 0.16 : speedRatio * 0.07) +
      doorEnv * 0.13;
    const targetBank = Math.max(-0.18, Math.min(0.18, -diff * 0.24)) * Math.min(1, speedRatio);
    this.bodyPivot.rotation.x += (targetForwardLean - this.bodyPivot.rotation.x) * damp;
    this.bodyPivot.rotation.z += (targetBank - this.bodyPivot.rotation.z) * damp;

    const twoHandedPush = this.archetype === 'titan' || this.archetype === 'nova';
    const doorRightArmX = -1.52 * doorEnv;
    const doorLeftArmX = twoHandedPush ? -1.38 * doorEnv : 0;
    const doorRightArmZ = this.archetype === 'nova' ? -0.32 * doorEnv : 0.18 * doorEnv;
    const doorLeftArmZ = this.archetype === 'nova' ? 0.32 * doorEnv : twoHandedPush ? -0.14 * doorEnv : 0;

    if (isAirborne) {
      this.leftLegPivot.rotation.x += (-0.54 - this.leftLegPivot.rotation.x) * damp;
      this.rightLegPivot.rotation.x += (0.36 - this.rightLegPivot.rotation.x) * damp;
      this.leftArmPivot.rotation.x += (-0.95 - this.leftArmPivot.rotation.x) * damp;
      this.leftArmPivot.rotation.z = doorLeftArmZ;
      this.rightArmPivot.rotation.x += (-2.3 - this.rightArmPivot.rotation.x) * damp;
      this.rightArmPivot.rotation.z = waveZ + doorRightArmZ;
      this.bodyPivot.position.y = airborneY;
      this.headGroup.rotation.x = -0.12;
      this.animateAccessories(dt, 2.2 + doorEnv * 1.4, true);
    } else if (speedRatio > 0.05) {
      this.walkPhase += dt * (6.8 + speedRatio * 5.4);
      const swing = Math.sin(this.walkPhase) * 0.64 * Math.min(1, speedRatio);
      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;
      this.leftArmPivot.rotation.x = doorEnv > 0.05 ? doorLeftArmX + -swing * 0.25 : -swing * 0.92;
      this.leftArmPivot.rotation.z = doorLeftArmZ;
      this.rightArmPivot.rotation.x =
        doorEnv > 0.05
          ? doorRightArmX
          : this.jumpTimer > 0
            ? -2.35
            : isNearInteractable
              ? -0.75
              : swing * 0.92;
      this.rightArmPivot.rotation.z = waveZ + doorRightArmZ;
      this.bodyPivot.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.052;
      this.bodyPivot.rotation.y = Math.sin(this.walkPhase) * 0.06 * Math.min(1, speedRatio);
      this.headGroup.rotation.y = Math.max(-0.24, Math.min(0.24, diff * 0.35));
      this.headGroup.rotation.x = 0.03 + doorEnv * 0.08;
      this.animateAccessories(dt, (sprinting ? 2.1 : 1.35) + doorEnv * 1.5, sprinting || doorEnv > 0.2);
    } else {
      // Expressive calm idle breathing, weight shift & door-opening push/wave reach
      this.walkPhase += dt * 2.1;
      this.leftLegPivot.rotation.x += (0 - this.leftLegPivot.rotation.x) * damp;
      this.rightLegPivot.rotation.x += (0 - this.rightLegPivot.rotation.x) * damp;
      const idleArmL = Math.sin(this.idleClock * 1.9) * 0.05;
      const targetLeftArm = doorEnv > 0.05 ? doorLeftArmX : idleArmL;
      this.leftArmPivot.rotation.x += (targetLeftArm - this.leftArmPivot.rotation.x) * damp;
      this.leftArmPivot.rotation.z += (doorLeftArmZ - this.leftArmPivot.rotation.z) * damp;
      const targetRightArm =
        doorEnv > 0.05
          ? doorRightArmX
          : this.jumpTimer > 0
            ? -2.45
            : isNearInteractable
              ? -0.78
              : -idleArmL;
      this.rightArmPivot.rotation.x += (targetRightArm - this.rightArmPivot.rotation.x) * damp;
      this.rightArmPivot.rotation.z = waveZ + doorRightArmZ;
      this.bodyPivot.position.y = Math.sin(this.idleClock * 2.2) * 0.018;
      this.bodyPivot.rotation.y += (Math.sin(this.idleClock * 0.9) * 0.04 - this.bodyPivot.rotation.y) * damp;
      this.headGroup.rotation.y += (Math.sin(this.idleClock * 0.75) * 0.14 - this.headGroup.rotation.y) * damp;
      this.headGroup.rotation.x += (Math.sin(this.idleClock * 1.4) * 0.04 + doorEnv * 0.08 - this.headGroup.rotation.x) * damp;
      this.animateAccessories(dt, 0.9 + doorEnv * 1.8, doorEnv > 0.2);
    }
  }

  private animateAccessories(dt: number, rateMult: number, excited: boolean, sitBlend = 0) {
    for (const p of this.spinYParts) {
      p.rotation.y += dt * 1.9 * rateMult;
    }
    for (const p of this.spinZParts) {
      p.rotation.z -= dt * 1.5 * rateMult;
    }
    if (this.orbitOrbs.length === 2) {
      const orbBaseY = 1.46 - sitBlend * 0.18;
      this.orbitOrbs[0].position.y = orbBaseY + Math.sin(this.idleClock * 3.1 * rateMult) * 0.09;
      this.orbitOrbs[1].position.y = orbBaseY + Math.cos(this.idleClock * 3.1 * rateMult) * 0.09;
    }
    for (let i = 0; i < this.tailSegments.length; i++) {
      const seg = this.tailSegments[i];
      // Curl tail neatly aside when seated so it stays visible beside the chair
      const seatedCurl = sitBlend * (i === 0 ? 0.48 : 0.24);
      seg.rotation.y = seatedCurl + Math.sin(this.idleClock * (excited ? 6.2 : 3.2) - i * 0.65) * 0.24 * (1 - sitBlend * 0.45);
      seg.rotation.x = 0.08 + sitBlend * 0.12 + Math.cos(this.idleClock * 2.8 - i * 0.5) * 0.07;
    }
    for (let i = 0; i < this.earPivots.length; i++) {
      const ear = this.earPivots[i];
      const baseZ = i === 0 ? 0.28 : -0.28;
      const twitch = Math.sin(this.idleClock * 4.5 + i * 2.1) > 0.92 ? 0.14 : 0;
      ear.rotation.z = baseZ + (i === 0 ? twitch : -twitch);
    }
  }

  public setTargetYaw(yaw: number) {
    this.targetYaw = yaw;
  }

  public dispose() {
    this.badgeTexture?.dispose();
    this.badgeMaterial?.dispose();
    this.clearBody();
    for (const d of this.baseDisposables) d.dispose();
  }
}
