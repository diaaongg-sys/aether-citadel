import * as THREE from 'three';
import { BUILDING_DEFS } from '../../core/buildings';
import type { BuildingType } from '../../core/types';
import { createOutlinedMesh, createToonMaterial } from '../toonMaterial';
import { createDawnKeep } from './townHall';

export interface WallNeighbors {
  north: boolean;
  south: boolean;
  east: boolean;
  west: boolean;
}

export interface BuildingView {
  id: string;
  type: BuildingType;
  group: THREE.Group;
  turretHead?: THREE.Object3D;
  barrelMesh?: THREE.Object3D;
  crystalMesh?: THREE.Object3D;
  collectBubble?: THREE.Sprite;
  fillMesh?: THREE.Mesh;
  wallArms?: {
    north: THREE.Object3D;
    south: THREE.Object3D;
    east: THREE.Object3D;
    west: THREE.Object3D;
  };
  upgradeBeacon: THREE.Group;
  selectionRing: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpFillMesh: THREE.Mesh;
  rangeRing?: THREE.Mesh;
  recoil: number;
  level: number;
  setSelected: (selected: boolean) => void;
  setUpgrading: (upgrading: boolean) => void;
  setCollectReady: (ready: boolean) => void;
  setFillRatio: (ratio: number) => void;
  setHpRatio: (ratio: number, visible: boolean) => void;
  setWallNeighbors: (neighbors: WallNeighbors) => void;
  setLevel: (level: number) => void;
  triggerFireAnim: () => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

let cachedGoldBubbleTex: THREE.CanvasTexture | null = null;
let cachedElixirBubbleTex: THREE.CanvasTexture | null = null;

function makeBubbleTexture(kind: 'gold' | 'elixir'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Speech bubble background
  ctx.fillStyle = '#fffdf5';
  ctx.strokeStyle = '#1f3046';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 56, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pointer triangle
  ctx.beginPath();
  ctx.moveTo(50, 92);
  ctx.lineTo(64, 118);
  ctx.lineTo(78, 92);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (kind === 'gold') {
    // Shiny anime gold coin
    ctx.fillStyle = '#ffcb38';
    ctx.strokeStyle = '#996000';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(64, 56, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5b0';
    ctx.beginPath();
    ctx.arc(57, 49, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Glowing anime elixir drop
    ctx.fillStyle = '#d14df2';
    ctx.strokeStyle = '#6f168a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 29);
    ctx.quadraticCurveTo(88, 56, 84, 70);
    ctx.arc(64, 65, 20, 0.25, Math.PI - 0.25);
    ctx.quadraticCurveTo(40, 56, 64, 29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd1ff';
    ctx.beginPath();
    ctx.arc(56, 58, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getBubbleTexture(kind: 'gold' | 'elixir'): THREE.CanvasTexture {
  if (kind === 'gold') {
    if (!cachedGoldBubbleTex) cachedGoldBubbleTex = makeBubbleTexture('gold');
    return cachedGoldBubbleTex;
  }
  if (!cachedElixirBubbleTex) cachedElixirBubbleTex = makeBubbleTexture('elixir');
  return cachedElixirBubbleTex;
}

function createSelectionRing(radius: number): THREE.Mesh {
  const geo = new THREE.RingGeometry(radius, radius + 0.28, 40);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: '#ffe45e',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.06;
  mesh.visible = false;
  return mesh;
}

function createRangeRing(radius: number, color: string): THREE.Mesh {
  const geo = new THREE.RingGeometry(radius - 0.14, radius, 56);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.055;
  mesh.visible = false;
  return mesh;
}

function createHpBar(width: number, y: number): { group: THREE.Group; fill: THREE.Mesh } {
  const group = new THREE.Group();
  group.position.y = y;
  group.visible = false;

  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.08, 0.2),
    new THREE.MeshBasicMaterial({ color: '#1b2636', side: THREE.DoubleSide }),
  );
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.12),
    new THREE.MeshBasicMaterial({ color: '#47e36f', side: THREE.DoubleSide }),
  );
  fill.position.z = 0.01;
  group.add(bg, fill);
  return { group, fill };
}

function createUpgradeBeacon(footprint: number): THREE.Group {
  const g = new THREE.Group();
  g.visible = false;

  const mat = createToonMaterial({
    color: '#ffd24d',
    emissive: '#f59e0b',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.85,
  });

  // Subtle corner scaffolding posts
  const postGeo = new THREE.BoxGeometry(0.14, 1.5, 0.14);
  const half = footprint * 0.44;
  [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ].forEach(([px, pz]) => {
    const p = createOutlinedMesh(postGeo, mat, 1.05, '#3b2b14');
    p.position.set(px, 0.75, pz);
    g.add(p);
  });

  // Floating spinning hammer diamond above
  const gem = createOutlinedMesh(
    new THREE.OctahedronGeometry(0.32, 0),
    createToonMaterial({ color: '#ffe066', emissive: '#f5b324', emissiveIntensity: 0.7 }),
    1.08,
    '#3b2b14',
  );
  gem.position.y = 2.8;
  gem.name = 'UpgradeSpinGem';
  g.add(gem);
  return g;
}

function buildGoldMine(group: THREE.Group): { bubble: THREE.Sprite; fillMesh: THREE.Mesh } {
  const woodMat = createToonMaterial({ color: '#8f5a33' });
  const darkWoodMat = createToonMaterial({ color: '#5c3720' });
  const rockMat = createToonMaterial({ color: '#8f9bb0' });
  const goldMat = createToonMaterial({ color: '#ffd13b', emissive: '#b57b00', emissiveIntensity: 0.25 });
  const railMat = createToonMaterial({ color: '#475569' });

  // Stone base pad
  const base = createOutlinedMesh(new THREE.BoxGeometry(1.9, 0.2, 1.9), rockMat, 1.03);
  base.position.y = 0.1;
  group.add(base);

  // Rocky ore mound
  const mound = createOutlinedMesh(new THREE.DodecahedronGeometry(0.75, 0), rockMat, 1.04);
  mound.position.set(0, 0.65, -0.2);
  mound.scale.set(1.15, 0.9, 0.95);
  group.add(mound);

  // Wooden mine entrance arch
  const postGeo = new THREE.BoxGeometry(0.18, 1.05, 0.18);
  const pL = createOutlinedMesh(postGeo, woodMat, 1.05);
  pL.position.set(-0.46, 0.65, 0.35);
  const pR = createOutlinedMesh(postGeo, woodMat, 1.05);
  pR.position.set(0.46, 0.65, 0.35);
  const beam = createOutlinedMesh(new THREE.BoxGeometry(1.22, 0.22, 0.26), darkWoodMat, 1.05);
  beam.position.set(0, 1.2, 0.35);
  group.add(pL, pR, beam);

  // Dark shaft opening
  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.85, 0.12),
    new THREE.MeshBasicMaterial({ color: '#1b1d2b' }),
  );
  shaft.position.set(0, 0.62, 0.31);
  group.add(shaft);

  // Rail tracks
  const rGeo = new THREE.BoxGeometry(0.08, 0.06, 0.9);
  const rL = new THREE.Mesh(rGeo, railMat);
  rL.position.set(-0.22, 0.22, 0.62);
  const rR = rL.clone();
  rR.position.x = 0.22;
  group.add(rL, rR);

  // Ore cart brimming with gold
  const cart = createOutlinedMesh(new THREE.BoxGeometry(0.68, 0.38, 0.56), darkWoodMat, 1.05);
  cart.position.set(0, 0.44, 0.62);
  group.add(cart);

  const goldPile = createOutlinedMesh(new THREE.DodecahedronGeometry(0.32, 0), goldMat, 1.06, '#5c3a00');
  goldPile.position.set(0, 0.66, 0.62);
  goldPile.scale.set(1.05, 0.72, 0.9);
  group.add(goldPile);

  // Side gold crystal nuggets
  const nugGeo = new THREE.OctahedronGeometry(0.24, 0);
  const n1 = createOutlinedMesh(nugGeo, goldMat, 1.06, '#5c3a00');
  n1.position.set(-0.62, 0.42, -0.35);
  const n2 = createOutlinedMesh(nugGeo, goldMat, 1.06, '#5c3a00');
  n2.position.set(0.64, 0.52, -0.2);
  group.add(n1, n2);

  // Floating collect bubble
  const bubbleMat = new THREE.SpriteMaterial({
    map: getBubbleTexture('gold'),
    transparent: true,
    depthTest: false,
  });
  const bubble = new THREE.Sprite(bubbleMat);
  bubble.position.set(0, 2.35, 0);
  bubble.scale.set(1.05, 1.05, 1);
  bubble.visible = false;
  group.add(bubble);

  return { bubble, fillMesh: goldPile };
}

function buildElixirCollector(group: THREE.Group): { bubble: THREE.Sprite; fillMesh: THREE.Mesh } {
  const stoneMat = createToonMaterial({ color: '#d8d4e6' });
  const brassMat = createToonMaterial({ color: '#f2b84b' });
  const elixirMat = createToonMaterial({
    color: '#de5eff',
    emissive: '#b524db',
    emissiveIntensity: 0.6,
  });
  const glassMat = new THREE.MeshToonMaterial({
    color: '#f5d9ff',
    transparent: true,
    opacity: 0.35,
  });

  const base = createOutlinedMesh(new THREE.CylinderGeometry(0.86, 0.98, 0.3, 8), stoneMat, 1.03);
  base.position.y = 0.15;
  group.add(base);

  const ringBot = createOutlinedMesh(new THREE.CylinderGeometry(0.66, 0.66, 0.16, 10), brassMat, 1.04);
  ringBot.position.y = 0.36;
  const ringTop = createOutlinedMesh(new THREE.CylinderGeometry(0.66, 0.66, 0.16, 10), brassMat, 1.04);
  ringTop.position.y = 1.62;
  group.add(ringBot, ringTop);

  // Transparent glass cylinder
  const glass = createOutlinedMesh(new THREE.CylinderGeometry(0.56, 0.56, 1.18, 12), glassMat, 1.05, '#471e5c');
  glass.position.y = 0.98;
  glass.castShadow = false;
  group.add(glass);

  // Dynamic glowing elixir fluid inside
  const fluidGeo = new THREE.CylinderGeometry(0.49, 0.49, 1.05, 12);
  fluidGeo.translate(0, 0.525, 0);
  const fluid = new THREE.Mesh(fluidGeo, elixirMat);
  fluid.position.y = 0.44;
  group.add(fluid);

  // Top spire finial
  const cap = createOutlinedMesh(new THREE.ConeGeometry(0.44, 0.55, 8), brassMat, 1.05);
  cap.position.y = 1.98;
  group.add(cap);

  // Floating collect bubble
  const bubble = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getBubbleTexture('elixir'),
      transparent: true,
      depthTest: false,
    }),
  );
  bubble.position.set(0, 2.75, 0);
  bubble.scale.set(1.05, 1.05, 1);
  bubble.visible = false;
  group.add(bubble);

  return { bubble, fillMesh: fluid };
}

