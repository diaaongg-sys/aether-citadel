import * as THREE from 'three';
import { createOutlinedMesh, createToonMaterial } from './toonMaterial';

export interface EnemyEntity {
  id: number;
  kind: 'slime' | 'raider';
  mesh: THREE.Group;
  hpFill: THREE.Mesh;
  hpGroup: THREE.Group;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackCooldown: number;
  hopPhase: number;
}

export interface ProjectileEntity {
  kind: 'arrow' | 'cannon' | 'magic';
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  pos: THREE.Vector3;
  targetPos: THREE.Vector3;
  targetEnemyId: number;
  progress: number;
  duration: number;
  arcHeight: number;
  damage: number;
  splashRadius: number;
}

export interface ExplosionParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export function createEnemyMesh(kind: 'slime' | 'raider'): {
  mesh: THREE.Group;
  hpGroup: THREE.Group;
  hpFill: THREE.Mesh;
} {
  const mesh = new THREE.Group();

  if (kind === 'slime') {
    const body = createOutlinedMesh(
      new THREE.SphereGeometry(0.46, 12, 10),
      createToonMaterial({ color: '#ff4d6d', emissive: '#a11638', emissiveIntensity: 0.2 }),
      1.08,
      '#2e1420',
    );
    body.scale.set(1.15, 0.85, 1.08);
    body.position.y = 0.36;
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#fff8c4' });
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
    eL.position.set(-0.16, 0.42, 0.4);
    const eR = eL.clone();
    eR.position.x = 0.16;
    mesh.add(body, eL, eR);
  } else {
    // Stylized dark-armored anime raider knight
    const armorMat = createToonMaterial({ color: '#3b3355' });
    const capeMat = createToonMaterial({ color: '#e63946' });
    const helmMat = createToonMaterial({ color: '#6b7280' });
    const visorMat = new THREE.MeshBasicMaterial({ color: '#ffbe0b' });

    const body = createOutlinedMesh(new THREE.BoxGeometry(0.56, 0.72, 0.42), armorMat, 1.07);
    body.position.y = 0.48;
    const cape = createOutlinedMesh(new THREE.BoxGeometry(0.52, 0.56, 0.1), capeMat, 1.06);
    cape.position.set(0, 0.46, -0.25);
    const head = createOutlinedMesh(new THREE.SphereGeometry(0.28, 10, 10), helmMat, 1.07);
    head.position.y = 1.04;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.12), visorMat);
    visor.position.set(0, 1.04, 0.22);
    const hornGeo = new THREE.ConeGeometry(0.08, 0.26, 6);
    const hL = createOutlinedMesh(hornGeo, visorMat, 1.06);
    hL.position.set(-0.22, 1.28, 0);
    hL.rotation.z = 0.35;
    const hR = hL.clone();
    hR.position.x = 0.22;
    hR.rotation.z = -0.35;
    mesh.add(body, cape, head, visor, hL, hR);
  }

  const hpGroup = new THREE.Group();
  hpGroup.position.y = kind === 'slime' ? 1.15 : 1.72;
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.14),
    new THREE.MeshBasicMaterial({ color: '#1b2636', side: THREE.DoubleSide }),
  );
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.08),
    new THREE.MeshBasicMaterial({ color: '#ff5252', side: THREE.DoubleSide }),
  );
  hpFill.position.z = 0.01;
  hpGroup.add(bg, hpFill);
  mesh.add(hpGroup);

  return { mesh, hpGroup, hpFill };
}

export function createProjectileMesh(kind: 'arrow' | 'cannon' | 'magic'): THREE.Mesh {
  if (kind === 'arrow') {
    const geo = new THREE.ConeGeometry(0.11, 0.65, 6);
    geo.rotateX(Math.PI / 2);
    return new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: '#ffe96b' }),
    );
  }
  if (kind === 'cannon') {
    return new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshToonMaterial({ color: '#273244' }),
    );
  }
  return new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: '#c084fc' }),
  );
}
