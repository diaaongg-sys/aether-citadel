import * as THREE from 'three';
import { HALF_BOARD } from '../core/constants';
import { createOutlinedMesh, createToonMaterial } from './toonMaterial';

export interface DecorationSystem {
  group: THREE.Group;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

interface PetalParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotSpeed: THREE.Vector3;
  phase: number;
}

export function createDecorations(): DecorationSystem {
  const group = new THREE.Group();
  group.name = 'AnimeVillageDecorations';

  const trunkMat = createToonMaterial({ color: '#7a4d32' });
  const sakuraMatA = createToonMaterial({ color: '#ffa6c9', emissive: '#ff6ba6', emissiveIntensity: 0.08 });
  const sakuraMatB = createToonMaterial({ color: '#ffc2dc', emissive: '#ff85b5', emissiveIntensity: 0.06 });
  const emeraldMatA = createToonMaterial({ color: '#3eb85b' });
  const emeraldMatB = createToonMaterial({ color: '#61d46e' });
  const rockMat = createToonMaterial({ color: '#8f9fb5' });
  const crystalMat = createToonMaterial({
    color: '#5ce6ff',
    emissive: '#14b4e8',
    emissiveIntensity: 0.55,
  });
  const lanternPostMat = createToonMaterial({ color: '#3d4c63' });
  const lanternGlowMat = createToonMaterial({
    color: '#fff1a8',
    emissive: '#ffbf3b',
    emissiveIntensity: 0.9,
  });
  const flowerYellowMat = createToonMaterial({ color: '#ffd94a' });
  const flowerWhiteMat = createToonMaterial({ color: '#fff8f2' });

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.30, 1.45, 7);
  const puffGeo = new THREE.DodecahedronGeometry(0.95, 1);
  const pineGeo = new THREE.ConeGeometry(1.15, 2.05, 7);
  const rockGeo = new THREE.DodecahedronGeometry(0.65, 0);
  const crystalGeo = new THREE.OctahedronGeometry(0.45, 0);
  const postGeo = new THREE.CylinderGeometry(0.08, 0.11, 1.3, 6);
  const lampGeo = new THREE.BoxGeometry(0.32, 0.38, 0.32);
  const flowerGeo = new THREE.CircleGeometry(0.17, 6);
  flowerGeo.rotateX(-Math.PI / 2);

  function addSakuraTree(x: number, z: number, scale = 1, rotY = 0) {
    const t = new THREE.Group();
    const trunk = createOutlinedMesh(trunkGeo, trunkMat, 1.05, '#2b2024');
    trunk.position.y = 0.72;
    t.add(trunk);

    const p1 = createOutlinedMesh(puffGeo, sakuraMatA, 1.04, '#592c43');
    p1.position.set(0, 1.85, 0);
    p1.scale.set(1.18, 0.85, 1.15);
    const p2 = createOutlinedMesh(puffGeo, sakuraMatB, 1.04, '#592c43');
    p2.position.set(0.68, 1.62, 0.25);
    p2.scale.set(0.82, 0.68, 0.8);
    const p3 = createOutlinedMesh(puffGeo, sakuraMatA, 1.04, '#592c43');
    p3.position.set(-0.62, 1.66, -0.25);
    p3.scale.set(0.78, 0.66, 0.78);
    const p4 = createOutlinedMesh(puffGeo, sakuraMatB, 1.04, '#592c43');
    p4.position.set(-0.1, 2.38, 0.12);
    p4.scale.set(0.72, 0.62, 0.7);
    t.add(p1, p2, p3, p4);

    t.position.set(x, 0, z);
    t.rotation.y = rotY;
    t.scale.setScalar(scale);
    group.add(t);
  }

  function addPineTree(x: number, z: number, scale = 1) {
    const t = new THREE.Group();
    const trunk = createOutlinedMesh(trunkGeo, trunkMat, 1.05, '#262121');
    trunk.position.y = 0.65;
    trunk.scale.set(0.85, 0.9, 0.85);
    t.add(trunk);

    const c1 = createOutlinedMesh(pineGeo, emeraldMatA, 1.04, '#1e3c29');
    c1.position.y = 1.65;
    const c2 = createOutlinedMesh(pineGeo, emeraldMatB, 1.04, '#1e3c29');
    c2.position.y = 2.65;
    c2.scale.setScalar(0.74);
    t.add(c1, c2);

    t.position.set(x, 0, z);
    t.scale.setScalar(scale);
    group.add(t);
  }

  function addRockCluster(x: number, z: number, scale = 1) {
    const g = new THREE.Group();
    const r1 = createOutlinedMesh(rockGeo, rockMat, 1.05, '#2a3548');
    r1.position.set(0, 0.35, 0);
    r1.scale.set(1.2, 0.8, 1.0);
    const r2 = createOutlinedMesh(rockGeo, rockMat, 1.05, '#2a3548');
    r2.position.set(0.55, 0.22, 0.32);
    r2.scale.set(0.65, 0.55, 0.65);
    g.add(r1, r2);
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    group.add(g);
  }

  const crystals: THREE.Mesh[] = [];
  function addManaCrystal(x: number, z: number, scale = 1) {
    const c = createOutlinedMesh(crystalGeo, crystalMat, 1.07, '#164561');
    c.position.set(x, 0.68 * scale, z);
    c.scale.set(0.68 * scale, 1.55 * scale, 0.68 * scale);
    c.rotation.z = 0.14;
    group.add(c);
    crystals.push(c);
  }

  function addLantern(x: number, z: number) {
    const g = new THREE.Group();
    const post = createOutlinedMesh(postGeo, lanternPostMat, 1.06, '#1a2333');
    post.position.y = 0.65;
    const lamp = createOutlinedMesh(lampGeo, lanternGlowMat, 1.06, '#382a1e');
    lamp.position.y = 1.42;
    const cap = createOutlinedMesh(
      new THREE.ConeGeometry(0.32, 0.26, 4),
      lanternPostMat,
      1.06,
      '#1a2333',
    );
    cap.position.y = 1.72;
    cap.rotation.y = Math.PI / 4;
    g.add(post, lamp, cap);
    g.position.set(x, 0, z);
    group.add(g);
  }

  const ring = HALF_BOARD + 2.15;
  // Sakura & emerald pines framed around the outer meadow rim (keeping grid clear for Phase 2!)
  addSakuraTree(-ring, -ring + 1.2, 1.18, 0.4);
  addSakuraTree(-ring + 3.2, -ring - 0.3, 0.92, 1.6);
  addSakuraTree(ring - 1.2, -ring, 1.22, 2.2);
  addSakuraTree(ring + 0.3, -ring + 3.8, 0.95, 0.9);
  addSakuraTree(-ring + 0.4, ring - 1.8, 1.15, 2.8);
  addSakuraTree(ring - 2.2, ring + 0.4, 1.10, 1.1);
  addSakuraTree(3.2, -ring - 0.5, 1.05, 0.2);
  addSakuraTree(-4.8, ring + 0.5, 1.02, 2.1);

  addPineTree(-ring - 0.2, -4.5, 1.1);
  addPineTree(-ring + 0.2, -1.2, 0.92);
  addPineTree(-ring, 5.2, 1.15);
  addPineTree(ring, -2.5, 1.08);
  addPineTree(ring + 0.3, 0.9, 0.88);
  addPineTree(-6.5, -ring, 1.02);
  addPineTree(7.4, -ring + 0.1, 1.12);
  addPineTree(5.2, ring + 0.1, 0.95);
  addPineTree(-9.2, ring - 0.1, 1.04);

  addRockCluster(-ring + 0.6, 2.2, 1.1);
  addRockCluster(ring - 0.4, 8.3, 0.95);
  addRockCluster(-2.2, -ring + 0.3, 0.9);
  addRockCluster(9.8, -ring + 0.2, 1.05);

  // Subtle glowing Aether crystals bordering the corners
  addManaCrystal(-ring + 0.9, -ring + 4.4, 1.1);
  addManaCrystal(ring - 0.9, -ring + 6.4, 0.95);
  addManaCrystal(-ring + 3.8, ring - 0.4, 1.0);
  addManaCrystal(ring - 0.6, 3.0, 0.92);

  // Warm shrine lanterns flanking the entrance paths outside the central courtyard
  addLantern(-3.6, 4.8);
  addLantern(3.6, 4.8);
  addLantern(-3.6, -4.8);
  addLantern(3.6, -4.8);

  // Cheerful tiny anime wildflowers around the perimeter
  const flowerSpots = [
    [-13.5, -6.2], [-13.1, -5.6], [-13.8, 3.5], [-13.2, 4.2],
    [13.4, -7.2], [13.9, -6.5], [13.5, 9.5], [13.1, 10.2],
    [-1.4, -13.4], [-0.7, -13.9], [1.2, 13.5], [1.9, 13.2],
    [-7.8, 13.3], [-7.1, 13.8], [8.1, 13.4], [8.8, 13.1],
  ];
  flowerSpots.forEach(([fx, fz], i) => {
    const f = new THREE.Mesh(flowerGeo, i % 2 === 0 ? flowerYellowMat : flowerWhiteMat);
    f.position.set(fx, 0.035, fz);
    group.add(f);
  });

  // Gentle drifting sakura petals across the sky island
  const petalGeo = new THREE.PlaneGeometry(0.24, 0.14);
  const petalMat = new THREE.MeshBasicMaterial({
    color: '#ffb7d5',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  const petals: PetalParticle[] = [];
  for (let i = 0; i < 36; i += 1) {
    const pm = new THREE.Mesh(petalGeo, petalMat);
    pm.position.set(
      (Math.random() - 0.5) * 32,
      1.2 + Math.random() * 8.5,
      (Math.random() - 0.5) * 32,
    );
    group.add(pm);
    petals.push({
      mesh: pm,
      vx: 0.55 + Math.random() * 0.55,
      vy: -0.35 - Math.random() * 0.35,
      vz: 0.25 + Math.random() * 0.45,
      rotSpeed: new THREE.Vector3(
        1.2 + Math.random() * 2,
        1.5 + Math.random() * 2,
        0.9 + Math.random() * 1.5,
      ),
      phase: Math.random() * Math.PI * 2,
    });
  }

  function update(elapsed: number, dt: number) {
    for (let i = 0; i < crystals.length; i += 1) {
      crystals[i].rotation.y = elapsed * 0.8 + i;
    }
    for (const p of petals) {
      p.mesh.position.x += (p.vx + Math.sin(elapsed * 1.4 + p.phase) * 0.35) * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += (p.vz + Math.cos(elapsed * 1.1 + p.phase) * 0.25) * dt;
      p.mesh.rotation.x += p.rotSpeed.x * dt;
      p.mesh.rotation.y += p.rotSpeed.y * dt;
      p.mesh.rotation.z += p.rotSpeed.z * dt;

      if (p.mesh.position.y < 0.2 || p.mesh.position.x > 18 || p.mesh.position.z > 18) {
        p.mesh.position.set(
          -16 + Math.random() * 26,
          7 + Math.random() * 4.5,
          -16 + Math.random() * 26,
        );
      }
    }
  }

  function dispose() {
    trunkGeo.dispose();
    puffGeo.dispose();
    pineGeo.dispose();
    rockGeo.dispose();
    crystalGeo.dispose();
    postGeo.dispose();
    lampGeo.dispose();
    flowerGeo.dispose();
    petalGeo.dispose();
    trunkMat.dispose();
    sakuraMatA.dispose();
    sakuraMatB.dispose();
    emeraldMatA.dispose();
    emeraldMatB.dispose();
    rockMat.dispose();
    crystalMat.dispose();
    lanternPostMat.dispose();
    lanternGlowMat.dispose();
    flowerYellowMat.dispose();
    flowerWhiteMat.dispose();
    petalMat.dispose();
  }

  return { group, update, dispose };
}