function buildGoldStorage(group: THREE.Group): THREE.Mesh {
  const stoneMat = createToonMaterial({ color: '#c8cfdb' });
  const woodMat = createToonMaterial({ color: '#7a4a2a' });
  const goldMat = createToonMaterial({
    color: '#ffd13b',
    emissive: '#b57b00',
    emissiveIntensity: 0.28,
  });

  const base = createOutlinedMesh(new THREE.BoxGeometry(1.9, 0.24, 1.9), stoneMat, 1.03);
  base.position.y = 0.12;
  group.add(base);

  // Low fortified vault walls
  const wLong = new THREE.BoxGeometry(1.78, 0.72, 0.22);
  const wShort = new THREE.BoxGeometry(0.22, 0.72, 1.38);
  const front = createOutlinedMesh(wLong, woodMat, 1.04);
  front.position.set(0, 0.56, 0.78);
  const back = createOutlinedMesh(wLong, woodMat, 1.04);
  back.position.set(0, 0.56, -0.78);
  const left = createOutlinedMesh(wShort, woodMat, 1.04);
  left.position.set(-0.78, 0.56, 0);
  const right = createOutlinedMesh(wShort, woodMat, 1.04);
  right.position.set(0.78, 0.56, 0);
  group.add(front, back, left, right);

  // Corner gold bands
  const postGeo = new THREE.BoxGeometry(0.3, 0.88, 0.3);
  [
    [-0.78, -0.78],
    [0.78, -0.78],
    [-0.78, 0.78],
    [0.78, 0.78],
  ].forEach(([px, pz]) => {
    const p = createOutlinedMesh(postGeo, goldMat, 1.05, '#543500');
    p.position.set(px, 0.62, pz);
    group.add(p);
  });

  // Dynamic gold heap rising inside the vault
  const heapGeo = new THREE.ConeGeometry(0.76, 1.05, 7);
  heapGeo.translate(0, 0.525, 0);
  const heap = createOutlinedMesh(heapGeo, goldMat, 1.04, '#543500');
  heap.position.y = 0.26;
  group.add(heap);

  return heap;
}

