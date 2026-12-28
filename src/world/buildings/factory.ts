import * as THREE from 'three';
import { BUILDING_DEFS } from '../../core/buildings';
import type { BuildingType } from '../../core/types';
import {
  createCurvedRoofGeo,
  getBrickTexture,
  getElixirLiquidTexture,
  getGoldCoinsTexture,
  getRoofTileTexture,
  getWoodPlankTexture,
} from '../cartoonTextures';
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

const INK = '#1f2238';

let cachedGoldBubbleTex: THREE.CanvasTexture | null = null;
let cachedElixirBubbleTex: THREE.CanvasTexture | null = null;

function makeBubbleTexture(kind: 'gold' | 'elixir'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fffdf5';
  ctx.strokeStyle = '#1f2238';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(64, 56, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(50, 92);
  ctx.lineTo(64, 118);
  ctx.lineTo(78, 92);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (kind === 'gold') {
    ctx.fillStyle = '#ffcb38';
    ctx.strokeStyle = '#996000';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(64, 56, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff8bd';
    ctx.beginPath();
    ctx.arc(56, 48, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#e15bff';
    ctx.strokeStyle = '#6f168a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(64, 28);
    ctx.quadraticCurveTo(88, 56, 84, 70);
    ctx.arc(64, 65, 20, 0.25, Math.PI - 0.25);
    ctx.quadraticCurveTo(40, 56, 64, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe0ff';
    ctx.beginPath();
    ctx.arc(56, 57, 7, 0, Math.PI * 2);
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
    opacity: 0.94,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.06;
  mesh.visible = false;
  return mesh;
}

function createRangeRing(radius: number, color: string): THREE.Mesh {
  const geo = new THREE.RingGeometry(radius - 0.16, radius, 56);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.58,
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
    new THREE.PlaneGeometry(width + 0.1, 0.22),
    new THREE.MeshBasicMaterial({ color: '#1b2636', side: THREE.DoubleSide }),
  );
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.14),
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
    emissiveIntensity: 0.38,
    transparent: true,
    opacity: 0.88,
  });

  const postGeo = new THREE.BoxGeometry(0.16, 1.55, 0.16);
  const half = footprint * 0.44;
  [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ].forEach(([px, pz]) => {
    const p = createOutlinedMesh(postGeo, mat, 1.06, INK);
    p.position.set(px, 0.78, pz);
    g.add(p);
  });

  const gem = createOutlinedMesh(
    new THREE.OctahedronGeometry(0.36, 0),
    createToonMaterial({ color: '#ffe066', emissive: '#f5b324', emissiveIntensity: 0.75 }),
    1.09,
    INK,
  );
  gem.position.y = 2.95;
  gem.name = 'UpgradeSpinGem';
  g.add(gem);
  return g;
}

/** Cozy Anime Cartoon Gold Mine with rounded rock hill, timber arch, lantern, and coin cart. */
function buildGoldMine(group: THREE.Group): { bubble: THREE.Sprite; fillMesh: THREE.Mesh } {
  const woodMat = createToonMaterial({ color: '#ffffff', map: getWoodPlankTexture() });
  const rockMat = createToonMaterial({ color: '#ffffff', map: getBrickTexture('warm') });
  const goldMat = createToonMaterial({
    color: '#ffffff',
    map: getGoldCoinsTexture(),
    emissive: '#b57b00',
    emissiveIntensity: 0.25,
  });
  const lanternMat = createToonMaterial({
    color: '#fff6b3',
    emissive: '#ffaa22',
    emissiveIntensity: 0.9,
  });

  const base = createOutlinedMesh(new THREE.CylinderGeometry(1.06, 1.14, 0.26, 8), rockMat, 1.045, INK);
  base.position.y = 0.13;
  group.add(base);

  const hill = createOutlinedMesh(new THREE.DodecahedronGeometry(0.84, 1), rockMat, 1.05, INK);
  hill.position.set(0, 0.72, -0.22);
  hill.scale.set(1.18, 0.92, 0.94);
  group.add(hill);

  // Cute arched timber mine shaft doorway
  const pGeo = new THREE.CylinderGeometry(0.13, 0.15, 1.1, 8);
  const pL = createOutlinedMesh(pGeo, woodMat, 1.07, INK);
  pL.position.set(-0.48, 0.68, 0.34);
  const pR = createOutlinedMesh(pGeo, woodMat, 1.07, INK);
  pR.position.set(0.48, 0.68, 0.34);
  const beam = createOutlinedMesh(new THREE.BoxGeometry(1.36, 0.28, 0.32), woodMat, 1.06, INK);
  beam.position.set(0, 1.24, 0.36);
  const roofCap = createOutlinedMesh(createCurvedRoofGeo(0.95, 0.42, 4), createToonMaterial({ color: '#ffffff', map: getRoofTileTexture('coral') }), 1.06, INK);
  roofCap.position.set(0, 1.32, 0.34);
  group.add(pL, pR, beam, roofCap);

  const lantern = createOutlinedMesh(new THREE.SphereGeometry(0.13, 8, 8), lanternMat, 1.1, '#4a2610');
  lantern.position.set(0.62, 1.08, 0.56);
  group.add(lantern);

  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.88, 0.12),
    new THREE.MeshBasicMaterial({ color: '#1b1d2e' }),
  );
  shaft.position.set(0, 0.66, 0.3);
  group.add(shaft);

  // Chunky wooden cart overflowing with cartoon gold coins
  const cart = createOutlinedMesh(new THREE.BoxGeometry(0.8, 0.44, 0.64), woodMat, 1.06, INK);
  cart.position.set(0, 0.46, 0.62);
  group.add(cart);

  const goldPile = createOutlinedMesh(new THREE.SphereGeometry(0.38, 10, 8), goldMat, 1.07, '#5c3a00');
  goldPile.position.set(0, 0.72, 0.62);
  goldPile.scale.set(1.12, 0.72, 0.92);
  group.add(goldPile);

  const gemGeo = new THREE.OctahedronGeometry(0.24, 0);
  const n1 = createOutlinedMesh(gemGeo, goldMat, 1.08, '#5c3a00');
  n1.position.set(-0.68, 0.48, -0.34);
  const n2 = createOutlinedMesh(gemGeo, goldMat, 1.08, '#5c3a00');
  n2.position.set(0.68, 0.56, -0.2);
  group.add(n1, n2);

  const bubble = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getBubbleTexture('gold'), transparent: true, depthTest: false }),
  );
  bubble.position.set(0, 2.5, 0);
  bubble.scale.set(1.12, 1.12, 1);
  bubble.visible = false;
  group.add(bubble);

  return { bubble, fillMesh: goldPile };
}

