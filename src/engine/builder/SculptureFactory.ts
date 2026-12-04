import * as THREE from 'three';
import type { SculptureType } from '@/data/types';
import type { Disposable, SculptureSpinPart } from './types';

/**
 * Generates one of 17 procedural holographic sculptures and registers all GPU resources
 * and animated sub-parts for clean disposal and frame updates.
 */
export function createExhibitSculpture(
  type: SculptureType,
  colorHex: string,
  restored: boolean,
  spinParts: SculptureSpinPart[],
  disposables: Disposable[],
): THREE.Group {
  const track = <T extends Disposable>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const g = new THREE.Group();
  const mat = track(
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: restored ? 0.68 : 0.22,
      roughness: 0.24,
      metalness: 0.58,
      transparent: !restored,
      opacity: restored ? 1 : 0.48,
      wireframe: !restored,
    }),
  );
  const secMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: colorHex,
      emissiveIntensity: restored ? 0.38 : 0.14,
      roughness: 0.18,
      metalness: 0.72,
      transparent: !restored,
      opacity: restored ? 0.96 : 0.42,
    }),
  );

  switch (type) {
    case 'turbine': {
      const rotor = new THREE.Group();
      const hub = new THREE.Mesh(track(new THREE.SphereGeometry(0.15, 16, 16)), secMat);
      const bladeGeo = track(new THREE.BoxGeometry(0.09, 0.54, 0.035));
      for (let i = 0; i < 3; i++) {
        const b = new THREE.Mesh(bladeGeo, mat);
        const a = (i * Math.PI * 2) / 3;
        b.position.set(Math.sin(a) * 0.28, Math.cos(a) * 0.28, 0);
        b.rotation.z = -a;
        rotor.add(b);
      }
      const shroud = new THREE.Mesh(track(new THREE.TorusGeometry(0.56, 0.025, 10, 32)), secMat);
      rotor.add(hub);
      g.add(rotor, shroud);
      spinParts.push({ obj: rotor, axis: 'z', speed: 2.2 });
      break;
    }
    case 'orbital-solar': {
      const core = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.18, 1)), secMat);
      const wingGeo = track(new THREE.BoxGeometry(0.46, 0.03, 0.24));
      const wingL = new THREE.Mesh(wingGeo, mat);
      wingL.position.x = -0.44;
      const wingR = new THREE.Mesh(wingGeo, mat);
      wingR.position.x = 0.44;
      const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.48, 0.022, 8, 32)), secMat);
      ring.rotation.x = Math.PI / 2;
      const beam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.14, 0.52, 12)), secMat);
      beam.position.y = -0.34;
      g.add(core, wingL, wingR, ring, beam);
      spinParts.push({ obj: ring, axis: 'z', speed: 1.4 });
      break;
    }
    case 'dna':
    case 'mrna': {
      const sphereGeo = track(new THREE.SphereGeometry(0.075, 12, 12));
      const rungGeo = track(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 8));
      rungGeo.rotateZ(Math.PI / 2);
      for (let i = -3; i <= 3; i++) {
        const y = i * 0.125;
        const a = i * 0.72;
        const s1 = new THREE.Mesh(sphereGeo, mat);
        s1.position.set(Math.cos(a) * 0.24, y, Math.sin(a) * 0.24);
        const s2 = new THREE.Mesh(sphereGeo, secMat);
        s2.position.set(-Math.cos(a) * 0.24, y, -Math.sin(a) * 0.24);
        const rung = new THREE.Mesh(rungGeo, secMat);
        rung.position.y = y;
        rung.rotation.y = -a;
        g.add(s1, s2, rung);
      }
      break;
    }
    case 'bci':
    case 'neural': {
      const brain = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.25, 1)), mat);
      const halo1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.44, 0.032, 10, 28)), secMat);
      halo1.rotation.x = Math.PI / 2.6;
      const halo2 = new THREE.Mesh(track(new THREE.TorusGeometry(0.36, 0.02, 8, 24)), mat);
      halo2.rotation.y = Math.PI / 2.4;
      const nodeGeo = track(new THREE.SphereGeometry(0.042, 8, 8));
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        const n = new THREE.Mesh(nodeGeo, secMat);
        n.position.set(Math.cos(ang) * 0.44, 0, Math.sin(ang) * 0.44);
        halo1.add(n);
      }
      g.add(brain, halo1, halo2);
      spinParts.push({ obj: halo1, axis: 'z', speed: 1.5 });
      spinParts.push({ obj: halo2, axis: 'x', speed: -1.1 });
      break;
    }
    case 'quantum':
    case 'agentic': {
      const core = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.22, 1)), secMat);
      const ringGeo = track(new THREE.TorusGeometry(0.44, 0.028, 10, 32));
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(ringGeo, mat);
        ring.rotation.x = (i * Math.PI) / 3;
        ring.rotation.y = (i * Math.PI) / 4;
        g.add(ring);
        spinParts.push({ obj: ring, axis: i % 2 === 0 ? 'x' : 'z', speed: 0.9 + i * 0.35 });
      }
      g.add(core);
      break;
    }
    case 'humanoid': {
      const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 14, 14)), secMat);
      head.position.y = 0.36;
      const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.06, 0.08)), mat);
      visor.position.set(0, 0.37, 0.11);
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.12, 0.38, 12)), mat);
      const core = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.06, 0)), secMat);
      core.position.set(0, 0.05, 0.14);
      const armGeo = track(new THREE.BoxGeometry(0.075, 0.28, 0.075));
      const armL = new THREE.Mesh(armGeo, secMat);
      armL.position.set(-0.22, 0.02, 0);
      const armR = new THREE.Mesh(armGeo, secMat);
      armR.position.set(0.22, 0.02, 0);
      const baseRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.36, 0.02, 8, 28)), secMat);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = -0.24;
      g.add(head, visor, body, core, armL, armR, baseRing);
      spinParts.push({ obj: baseRing, axis: 'z', speed: 1.2 });
      break;
    }
    case 'vr-edu': {
      const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.22, 0.22)), mat);
      const lens = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.12, 0.05)), secMat);
      lens.position.z = 0.12;
      const orbit1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.44, 0.026, 10, 28)), secMat);
      orbit1.rotation.x = Math.PI / 2.2;
      const orbit2 = new THREE.Mesh(track(new THREE.TorusGeometry(0.36, 0.018, 8, 24)), mat);
      orbit2.rotation.y = Math.PI / 3;
      g.add(visor, lens, orbit1, orbit2);
      spinParts.push({ obj: orbit1, axis: 'z', speed: 1.3 });
      break;
    }
    case 'telescope':
    case 'lunar-base': {
      const hex = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 6)), mat);
      hex.rotation.x = Math.PI / 3;
      const dish = new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 0.36, 8)), secMat);
      dish.position.z = 0.22;
      dish.rotation.x = -Math.PI / 2;
      const halo = new THREE.Mesh(track(new THREE.TorusGeometry(0.48, 0.02, 8, 28)), secMat);
      g.add(hex, dish, halo);
      spinParts.push({ obj: halo, axis: 'x', speed: 0.9 });
      break;
    }
    case 'n2i-moon': {
      const moon = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 20, 20)), mat);
      const orbit1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.46, 0.03, 10, 32)), secMat);
      orbit1.rotation.x = Math.PI / 2.5;
      const sat = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.06, 0)), secMat);
      sat.position.set(0.46, 0, 0);
      orbit1.add(sat);
      g.add(moon, orbit1);
      spinParts.push({ obj: orbit1, axis: 'z', speed: 1.7 });
      break;
    }
    case 'bulb': {
      const glass = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 18, 18)), mat);
      glass.position.y = 0.1;
      const filament = new THREE.Mesh(track(new THREE.TorusKnotGeometry(0.1, 0.02, 32, 8)), secMat);
      filament.position.y = 0.1;
      const screw = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.12, 0.2, 12)), secMat);
      screw.position.y = -0.22;
      g.add(glass, filament, screw);
      spinParts.push({ obj: filament, axis: 'y', speed: 1.6 });
      break;
    }
    default: {
      const oct = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.32, 0)), mat);
      const halo = new THREE.Mesh(track(new THREE.TorusGeometry(0.46, 0.028, 8, 28)), secMat);
      halo.rotation.x = Math.PI / 2.2;
      g.add(oct, halo);
      spinParts.push({ obj: halo, axis: 'z', speed: 1.3 });
      break;
    }
  }

  return g;
}