function buildElixirStorage(group: THREE.Group): THREE.Mesh {
  const stoneMat = createToonMaterial({ color: '#d0d5e8' });
  const goldMat = createToonMaterial({ color: '#f2b84b' });
  const elixirMat = createToonMaterial({
    color: '#d94ef7',
    emissive: '#a120c7',
    emissiveIntensity: 0.62,
  });
  const glassMat = new THREE.MeshToonMaterial({
    color: '#f2d4ff',
    transparent: true,
    opacity: 0.32,
  });

  const base = createOutlinedMesh(new THREE.CylinderGeometry(0.9, 1.02, 0.32, 8), stoneMat, 1.03);
  base.position.y = 0.16;
  group.add(base);

  const tank = createOutlinedMesh(new THREE.SphereGeometry(0.78, 16, 14), glassMat, 1.04, '#471e5c');
  tank.position.y = 1.05;
  tank.castShadow = false;
  group.add(tank);

  const band = createOutlinedMesh(new THREE.TorusGeometry(0.79, 0.07, 8, 24), goldMat, 1.05, '#3b2b14');
  band.position.y = 1.05;
  band.rotation.x = Math.PI / 2;
  group.add(band);

  // Dynamic scaling inner elixir orb reflecting storage fill %
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), elixirMat);
  orb.position.y = 1.05;
  group.add(orb);

  const crown = createOutlinedMesh(new THREE.CylinderGeometry(0.28, 0.42, 0.22, 8), goldMat, 1.05);
  crown.position.y = 1.88;
  group.add(crown);

  return orb;
}