/** Candy-colored Anime Potion Pump Elixir Collector. */
function buildElixirCollector(group: THREE.Group): { bubble: THREE.Sprite; fillMesh: THREE.Mesh } {
  const stoneMat = createToonMaterial({ color: '#ffffff', map: getBrickTexture('cream') });
  const goldMat = createToonMaterial({ color: '#ffcb42' });
  const elixirMat = createToonMaterial({
    color: '#ffffff',
    map: getElixirLiquidTexture(),
    emissive: '#c026d3',
    emissiveIntensity: 0.48,
  });
  const glassMat = new THREE.MeshToonMaterial({
    color: '#fbe0ff',
    transparent: true,
    opacity: 0.34,
  });

  const base = createOutlinedMesh(new THREE.CylinderGeometry(0.96, 1.1, 0.34, 10), stoneMat, 1.045, INK);
  base.position.y = 0.17;
  group.add(base);

  const ringBot = createOutlinedMesh(new THREE.TorusGeometry(0.68, 0.1, 8, 20), goldMat, 1.06, INK);
  ringBot.rotation.x = Math.PI / 2;
  ringBot.position.y = 0.38;
  const ringTop = ringBot.clone();
  ringTop.position.y = 1.66;
  group.add(ringBot, ringTop);

  const glass = createOutlinedMesh(new THREE.CylinderGeometry(0.62, 0.62, 1.24, 14), glassMat, 1.06, '#431a57');
  glass.position.y = 1.02;
  glass.castShadow = false;
  group.add(glass);

  const fluidGeo = new THREE.CylinderGeometry(0.54, 0.54, 1.1, 14);
  fluidGeo.translate(0, 0.55, 0);
  const fluid = new THREE.Mesh(fluidGeo, elixirMat);
  fluid.position.y = 0.44;
  group.add(fluid);

  // Cute anime curved roof hat over pump
  const cap = createOutlinedMesh(createCurvedRoofGeo(0.72, 0.72, 8), createToonMaterial({ color: '#ffffff', map: getRoofTileTexture('indigo') }), 1.06, INK);
  cap.position.y = 1.68;
  const finial = createOutlinedMesh(new THREE.SphereGeometry(0.18, 10, 8), goldMat, 1.08, INK);
  finial.position.y = 2.42;
  group.add(cap, finial);

  const bubble = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: getBubbleTexture('elixir'), transparent: true, depthTest: false }),
  );
  bubble.position.set(0, 2.95, 0);
  bubble.scale.set(1.12, 1.12, 1);
  bubble.visible = false;
  group.add(bubble);

  return { bubble, fillMesh: fluid };
}

