import * as THREE from 'three';
import {
  createCurvedRoofGeo,
  getBrickTexture,
  getRoofTileTexture,
  getWindowGlowTexture,
  getWoodPlankTexture,
} from '../cartoonTextures';
import { createOutlinedMesh, createToonMaterial } from '../toonMaterial';

export interface TownHallModel {
  group: THREE.Group;
  setSelected: (selected: boolean) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

/**
 * Chunky Anime Cartoon 3D Town Hall ("قاعة الفجر" / Dawn Keep)
 * with flared scalloped pagoda roofs, painted brick walls, glossy glowing windows,
 * hanging lanterns, fluttering banners, and a floating star-halo Aether crystal.
 */
export function createDawnKeep(): TownHallModel {
  const group = new THREE.Group();
  group.name = 'DawnKeepTownHall';
  group.userData.buildingId = 'dawn-keep-1';

  const ink = '#1f2238';
  const stoneBaseMat = createToonMaterial({
    color: '#ffffff',
    map: getBrickTexture('slate'),
  });
  const ivoryWallMat = createToonMaterial({
    color: '#ffffff',
    map: getBrickTexture('cream'),
  });
  const roofMainMat = createToonMaterial({
    color: '#ffffff',
    map: getRoofTileTexture('teal'),
  });
  const roofAccentMat = createToonMaterial({
    color: '#ffffff',
    map: getRoofTileTexture('coral'),
  });
  const woodDoorMat = createToonMaterial({
    color: '#ffffff',
    map: getWoodPlankTexture(),
  });
  const goldMat = createToonMaterial({
    color: '#ffcf40',
    emissive: '#b57b00',
    emissiveIntensity: 0.16,
  });
  const bannerMat = createToonMaterial({
    color: '#ff5c7a',
    side: THREE.DoubleSide,
  });
  const windowGlowMat = createToonMaterial({
    color: '#ffffff',
    map: getWindowGlowTexture(),
    emissive: '#ffbe3d',
    emissiveIntensity: 0.52,
  });
  const lanternGlowMat = createToonMaterial({
    color: '#fff4a8',
    emissive: '#ff922b',
    emissiveIntensity: 0.85,
  });
  const crystalMat = createToonMaterial({
    color: '#63efff',
    emissive: '#10b4e8',
    emissiveIntensity: 0.88,
  });

  // Chunky stone foundation podium
  const podium = createOutlinedMesh(
    new THREE.BoxGeometry(3.88, 0.48, 3.88),
    stoneBaseMat,
    1.03,
    ink,
  );
  podium.position.y = 0.24;
  group.add(podium);

  // Plump rounded corner stone buttresses
  const buttressGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.62, 8);
  [
    [-1.72, -1.72],
    [1.72, -1.72],
    [-1.72, 1.72],
    [1.72, 1.72],
  ].forEach(([bx, bz]) => {
    const b = createOutlinedMesh(buttressGeo, stoneBaseMat, 1.05, ink);
    b.position.set(bx, 0.31, bz);
    group.add(b);
  });

  // Chunky entrance stairs facing +Z
  const step1 = createOutlinedMesh(new THREE.BoxGeometry(1.62, 0.2, 0.54), stoneBaseMat, 1.04, ink);
  step1.position.set(0, 0.1, 2.08);
  const step2 = createOutlinedMesh(new THREE.BoxGeometry(1.38, 0.38, 0.38), goldMat, 1.04, ink);
  step2.position.set(0, 0.19, 1.84);
  group.add(step1, step2);

  // Main cozy cream brick keep hall
  const lowerHall = createOutlinedMesh(
    new THREE.BoxGeometry(3.12, 1.72, 2.92),
    ivoryWallMat,
    1.035,
    ink,
  );
  lowerHall.position.y = 1.32;
  group.add(lowerHall);

  // Chubby corner pillars with golden caps
  const pillarGeo = new THREE.CylinderGeometry(0.24, 0.28, 1.84, 8);
  const capGeo = new THREE.SphereGeometry(0.3, 10, 8);
  [
    [-1.56, -1.46],
    [1.56, -1.46],
    [-1.56, 1.46],
    [1.56, 1.46],
  ].forEach(([px, pz]) => {
    const p = createOutlinedMesh(pillarGeo, woodDoorMat, 1.055, ink);
    p.position.set(px, 1.36, pz);
    const c = createOutlinedMesh(capGeo, goldMat, 1.06, ink);
    c.position.set(px, 2.26, pz);
    c.scale.set(1.1, 0.65, 1.1);
    group.add(p, c);
  });