function buildArcherTower(group: THREE.Group): THREE.Object3D {
  const stoneMat = createToonMaterial({ color: '#cbd3e0' });
  const woodMat = createToonMaterial({ color: '#9c633b' });
  const roofMat = createToonMaterial({ color: '#2480ad' });
  const goldMat = createToonMaterial({ color: '#f5be3e' });
  const hairMat = createToonMaterial({ color: '#ff8fab' });
  const cloakMat = createToonMaterial({ color: '#22c55e' });
  const skinMat = createToonMaterial({ color: '#ffe1c6' });

  // Stone base
  const base = createOutlinedMesh(new THREE.BoxGeometry(1.75, 0.48, 1.75), stoneMat, 1.03);
  base.position.y = 0.24;
  group.add(base);

  // Four wooden legs
  const legGeo = new THREE.BoxGeometry(0.22, 1.85, 0.22);
  [
    [-0.58, -0.58],
    [0.58, -0.58],
    [-0.58, 0.58],
    [0.58, 0.58],
  ].forEach(([lx, lz]) => {
    const leg = createOutlinedMesh(legGeo, woodMat, 1.05);
    leg.position.set(lx, 1.25, lz);
    group.add(leg);
  });

  // Lookout deck
  const deck = createOutlinedMesh(new THREE.BoxGeometry(1.62, 0.24, 1.62), woodMat, 1.03);
  deck.position.y = 2.18;
  group.add(deck);

  // Cute anime parapet walls
  const railGeo = new THREE.BoxGeometry(1.56, 0.34, 0.14);
  const r1 = createOutlinedMesh(railGeo, stoneMat, 1.04);
  r1.position.set(0, 2.45, 0.72);
  const r2 = r1.clone();
  r2.position.z = -0.72;
  const r3 = createOutlinedMesh(new THREE.BoxGeometry(0.14, 0.34, 1.32), stoneMat, 1.04);
  r3.position.set(0.72, 2.45, 0);
  const r4 = r3.clone();
  r4.position.x = -0.72;
  group.add(r1, r2, r3, r4);

  // Elevated anime canopy roof
  const roof = createOutlinedMesh(new THREE.ConeGeometry(1.38, 0.78, 4), roofMat, 1.04, '#13283d');
  roof.position.y = 3.68;
  roof.rotation.y = Math.PI / 4;
  const finial = createOutlinedMesh(new THREE.SphereGeometry(0.16, 8, 8), goldMat, 1.08);
  finial.position.y = 4.12;
  group.add(roof, finial);

  // Thin roof support posts
  const pGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.12, 6);
  [
    [-0.58, -0.58],
    [0.58, -0.58],
    [-0.58, 0.58],
    [0.58, 0.58],
  ].forEach(([px, pz]) => {
    const p = createOutlinedMesh(pGeo, woodMat, 1.05);
    p.position.set(px, 2.86, pz);
    group.add(p);
  });

  // Rotating anime archer guardian figure on deck
  const archer = new THREE.Group();
  archer.position.set(0, 2.3, 0);
  const body = createOutlinedMesh(new THREE.ConeGeometry(0.28, 0.62, 7), cloakMat, 1.06);
  body.position.y = 0.34;
  const head = createOutlinedMesh(new THREE.SphereGeometry(0.22, 10, 10), skinMat, 1.06);
  head.position.y = 0.78;
  const hair = createOutlinedMesh(new THREE.SphereGeometry(0.24, 10, 10), hairMat, 1.06);
  hair.position.set(0, 0.84, -0.05);
  hair.scale.set(1.04, 0.88, 1.02);
  // Stylized bow arc pointing +Z
  const bow = createOutlinedMesh(
    new THREE.TorusGeometry(0.28, 0.04, 6, 16, Math.PI),
    goldMat,
    1.08,
  );
  bow.position.set(0.18, 0.48, 0.28);
  bow.rotation.y = Math.PI / 2;
  archer.add(body, head, hair, bow);
  group.add(archer);

  return archer;
}