/** Chunky Royal Cartoon Treasure Vault Gold Storage. */
function buildGoldStorage(group: THREE.Group): THREE.Mesh {
  const stoneMat = createToonMaterial({ color: '#ffffff', map: getBrickTexture('slate') });
  const woodMat = createToonMaterial({ color: '#ffffff', map: getWoodPlankTexture() });
  const goldMat = createToonMaterial({
    color: '#ffffff',
    map: getGoldCoinsTexture(),
    emissive: '#b57b00',
    emissiveIntensity: 0.28,
  });
  const trimGoldMat = createToonMaterial({ color: '#ffcb42' });

  const base = createOutlinedMesh(new THREE.BoxGeometry(1.94, 0.28, 1.94), stoneMat, 1.04, INK);
  base.position.y = 0.14;
  group.add(base);

  const wLong = new THREE.BoxGeometry(1.86, 0.78, 0.26);
  const wShort = new THREE.BoxGeometry(0.26, 0.78, 1.42);
  const front = createOutlinedMesh(wLong, woodMat, 1.05, INK);
  front.position.set(0, 0.62, 0.8);
  const back = createOutlinedMesh(wLong, woodMat, 1.05, INK);
  back.position.set(0, 0.62, -0.8);
  const left = createOutlinedMesh(wShort, woodMat, 1.05, INK);
  left.position.set(-0.8, 0.62, 0);
  const right = createOutlinedMesh(wShort, woodMat, 1.05, INK);
  right.position.set(0.8, 0.62, 0);
  group.add(front, back, left, right);

  // Cute chunky round gold corner studs
  const postGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.96, 8);
  [
    [-0.82, -0.82],
    [0.82, -0.82],
    [-0.82, 0.82],
    [0.82, 0.82],
  ].forEach(([px, pz]) => {
    const p = createOutlinedMesh(postGeo, trimGoldMat, 1.07, INK);
    p.position.set(px, 0.66, pz);
    group.add(p);
  });

  // Oversized glowing cartoon coin emblem on front
  const emblem = createOutlinedMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 12), trimGoldMat, 1.08, INK);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 0.66, 0.96);
  group.add(emblem);

  // Dynamic mound of sparkling cartoon gold coins inside vault
  const heapGeo = new THREE.SphereGeometry(0.76, 12, 10);
  heapGeo.translate(0, 0.52, 0);
  const heap = createOutlinedMesh(heapGeo, goldMat, 1.05, '#543500');
  heap.position.y = 0.24;
  group.add(heap);

  return heap;
}

