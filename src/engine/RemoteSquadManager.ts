import * as THREE from 'three';
import { normalizeArchetype, type CharacterArchetype, type SquadPlayerState } from '@/multiplayer/types';
import { ExplorerCharacter } from './ExplorerCharacter';
import { createPlayerBadgeTexture } from './ProceduralMaterials';

interface RemoteEntry {
  character: ExplorerCharacter;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  sprint: boolean;
  seated: boolean;
  name: string;
  color: string;
  archetype: CharacterArchetype;
}

interface ActiveBeacon {
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  beamMesh: THREE.Mesh;
  badgeTex: THREE.CanvasTexture;
  badgeMat: THREE.SpriteMaterial;
  matRing: THREE.MeshBasicMaterial;
  matBeam: THREE.MeshBasicMaterial;
  geoRing: THREE.RingGeometry;
  geoBeam: THREE.CylinderGeometry;
  life: number;
}

/**
 * Renders smooth-interpolated 3D avatars for remote Co-Op squad members
 * plus glowing 3D Tactical Ping floor beacons.
 */
export class RemoteSquadManager {
  public readonly root = new THREE.Group();
  private entries = new Map<string, RemoteEntry>();
  private beacon: ActiveBeacon | null = null;

  public syncPlayers(players: SquadPlayerState[]) {
    const incomingIds = new Set(players.map((p) => p.id));

    for (const [id, entry] of this.entries) {
      if (!incomingIds.has(id)) {
        this.root.remove(entry.character.group);
        entry.character.dispose();
        this.entries.delete(id);
      }
    }

    for (const p of players) {
      // Players browsing 2D mode stay visible in the roster without crowding 3D floor center
      const arch = normalizeArchetype(p.archetype);
      const existing = this.entries.get(p.id);
      if (existing) {
        existing.targetX = p.x;
        existing.targetY = p.y;
        existing.targetZ = p.z;
        existing.targetYaw = p.yaw;
        existing.sprint = p.sprint;
        existing.seated = p.seated;
        existing.character.group.visible = p.viewMode === '3d' && !p.activeDefi;
        if (existing.archetype !== arch) {
          existing.archetype = arch;
          existing.character.setArchetype(arch);
        }
        if (existing.color !== p.color) {
          existing.color = p.color;
          existing.character.setSuitColor(p.color);
          existing.character.setCallsign(p.name, p.color);
        } else if (existing.name !== p.name) {
          existing.name = p.name;
          existing.character.setCallsign(p.name, p.color);
        }
      } else {
        const char = new ExplorerCharacter({ suitColor: p.color, archetype: arch, callsign: p.name });
        char.group.position.set(p.x, 0, p.z);
        char.setYawInstant(p.yaw);
        char.group.visible = p.viewMode === '3d' && !p.activeDefi;
        this.root.add(char.group);
        this.entries.set(p.id, {
          character: char,
          targetX: p.x,
          targetY: p.y,
          targetZ: p.z,
          targetYaw: p.yaw,
          sprint: p.sprint,
          seated: p.seated,
          name: p.name,
          color: p.color,
          archetype: arch,
        });
      }
    }
  }

  public triggerRemoteEmote(playerId: string, emote = 'wave') {
    const entry = this.entries.get(playerId);
    if (entry) {
      if (emote === 'door') entry.character.triggerDoorOpenAnim();
      else entry.character.triggerJumpWave();
    }
  }

  public spawnTacticalBeacon(x: number, z: number, label: string, colorHex: string) {
    this.clearBeacon();

    const grp = new THREE.Group();
    grp.position.set(x, 0, z);

    const geoRing = new THREE.RingGeometry(0.55, 0.72, 32);
    geoRing.rotateX(-Math.PI / 2);
    const matRing = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(geoRing, matRing);
    ringMesh.position.y = 0.028;

    const geoBeam = new THREE.CylinderGeometry(0.08, 0.36, 4.4, 16, 1, true);
    const matBeam = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beamMesh = new THREE.Mesh(geoBeam, matBeam);
    beamMesh.position.y = 2.2;

    const badgeTex = createPlayerBadgeTexture(label, colorHex);
    const badgeMat = new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthTest: false });
    const badge = new THREE.Sprite(badgeMat);
    badge.scale.set(2.2, 0.55, 1); // Strict 4:1 ratio
    badge.position.set(0, 2.75, 0);
    badge.renderOrder = 11;

    grp.add(ringMesh, beamMesh, badge);
    this.root.add(grp);

    this.beacon = {
      group: grp,
      ringMesh,
      beamMesh,
      badgeTex,
      badgeMat,
      matRing,
      matBeam,
      geoRing,
      geoBeam,
      life: 9.0,
    };
  }

  private clearBeacon() {
    if (!this.beacon) return;
    this.root.remove(this.beacon.group);
    this.beacon.geoRing.dispose();
    this.beacon.geoBeam.dispose();
    this.beacon.matRing.dispose();
    this.beacon.matBeam.dispose();
    this.beacon.badgeTex.dispose();
    this.beacon.badgeMat.dispose();
    this.beacon = null;
  }

  public update(dt: number, motionPaused: boolean, localX = 0, localZ = 5.2) {
    const posLerp = Math.min(1, dt * 10);
    for (const [id, entry] of this.entries.entries()) {
      if (!entry.character.group.visible) continue;
      const cur = entry.character.group.position;

      // Personal-space visual separation so two teammates at identical coordinates stand side-by-side cleanly
      let desiredX = entry.targetX;
      let desiredZ = entry.targetZ;
      const dLocal = Math.hypot(desiredX - localX, desiredZ - localZ);
      if (!entry.seated && dLocal < 0.9) {
        const angle = ((id.charCodeAt(0) * 1.7 + id.charCodeAt(1) * 0.9) % (Math.PI * 2));
        desiredX += Math.cos(angle) * 1.05;
        desiredZ += Math.sin(angle) * 1.05;
      }

      const dx = desiredX - cur.x;
      const dz = desiredZ - cur.z;
      const dist = Math.hypot(dx, dz);

      cur.x += dx * posLerp;
      cur.z += dz * posLerp;

      entry.character.setSeated(entry.seated);
      entry.character.setTargetYaw(entry.targetYaw);

      const estSpeedRatio = dist > 0.04 ? Math.min(1.4, dist * 2.5) : 0;
      entry.character.update(
        dt,
        estSpeedRatio,
        false,
        motionPaused,
        entry.targetY,
        entry.sprint,
      );
    }

    if (this.beacon) {
      this.beacon.life = Math.max(0, this.beacon.life - dt);
      if (this.beacon.life <= 0) {
        this.clearBeacon();
      } else {
        const pulse = 1 + Math.sin(this.beacon.life * 6) * 0.14;
        this.beacon.ringMesh.scale.setScalar(pulse);
        const fade = Math.min(1, this.beacon.life / 1.5);
        this.beacon.matRing.opacity = 0.85 * fade;
        this.beacon.matBeam.opacity = 0.25 * fade;
      }
    }
  }

  public dispose() {
    this.clearBeacon();
    for (const entry of this.entries.values()) {
      entry.character.dispose();
    }
    this.entries.clear();
  }
}