function buildCannon(group: THREE.Group): { head: THREE.Group; barrel: THREE.Object3D } {
  const stoneMat = createToonMaterial({ color: '#bfc8d6' });
  const ironMat = createToonMaterial({ color: '#39485e' });
  const goldMat = createToonMaterial({ color: '#f5be3e' });
  const woodMat = createToonMaterial({ color: '#8f5a33' });

  // Octagonal turret pedestal
  const pad = createOutlinedMesh(new THREE.CylinderGeometry(0.88, 1.02, 0.44, 8), stoneMat, 1.03);
  pad.position.y = 0.22;
  const ring = createOutlinedMesh(new THREE.CylinderGeometry(0.76, 0.82, 0.14, 12), goldMat, 1.04);
  ring.position.y = 0.48;
  group.add(pad, ring);

  // Rotating turret carriage + barrel
  const head = new THREE.Group();
  head.position.y = 0.65;

  const mount = createOutlinedMesh(new THREE.BoxGeometry(0.95, 0.46, 0.82), woodMat, 1.04);
  mount.position.y = 0.18;
  head.add(mount);

  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const wL = createOutlinedMesh(wheelGeo, ironMat, 1.06);
  wL.position.set(-0.52, 0.08, 0.08);
  const wR = wL.clone();
  wR.position.x = 0.52;
  head.add(wL, wR);

  // Cannon barrel pointing +Z
  const barrelGroup = new THREE.Group();
  barrelGroup.position.set(0, 0.46, 0.05);
  const tubeGeo = new THREE.CylinderGeometry(0.26, 0.34, 1.35, 12);
  tubeGeo.rotateX(Math.PI / 2);
  const tube = createOutlinedMesh(tubeGeo, ironMat, 1.05, '#182130');
  tube.position.z = 0.38;
  const muzzle = createOutlinedMesh(
    new THREE.TorusGeometry(0.26, 0.06, 8, 16),
    goldMat,
    1.08,
    '#3b2b14',
  );
  muzzle.position.z = 1.02;
  barrelGroup.add(tube, muzzle);
  head.add(barrelGroup);

  group.add(head);
  return { head, barrel: barrelGroup };
}