/** Iconic oversized Anime Potion Flask Elixir Storage. */
function buildElixirStorage(group: THREE.Group): THREE.Mesh {
  const stoneMat = createToonMaterial({ color: '#ffffff', map: getBrickTexture('cream') });
  const goldMat = createToonMaterial({ color: '#ffcb42' });
  const elixirMat = createToonMaterial({
    color: '#ffffff',
    map: getElixirLiquidTexture(),
    emissive: '#a822d4',
    emissiveIntensity: 0.5,
  });
  const glassMat = new THREE.MeshToonMaterial({
    color: '#fbe0ff',
    transparent: true,
    opacity: 0.3,
  });

  const base = createOutlinedMesh(new THREE.CylinderGeometry(0.98, 1.12, 0.38, 10), stoneMat, 1.045, INK);
  base.position.y = 0.19;
  group.add(base);

  const tank = createOutlinedMesh(new THREE.SphereGeometry(0.88, 18, 16), glassMat, 1.055, '#431a57');
  tank.position.y = 1.12;
  tank.castShadow = false;
  group.add(tank);

  const band = createOutlinedMesh(new THREE.TorusGeometry(0.9, 0.095, 8, 26), goldMat, 1.07, INK);
  band.position.y = 1.12;
  band.rotation.x = Math.PI / 2;
  group.add(band);

  // Bubbly scaling elixir orb inside the glass sphere
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 14), elixirMat);
  orb.position.y = 1.12;
  group.add(orb);

  // White cartoon gloss bean highlight on front-left of flask
  const shine = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.72 }),
  );
  shine.position.set(-0.36, 1.56, 0.62);
  shine.scale.set(0.75, 1.45, 0.4);
  shine.rotation.z = 0.35;
  group.add(shine);

  const crown = createOutlinedMesh(new THREE.CylinderGeometry(0.32, 0.48, 0.28, 8), goldMat, 1.07, INK);
  crown.position.y = 2.02;
  const cork = createOutlinedMesh(new THREE.SphereGeometry(0.24, 10, 8), createToonMaterial({ color: '#b87644' }), 1.08, INK);
  cork.position.y = 2.24;
  group.add(crown, cork);

  return orb;
}