  // Oversized curved anime cartoon castle gate
  const gateFrame = createOutlinedMesh(
    new THREE.BoxGeometry(1.42, 1.42, 0.26),
    goldMat,
    1.045,
    ink,
  );
  gateFrame.position.set(0, 1.14, 1.46);
  const door = createOutlinedMesh(
    new THREE.BoxGeometry(1.06, 1.24, 0.28),
    woodDoorMat,
    1.04,
    ink,
  );
  door.position.set(0, 1.06, 1.5);
  // Cute round arch cap above door
  const archCap = createOutlinedMesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.26, 12, 1, false, 0, Math.PI),
    goldMat,
    1.05,
    ink,
  );
  archCap.rotation.z = Math.PI / 2;
  archCap.rotation.y = Math.PI / 2;
  archCap.position.set(0, 1.72, 1.46);
  // Golden crest shield above gate
  const crest = createOutlinedMesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat, 1.08, ink);
  crest.position.set(0, 1.9, 1.66);
  crest.scale.set(0.9, 1.15, 0.55);
  group.add(gateFrame, door, archCap, crest);

  // Glossy glowing anime windows on all sides
  const winGeo = new THREE.BoxGeometry(0.52, 0.64, 0.16);
  const sideWins: Array<[number, number, number, number]> = [
    [-1.0, 1.48, 1.48, 0],
    [1.0, 1.48, 1.48, 0],
    [-1.0, 1.48, -1.48, 0],
    [1.0, 1.48, -1.48, 0],
    [-1.58, 1.48, -0.58, Math.PI / 2],
    [-1.58, 1.48, 0.58, Math.PI / 2],
    [1.58, 1.48, -0.58, Math.PI / 2],
    [1.58, 1.48, 0.58, Math.PI / 2],
  ];
  sideWins.forEach(([wx, wy, wz, ry]) => {
    const w = createOutlinedMesh(winGeo, windowGlowMat, 1.06, ink);
    w.position.set(wx, wy, wz);
    w.rotation.y = ry;
    group.add(w);
  });

  // Flared curved anime pagoda lower roof (LatheGeometry!)
  const lowerRoofGeo = createCurvedRoofGeo(2.85, 1.28, 4);
  const lowerRoof = createOutlinedMesh(lowerRoofGeo, roofMainMat, 1.045, ink);
  lowerRoof.position.y = 2.16;
  lowerRoof.scale.set(1.06, 1.0, 1.02);
  group.add(lowerRoof);

  // Chunky golden cornice trim under roof
  const lowerTrim = createOutlinedMesh(
    new THREE.BoxGeometry(3.48, 0.18, 3.3),
    goldMat,
    1.035,
    ink,
  );
  lowerTrim.position.y = 2.2;
  group.add(lowerTrim);

  // Cute hanging glowing paper lanterns on front eaves
  const lanternGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const lanterns: THREE.Mesh[] = [];
  [
    [-1.78, 1.98, 1.66],
    [1.78, 1.98, 1.66],
    [-1.78, 1.98, -1.66],
    [1.78, 1.98, -1.66],
  ].forEach(([lx, ly, lz]) => {
    const l = createOutlinedMesh(lanternGeo, lanternGlowMat, 1.08, '#4a2415');
    l.position.set(lx, ly, lz);
    l.scale.set(0.92, 1.22, 0.92);
    group.add(l);
    lanterns.push(l);
  });

  // Upper cozy sanctum tower
  const upperTower = createOutlinedMesh(
    new THREE.BoxGeometry(2.02, 1.48, 2.02),
    ivoryWallMat,
    1.04,
    ink,
  );
  upperTower.position.y = 3.55;
  group.add(upperTower);

  // Upper glossy windows
  const uWinGeo = new THREE.BoxGeometry(0.62, 0.62, 0.14);
  [
    [0, 3.62, 1.03, 0],
    [0, 3.62, -1.03, 0],
    [1.03, 3.62, 0, Math.PI / 2],
    [-1.03, 3.62, 0, Math.PI / 2],
  ].forEach(([wx, wy, wz, ry]) => {
    const uw = createOutlinedMesh(uWinGeo, windowGlowMat, 1.06, ink);
    uw.position.set(wx, wy, wz);
    uw.rotation.y = ry;
    group.add(uw);
  });

  // Playful coral-red/gold curved anime top pagoda roof for high cartoon contrast!
  const upperRoofGeo = createCurvedRoofGeo(2.02, 1.68, 4);
  const upperRoof = createOutlinedMesh(upperRoofGeo, roofAccentMat, 1.05, ink);
  upperRoof.position.y = 4.22;
  group.add(upperRoof);

  // Golden roof crown collar
  const spireRing = createOutlinedMesh(
    new THREE.CylinderGeometry(0.28, 0.42, 0.42, 8),
    goldMat,
    1.06,
    ink,
  );
  spireRing.position.y = 5.82;
  group.add(spireRing);

  // Oversized glowing cartoon Aether crystal floating above spire
  const crystal = createOutlinedMesh(
    new THREE.OctahedronGeometry(0.62, 0),
    crystalMat,
    1.09,
    '#143b5c',
  );
  crystal.position.y = 6.95;
  crystal.scale.set(0.84, 1.32, 0.84);
  group.add(crystal);

  const haloRing = createOutlinedMesh(
    new THREE.TorusGeometry(0.88, 0.08, 8, 28),
    goldMat,
    1.08,
    ink,
  );
  haloRing.position.y = 6.95;
  haloRing.rotation.x = Math.PI / 2.3;
  group.add(haloRing);

  // Fluttering royal banners flanking the entrance
  const bannerGeo = new THREE.PlaneGeometry(0.46, 0.96, 1, 4);
  const bannerL = new THREE.Mesh(bannerGeo, bannerMat);
  bannerL.position.set(-0.98, 1.9, 1.6);
  const bannerR = new THREE.Mesh(bannerGeo, bannerMat);
  bannerR.position.set(0.98, 1.9, 1.6);
  group.add(bannerL, bannerR);

  // Selection highlight ring
  const selectRingGeo = new THREE.RingGeometry(2.42, 2.78, 48);
  selectRingGeo.rotateX(-Math.PI / 2);
  const selectRingMat = new THREE.MeshBasicMaterial({
    color: '#ffe45e',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.94,
  });
  const selectRing = new THREE.Mesh(selectRingGeo, selectRingMat);
  selectRing.position.y = 0.06;
  selectRing.visible = false;
  group.add(selectRing);

  let isSelected = false;
  let pulsePhase = 0;

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData.isOutline) {
      obj.userData.buildingId = 'dawn-keep-1';
    }
  });

  function setSelected(selected: boolean) {
    isSelected = selected;
    selectRing.visible = selected;
    if (selected) pulsePhase = 0;
    else group.scale.set(1, 1, 1);
  }

  function update(elapsed: number) {
    crystal.position.y = 6.95 + Math.sin(elapsed * 2.2) * 0.18;
    crystal.rotation.y = elapsed * 1.15;
    haloRing.position.y = crystal.position.y;
    haloRing.rotation.z = elapsed * 0.85;

    bannerL.rotation.x = Math.sin(elapsed * 2.9) * 0.1;
    bannerR.rotation.x = Math.sin(elapsed * 2.9 + 0.8) * 0.1;

    lanterns.forEach((l, i) => {
      l.rotation.z = Math.sin(elapsed * 2.1 + i) * 0.08;
    });

    if (isSelected) {
      pulsePhase += 0.08;
      const bounce = 1 + Math.sin(Math.min(pulsePhase, Math.PI)) * 0.035;
      group.scale.set(bounce, 1 + (bounce - 1) * 0.6, bounce);
      selectRing.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.03);
    }
  }

  function dispose() {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !obj.userData.isOutline) {
        obj.geometry.dispose();
      }
    });
    stoneBaseMat.dispose();
    ivoryWallMat.dispose();
    roofMainMat.dispose();
    roofAccentMat.dispose();
    woodDoorMat.dispose();
    goldMat.dispose();
    bannerMat.dispose();
    windowGlowMat.dispose();
    lanternGlowMat.dispose();
    crystalMat.dispose();
    selectRingGeo.dispose();
    selectRingMat.dispose();
  }

  return { group, setSelected, update, dispose };
}