function buildMageTower(group: THREE.Group): THREE.Object3D {
  const stoneMat = createToonMaterial({ color: '#e6e8f5' });
  const indigoMat = createToonMaterial({ color: '#4c3e99' });
  const goldMat = createToonMaterial({ color: '#f5be3e' });
  const crystalMat = createToonMaterial({
    color: '#63e8ff',
    emissive: '#3b82f6',
    emissiveIntensity: 0.9,
  });

  const base = createOutlinedMesh(new THREE.CylinderGeometry(0.84, 0.98, 0.52, 8), stoneMat, 1.03);
  base.position.y = 0.26;
  const body = createOutlinedMesh(new THREE.CylinderGeometry(0.56, 0.78, 1.95, 8), stoneMat, 1.03);
  body.position.y = 1.48;
  const collar = createOutlinedMesh(new THREE.CylinderGeometry(0.82, 0.62, 0.34, 8), indigoMat, 1.04);
  collar.position.y = 2.48;
  const goldBand = createOutlinedMesh(new THREE.TorusGeometry(0.68, 0.06, 8, 20), goldMat, 1.05);
  goldBand.position.y = 2.66;
  goldBand.rotation.x = Math.PI / 2;
  group.add(base, body, collar, goldBand);

  // Floating arcane crystal crown
  const crystalGroup = new THREE.Group();
  crystalGroup.position.y = 3.35;
  const crystal = createOutlinedMesh(new THREE.OctahedronGeometry(0.42, 0), crystalMat, 1.08, '#1b3a6e');
  crystal.scale.set(0.8, 1.35, 0.8);
  const halo = createOutlinedMesh(new THREE.TorusGeometry(0.64, 0.045, 8, 24), goldMat, 1.06);
  halo.rotation.x = Math.PI / 2.2;
  crystalGroup.add(crystal, halo);
  group.add(crystalGroup);

  return crystalGroup;
}

function buildWall(group: THREE.Group): {
  north: THREE.Object3D;
  south: THREE.Object3D;
  east: THREE.Object3D;
  west: THREE.Object3D;
} {
  const stoneMat = createToonMaterial({ color: '#d8dbe5' });
  const trimMat = createToonMaterial({ color: '#f2bd3f' });
  const sideMat = createToonMaterial({ color: '#b6bdd0' });

  const pillar = createOutlinedMesh(new THREE.BoxGeometry(0.56, 1.12, 0.56), stoneMat, 1.05, '#2b3547');
  pillar.position.y = 0.56;
  const cap = createOutlinedMesh(new THREE.BoxGeometry(0.66, 0.16, 0.66), trimMat, 1.05, '#3b2b14');
  cap.position.y = 1.15;
  group.add(pillar, cap);

  const armNSGeo = new THREE.BoxGeometry(0.36, 0.92, 0.52);
  const armEWGeo = new THREE.BoxGeometry(0.52, 0.92, 0.36);

  const north = createOutlinedMesh(armNSGeo, sideMat, 1.04, '#2b3547');
  north.position.set(0, 0.46, -0.26);
  north.visible = false;

  const south = createOutlinedMesh(armNSGeo, sideMat, 1.04, '#2b3547');
  south.position.set(0, 0.46, 0.26);
  south.visible = false;

  const east = createOutlinedMesh(armEWGeo, sideMat, 1.04, '#2b3547');
  east.position.set(0.26, 0.46, 0);
  east.visible = false;

  const west = createOutlinedMesh(armEWGeo, sideMat, 1.04, '#2b3547');
  west.position.set(-0.26, 0.46, 0);
  west.visible = false;

  group.add(north, south, east, west);
  return { north, south, east, west };
}