/** Cute Chibi Anime Watchtower with scalloped teal roof & expressive archer guardian. */
function buildArcherTower(group: THREE.Group): THREE.Object3D {
  const stoneMat = createToonMaterial({ color: '#ffffff', map: getBrickTexture('cream') });
  const woodMat = createToonMaterial({ color: '#ffffff', map: getWoodPlankTexture() });
  const roofMat = createToonMaterial({ color: '#ffffff', map: getRoofTileTexture('teal') });
  const goldMat = createToonMaterial({ color: '#ffcf40' });
  const hairMat = createToonMaterial({ color: '#ff8fb8' });
  const cloakMat = createToonMaterial({ color: '#2ecc71' });
  const skinMat = createToonMaterial({ color: '#ffe5cd' });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#1f2238' });

  const base = createOutlinedMesh(new THREE.CylinderGeometry(0.98, 1.08, 0.56, 8), stoneMat, 1.045, INK);
  base.position.y = 0.28;
  group.add(base);

  const legGeo = new THREE.CylinderGeometry(0.13, 0.16, 1.88, 8);
  [
    [-0.58, -0.58],
    [0.58, -0.58],
    [-0.58, 0.58],
    [0.58, 0.58],
  ].forEach(([lx, lz]) => {
    const leg = createOutlinedMesh(legGeo, woodMat, 1.06, INK);
    leg.position.set(lx, 1.28, lz);
    group.add(leg);
  });

  const deck = createOutlinedMesh(new THREE.BoxGeometry(1.78, 0.28, 1.78), woodMat, 1.045, INK);
  deck.position.y = 2.22;
  group.add(deck);

  // Cozy chunky rounded parapet walls
  const railGeo = new THREE.BoxGeometry(1.7, 0.36, 0.18);
  const r1 = createOutlinedMesh(railGeo, stoneMat, 1.05, INK);
  r1.position.set(0, 2.52, 0.78);
  const r2 = r1.clone();
  r2.position.z = -0.78;
  const r3 = createOutlinedMesh(new THREE.BoxGeometry(0.18, 0.36, 1.4), stoneMat, 1.05, INK);
  r3.position.set(0.78, 2.52, 0);
  const r4 = r3.clone();
  r4.position.x = -0.78;
  group.add(r1, r2, r3, r4);

  // Flared curved scalloped anime roof
  const roof = createOutlinedMesh(createCurvedRoofGeo(1.48, 0.96, 4), roofMat, 1.055, INK);
  roof.position.y = 3.35;
  const finial = createOutlinedMesh(new THREE.SphereGeometry(0.2, 10, 8), goldMat, 1.08, INK);
  finial.position.y = 4.35;
  group.add(roof, finial);

  const pGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.18, 6);
  [
    [-0.64, -0.64],
    [0.64, -0.64],
    [-0.64, 0.64],
    [0.64, 0.64],
  ].forEach(([px, pz]) => {
    const p = createOutlinedMesh(pGeo, woodMat, 1.06, INK);
    p.position.set(px, 2.9, pz);
    group.add(p);
  });

  // Oversized chibi anime archer guardian on top who aims toward enemies!
  const archer = new THREE.Group();
  archer.position.set(0, 2.34, 0);
  const body = createOutlinedMesh(new THREE.ConeGeometry(0.32, 0.62, 8), cloakMat, 1.07, INK);
  body.position.y = 0.32;
  const head = createOutlinedMesh(new THREE.SphereGeometry(0.3, 12, 10), skinMat, 1.07, INK);
  head.position.y = 0.84;
  const hair = createOutlinedMesh(new THREE.SphereGeometry(0.32, 12, 10), hairMat, 1.07, INK);
  hair.position.set(0, 0.92, -0.05);
  hair.scale.set(1.06, 0.9, 1.04);
  const ponytail = createOutlinedMesh(new THREE.ConeGeometry(0.14, 0.42, 7), hairMat, 1.08, INK);
  ponytail.position.set(0, 0.78, -0.34);
  ponytail.rotation.x = -0.7;
  // Cute anime eyes facing +Z
  const eyeGeo = new THREE.SphereGeometry(0.05, 6, 6);
  const eL = new THREE.Mesh(eyeGeo, eyeMat);
  eL.position.set(-0.1, 0.83, 0.27);
  const eR = eL.clone();
  eR.position.x = 0.1;
  // Bright curved golden bow
  const bow = createOutlinedMesh(
    new THREE.TorusGeometry(0.32, 0.05, 6, 16, Math.PI),
    goldMat,
    1.09,
    INK,
  );
  bow.position.set(0.24, 0.5, 0.32);
  bow.rotation.y = Math.PI / 2;
  archer.add(body, head, hair, ponytail, eL, eR, bow);
  group.add(archer);

  return archer;
}

/** Chubby Cartoon Cobalt & Gold Cannon Turret with oversized wheels & wide muzzle. */
function buildCannon(group: THREE.Group): { head: THREE.Group; barrel: THREE.Object3D } {
  const stoneMat = createToonMaterial({ color: '#ffffff', map: getBrickTexture('slate') });
  const ironMat = createToonMaterial({ color: '#2b4c7e' });
  const goldMat = createToonMaterial({ color: '#ffcb42' });
  const woodMat = createToonMaterial({ color: '#ffffff', map: getWoodPlankTexture() });

  const pad = createOutlinedMesh(new THREE.CylinderGeometry(0.96, 1.12, 0.48, 8), stoneMat, 1.045, INK);
  pad.position.y = 0.24;
  const ring = createOutlinedMesh(new THREE.TorusGeometry(0.76, 0.09, 8, 20), goldMat, 1.07, INK);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.52;
  group.add(pad, ring);

  const head = new THREE.Group();
  head.position.y = 0.68;

  const mount = createOutlinedMesh(new THREE.BoxGeometry(1.06, 0.48, 0.88), woodMat, 1.055, INK);
  mount.position.y = 0.2;
  head.add(mount);

  // Oversized cute cartoon wheels
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.16, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wL = createOutlinedMesh(wheelGeo, woodMat, 1.07, INK);
  wL.position.set(-0.6, 0.12, 0.08);
  const wR = wL.clone();
  wR.position.x = 0.6;
  const hubGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const hL = createOutlinedMesh(hubGeo, goldMat, 1.1, INK);
  hL.position.set(-0.7, 0.12, 0.08);
  const hR = hL.clone();
  hR.position.x = 0.7;
  head.add(wL, wR, hL, hR);

  // Plump tapered anime cannon barrel pointing +Z
  const barrelGroup = new THREE.Group();
  barrelGroup.position.set(0, 0.5, 0.05);
  const tubeGeo = new THREE.CylinderGeometry(0.34, 0.44, 1.38, 14);
  tubeGeo.rotateX(Math.PI / 2);
  const tube = createOutlinedMesh(tubeGeo, ironMat, 1.065, INK);
  tube.position.z = 0.38;
  const muzzle = createOutlinedMesh(new THREE.TorusGeometry(0.34, 0.09, 8, 18), goldMat, 1.09, INK);
  muzzle.position.z = 1.04;
  const breech = createOutlinedMesh(new THREE.SphereGeometry(0.32, 10, 8), goldMat, 1.07, INK);
  breech.position.z = -0.34;
  barrelGroup.add(tube, muzzle, breech);
  head.add(barrelGroup);

  group.add(head);
  return { head, barrel: barrelGroup };
}

/** Whimsical Anime Wizard Spire with curved witch-hat collar & glowing star prism. */
function buildMageTower(group: THREE.Group): THREE.Object3D {
  const stoneMat = createToonMaterial({ color: '#ffffff', map: getBrickTexture('cream') });
  const indigoMat = createToonMaterial({ color: '#ffffff', map: getRoofTileTexture('indigo') });
  const goldMat = createToonMaterial({ color: '#ffcf40' });
  const crystalMat = createToonMaterial({
    color: '#80f0ff',
    emissive: '#6d28d9',
    emissiveIntensity: 0.85,
  });

  const base = createOutlinedMesh(new THREE.CylinderGeometry(0.92, 1.1, 0.56, 8), stoneMat, 1.045, INK);
  base.position.y = 0.28;
  const body = createOutlinedMesh(new THREE.CylinderGeometry(0.62, 0.86, 1.98, 8), stoneMat, 1.045, INK);
  body.position.y = 1.5;
  const collar = createOutlinedMesh(createCurvedRoofGeo(1.06, 0.62, 8), indigoMat, 1.06, INK);
  collar.rotation.x = Math.PI;
  collar.position.y = 2.86;
  const goldBand = createOutlinedMesh(new THREE.TorusGeometry(0.76, 0.085, 8, 22), goldMat, 1.07, INK);
  goldBand.position.y = 2.66;
  goldBand.rotation.x = Math.PI / 2;
  group.add(base, body, collar, goldBand);

  const crystalGroup = new THREE.Group();
  crystalGroup.position.y = 3.55;
  const crystal = createOutlinedMesh(new THREE.OctahedronGeometry(0.5, 0), crystalMat, 1.09, '#23164d');
  crystal.scale.set(0.84, 1.38, 0.84);
  const halo = createOutlinedMesh(new THREE.TorusGeometry(0.72, 0.065, 8, 24), goldMat, 1.08, INK);
  halo.rotation.x = Math.PI / 2.2;
  // Two tiny orbiting arcane star pearls
  const pearlGeo = new THREE.SphereGeometry(0.12, 8, 8);
  const p1 = createOutlinedMesh(pearlGeo, crystalMat, 1.1, INK);
  p1.position.set(0.72, 0.1, 0);
  const p2 = p1.clone();
  p2.position.set(-0.72, -0.1, 0);
  crystalGroup.add(crystal, halo, p1, p2);
  group.add(crystalGroup);

  return crystalGroup;
}