export function createBuildingView(id: string, type: BuildingType, initialLevel = 1): BuildingView {
  const def = BUILDING_DEFS[type];
  const footprint = Math.max(def.footprint.w, def.footprint.d);

  // Reuse existing Dawn Keep model cleanly for Town Hall!
  let group: THREE.Group;
  let townHallDispose: (() => void) | null = null;
  let townHallUpdate: ((elapsed: number) => void) | null = null;
  let townHallSelect: ((selected: boolean) => void) | null = null;

  let turretHead: THREE.Object3D | undefined;
  let barrelMesh: THREE.Object3D | undefined;
  let crystalMesh: THREE.Object3D | undefined;
  let collectBubble: THREE.Sprite | undefined;
  let fillMesh: THREE.Mesh | undefined;
  let wallArms: BuildingView['wallArms'];
  let rangeRing: THREE.Mesh | undefined;

  if (type === 'town_hall') {
    const th = createDawnKeep();
    group = th.group;
    townHallDispose = th.dispose;
    townHallUpdate = th.update;
    townHallSelect = th.setSelected;
  } else {
    group = new THREE.Group();
    group.name = `Building_${type}_${id}`;
    if (type === 'gold_mine') {
      const m = buildGoldMine(group);
      collectBubble = m.bubble;
      fillMesh = m.fillMesh;
    } else if (type === 'elixir_collector') {
      const e = buildElixirCollector(group);
      collectBubble = e.bubble;
      fillMesh = e.fillMesh;
    } else if (type === 'gold_storage') {
      fillMesh = buildGoldStorage(group);
    } else if (type === 'elixir_storage') {
      fillMesh = buildElixirStorage(group);
    } else if (type === 'archer_tower') {
      turretHead = buildArcherTower(group);
    } else if (type === 'cannon') {
      const c = buildCannon(group);
      turretHead = c.head;
      barrelMesh = c.barrel;
    } else if (type === 'mage_tower') {
      crystalMesh = buildMageTower(group);
    } else if (type === 'wall') {
      wallArms = buildWall(group);
    }
  }

  // Tag all meshes for accurate raycast clicking
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData.isOutline) {
      obj.userData.buildingId = id;
    }
  });
  if (collectBubble) {
    collectBubble.userData.buildingId = id;
    collectBubble.userData.isCollectBubble = true;
  }

  const selectionRing = createSelectionRing(type === 'wall' ? 0.62 : footprint * 0.56);
  if (type !== 'town_hall') {
    group.add(selectionRing);
  }

  if (def.range) {
    const ringColor =
      type === 'archer_tower' ? '#38bdf8' : type === 'cannon' ? '#fb923c' : '#c084fc';
    rangeRing = createRangeRing(def.range, ringColor);
    group.add(rangeRing);
  }

  const upgradeBeacon = createUpgradeBeacon(footprint);
  group.add(upgradeBeacon);

  const hpY = type === 'town_hall' ? 7.6 : type === 'archer_tower' ? 4.55 : type === 'mage_tower' ? 4.35 : type === 'wall' ? 1.55 : 2.55;
  const hpBar = createHpBar(type === 'town_hall' ? 2.6 : type === 'wall' ? 0.9 : 1.55, hpY);
  group.add(hpBar.group);

  let isSelected = false;
  let isUpgrading = false;
  let collectReady = false;
  let recoil = 0;
  let level = initialLevel;
  let selectBounce = 0;

  function applyLevelVisual() {
    // Subtle satisfying height/scale evolution per level (keeps footprint safe)
    const boost = 1 + (level - 1) * 0.045;
    if (type !== 'wall') {
      group.scale.set(1, boost, 1);
    } else {
      group.scale.set(1, 1 + (level - 1) * 0.08, 1);
    }
  }
  applyLevelVisual();

  function setSelected(selected: boolean) {
    isSelected = selected;
    if (townHallSelect) {
      townHallSelect(selected);
    } else {
      selectionRing.visible = selected;
    }
    if (rangeRing) {
      rangeRing.visible = selected;
    }
    if (selected) {
      selectBounce = 0;
    }
  }

  function setUpgrading(upgrading: boolean) {
    isUpgrading = upgrading;
    upgradeBeacon.visible = upgrading;
  }

  function setCollectReady(ready: boolean) {
    collectReady = ready;
    if (collectBubble) collectBubble.visible = ready;
  }

  function setFillRatio(ratio: number) {
    const r = Math.max(0.18, Math.min(1, ratio));
    if (!fillMesh) return;
    if (type === 'elixir_collector') {
      fillMesh.scale.set(1, r, 1);
    } else if (type === 'gold_storage') {
      fillMesh.scale.set(0.65 + r * 0.35, r, 0.65 + r * 0.35);
    } else if (type === 'elixir_storage') {
      fillMesh.scale.setScalar(0.55 + r * 0.45);
    } else if (type === 'gold_mine') {
      fillMesh.scale.set(0.8 + r * 0.25, 0.55 + r * 0.35, 0.8 + r * 0.25);
    }
  }

  function setHpRatio(ratio: number, visible: boolean) {
    const r = Math.max(0, Math.min(1, ratio));
    hpBar.group.visible = visible && r < 0.999 && r > 0;
    hpBar.fill.scale.x = Math.max(0.01, r);
    const mat = hpBar.fill.material as THREE.MeshBasicMaterial;
    if (r > 0.55) mat.color.set('#47e36f');
    else if (r > 0.25) mat.color.set('#facc15');
    else mat.color.set('#ef4444');
  }

  function setWallNeighbors(neighbors: WallNeighbors) {
    if (!wallArms) return;
    wallArms.north.visible = neighbors.north;
    wallArms.south.visible = neighbors.south;
    wallArms.east.visible = neighbors.east;
    wallArms.west.visible = neighbors.west;
  }

  function setLevel(nextLevel: number) {
    level = nextLevel;
    applyLevelVisual();
  }

  function triggerFireAnim() {
    recoil = 1;
  }

  function update(elapsed: number, dt: number) {
    if (townHallUpdate) {
      townHallUpdate(elapsed);
    }

    if (crystalMesh) {
      crystalMesh.position.y = 3.35 + Math.sin(elapsed * 2.5) * 0.16;
      crystalMesh.rotation.y = elapsed * (1.2 + recoil * 4.5);
    }

    if (collectBubble && collectReady) {
      const baseY = type === 'elixir_collector' ? 2.75 : 2.35;
      collectBubble.position.y = baseY + Math.sin(elapsed * 3.8) * 0.16;
    }

    if (isUpgrading) {
      const gem = upgradeBeacon.getObjectByName('UpgradeSpinGem');
      if (gem) {
        gem.rotation.y = elapsed * 2.6;
        gem.position.y = 2.8 + Math.sin(elapsed * 4) * 0.2;
      }
    }

    if (recoil > 0) {
      recoil = Math.max(0, recoil - dt * 4.5);
      if (barrelMesh) {
        barrelMesh.position.z = 0.05 - recoil * 0.34;
      }
    }

    if (isSelected && selectBounce < Math.PI && type !== 'town_hall') {
      selectBounce += dt * 10;
      const bump = 1 + Math.sin(Math.min(selectBounce, Math.PI)) * 0.06;
      selectionRing.scale.setScalar(bump);
    }
  }

  function dispose() {
    if (townHallDispose) {
      townHallDispose();
    } else {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh && !obj.userData.isOutline) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }
    if (collectBubble) {
      (collectBubble.material as THREE.SpriteMaterial).dispose();
    }
  }

  return {
    id,
    type,
    group,
    turretHead,
    barrelMesh,
    crystalMesh,
    collectBubble,
    fillMesh,
    wallArms,
    upgradeBeacon,
    selectionRing,
    hpBarGroup: hpBar.group,
    hpFillMesh: hpBar.fill,
    rangeRing,
    recoil,
    level,
    setSelected,
    setUpgrading,
    setCollectReady,
    setFillRatio,
    setHpRatio,
    setWallNeighbors,
    setLevel,
    triggerFireAnim,
    update,
    dispose,
  };
}

/**
 * Translucent placement ghost preview snapped to the build grid.
 */
export function createGhostPreview(type: BuildingType): {
  group: THREE.Group;
  setValid: (valid: boolean) => void;
  dispose: () => void;
} {
  const def = BUILDING_DEFS[type];
  const group = new THREE.Group();
  const baseGeo = new THREE.BoxGeometry(def.footprint.w * 0.96, 0.25, def.footprint.d * 0.96);
  const bodyGeo = new THREE.BoxGeometry(def.footprint.w * 0.8, 1.35, def.footprint.d * 0.8);
  const mat = new THREE.MeshBasicMaterial({
    color: '#4ade80',
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const base = new THREE.Mesh(baseGeo, mat);
  base.position.y = 0.14;
  const body = new THREE.Mesh(bodyGeo, mat);
  body.position.y = 0.85;
  group.add(base, body);

  if (def.range) {
    const r = createRangeRing(def.range, '#38bdf8');
    r.visible = true;
    group.add(r);
  }

  return {
    group,
    setValid(valid: boolean) {
      mat.color.set(valid ? '#4ade80' : '#ef4444');
    },
    dispose() {
      baseGeo.dispose();
      bodyGeo.dispose();
      mat.dispose();
    },
  };
}