/** Chunky rounded Anime Cartoon Castle Wall with auto-connecting side arms & golden crest cap. */
function buildWall(group: THREE.Group): {
  north: THREE.Object3D;
  south: THREE.Object3D;
  east: THREE.Object3D;
  west: THREE.Object3D;
} {
  const stoneMat = createToonMaterial({ color: '#ffffff', map: getBrickTexture('cream') });
  const trimMat = createToonMaterial({ color: '#ffcb42' });
  const sideMat = createToonMaterial({ color: '#ffffff', map: getBrickTexture('slate') });

  const pillar = createOutlinedMesh(new THREE.BoxGeometry(0.66, 1.18, 0.66), stoneMat, 1.06, INK);
  pillar.position.y = 0.59;
  const cap = createOutlinedMesh(new THREE.BoxGeometry(0.76, 0.2, 0.76), trimMat, 1.06, INK);
  cap.position.y = 1.2;
  group.add(pillar, cap);

  const armNSGeo = new THREE.BoxGeometry(0.46, 0.98, 0.56);
  const armEWGeo = new THREE.BoxGeometry(0.56, 0.98, 0.46);

  const north = createOutlinedMesh(armNSGeo, sideMat, 1.05, INK);
  north.position.set(0, 0.49, -0.28);
  north.visible = false;

  const south = createOutlinedMesh(armNSGeo, sideMat, 1.05, INK);
  south.position.set(0, 0.49, 0.28);
  south.visible = false;

  const east = createOutlinedMesh(armEWGeo, sideMat, 1.05, INK);
  east.position.set(0.28, 0.49, 0);
  east.visible = false;

  const west = createOutlinedMesh(armEWGeo, sideMat, 1.05, INK);
  west.position.set(-0.28, 0.49, 0);
  west.visible = false;

  group.add(north, south, east, west);
  return { north, south, east, west };
}

export function createBuildingView(id: string, type: BuildingType, initialLevel = 1): BuildingView {
  const def = BUILDING_DEFS[type];
  const footprint = Math.max(def.footprint.w, def.footprint.d);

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

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData.isOutline) {
      obj.userData.buildingId = id;
    }
  });
  if (collectBubble) {
    collectBubble.userData.buildingId = id;
    collectBubble.userData.isCollectBubble = true;
  }

  const selectionRing = createSelectionRing(type === 'wall' ? 0.65 : footprint * 0.58);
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

  const hpY = type === 'town_hall' ? 8.0 : type === 'archer_tower' ? 4.8 : type === 'mage_tower' ? 4.55 : type === 'wall' ? 1.68 : 2.75;
  const hpBar = createHpBar(type === 'town_hall' ? 2.6 : type === 'wall' ? 0.92 : 1.55, hpY);
  group.add(hpBar.group);

  let isSelected = false;
  let isUpgrading = false;
  let collectReady = false;
  let recoil = 0;
  let level = initialLevel;
  let selectBounce = 0;

  function applyLevelVisual() {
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
    if (selected) selectBounce = 0;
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
    const r = Math.max(0.2, Math.min(1, ratio));
    if (!fillMesh) return;
    if (type === 'elixir_collector') {
      fillMesh.scale.set(1, r, 1);
    } else if (type === 'gold_storage') {
      fillMesh.scale.set(0.65 + r * 0.35, 0.55 + r * 0.45, 0.65 + r * 0.35);
    } else if (type === 'elixir_storage') {
      fillMesh.scale.setScalar(0.55 + r * 0.45);
    } else if (type === 'gold_mine') {
      fillMesh.scale.set(0.85 + r * 0.25, 0.55 + r * 0.3, 0.85 + r * 0.25);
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
      crystalMesh.position.y = 3.55 + Math.sin(elapsed * 2.5) * 0.16;
      crystalMesh.rotation.y = elapsed * (1.3 + recoil * 4.8);
    }

    if (collectBubble && collectReady) {
      const baseY = type === 'elixir_collector' ? 2.95 : 2.5;
      collectBubble.position.y = baseY + Math.sin(elapsed * 3.8) * 0.16;
    }

    if (isUpgrading) {
      const gem = upgradeBeacon.getObjectByName('UpgradeSpinGem');
      if (gem) {
        gem.rotation.y = elapsed * 2.6;
        gem.position.y = 2.95 + Math.sin(elapsed * 4) * 0.2;
      }
    }

    if (recoil > 0) {
      recoil = Math.max(0, recoil - dt * 4.5);
      if (barrelMesh) {
        barrelMesh.position.z = 0.05 - recoil * 0.36;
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
