import * as THREE from 'three';
import { createOutlinedMesh, createToonMaterial } from '../toonMaterial';

export interface TownHallModel {
  group: THREE.Group;
  setSelected: (selected: boolean) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

/**
 * Builds the original centerpiece Town Hall ("قاعة الفجر" / Dawn Keep)
 * in a crisp Anime 3D fantasy style (ivory walls, curved teal-cobalt roofs,
 * gold crests, fluttering banners, glowing Aether crystal).
 */
export function createDawnKeep(): TownHallModel {
  const group = new THREE.Group();
  group.name = 'DawnKeepTownHall';
  group.userData.buildingId = 'dawn-keep-1';

  const stoneBaseMat = createToonMaterial({ color: '#d7cdb8' });
  const stoneTrimMat = createToonMaterial({ color: '#9ea8bd' });
  const ivoryWallMat = createToonMaterial({ color: '#fff7ea' });
  const roofMainMat = createToonMaterial({ color: '#1f7ba8' });
  const roofAccentMat = createToonMaterial({ color: '#2ea0cc' });
  const woodDoorMat = createToonMaterial({ color: '#7c4c2f' });
  const goldMat = createToonMaterial({
    color: '#f7c143',
    emissive: '#9c6800',
    emissiveIntensity: 0.14,
  });
  const bannerMat = createToonMaterial({
    color: '#e64d6d',
    side: THREE.DoubleSide,
  });
  const windowGlowMat = createToonMaterial({
    color: '#fff2a6',
    emissive: '#ffbb33',
    emissiveIntensity: 0.72,
  });
  const crystalMat = createToonMaterial({
    color: '#63ebff',
    emissive: '#10b4e8',
    emissiveIntensity: 0.85,
  });

  // Ground foundation podium (fits neatly inside 4x4 grid footprint)
  const podiumGeo = new THREE.BoxGeometry(3.85, 0.42, 3.85);
  const podium = createOutlinedMesh(podiumGeo, stoneBaseMat, 1.02, '#2d3545');
  podium.position.y = 0.21;
  group.add(podium);

  // Corner stone buttresses on podium
  const buttressGeo = new THREE.BoxGeometry(0.55, 0.56, 0.55);
  [
    [-1.72, -1.72],
    [1.72, -1.72],
    [-1.72, 1.72],
    [1.72, 1.72],
  ].forEach(([bx, bz]) => {
    const b = createOutlinedMesh(buttressGeo, stoneTrimMat, 1.03, '#252e40');
    b.position.set(bx, 0.28, bz);
    group.add(b);
  });

  // Front entrance stairs facing +Z
  const step1 = createOutlinedMesh(new THREE.BoxGeometry(1.5, 0.18, 0.5), stoneTrimMat, 1.03);
  step1.position.set(0, 0.09, 2.08);
  const step2 = createOutlinedMesh(new THREE.BoxGeometry(1.3, 0.34, 0.36), stoneTrimMat, 1.03);
  step2.position.set(0, 0.17, 1.86);
  group.add(step1, step2);

  // Lower main keep hall
  const lowerHallGeo = new THREE.BoxGeometry(3.05, 1.65, 2.85);
  const lowerHall = createOutlinedMesh(lowerHallGeo, ivoryWallMat, 1.025, '#2b3347');
  lowerHall.position.y = 1.24;
  group.add(lowerHall);

  // Corner ivory pillars with gold capitals
  const pillarGeo = new THREE.CylinderGeometry(0.2, 0.24, 1.75, 8);
  const capGeo = new THREE.BoxGeometry(0.52, 0.16, 0.52);
  [
    [-1.52, -1.42],
    [1.52, -1.42],
    [-1.52, 1.42],
    [1.52, 1.42],
  ].forEach(([px, pz]) => {
    const p = createOutlinedMesh(pillarGeo, stoneTrimMat, 1.04, '#242d40');
    p.position.set(px, 1.28, pz);
    const c = createOutlinedMesh(capGeo, goldMat, 1.04, '#3d2f18');
    c.position.set(px, 2.15, pz);
    group.add(p, c);
  });

  // Grand arched wooden gate with gold frame
  const gateFrame = createOutlinedMesh(
    new THREE.BoxGeometry(1.25, 1.32, 0.22),
    goldMat,
    1.03,
    '#3d2f18',
  );
  gateFrame.position.set(0, 1.06, 1.42);
  const door = createOutlinedMesh(
    new THREE.BoxGeometry(0.95, 1.15, 0.24),
    woodDoorMat,
    1.03,
    '#291c18',
  );
  door.position.set(0, 0.99, 1.45);
  group.add(gateFrame, door);

  // Warm glowing side & back windows
  const winGeo = new THREE.BoxGeometry(0.42, 0.62, 0.14);
  const sideWins: Array<[number, number, number, number]> = [
    [-0.95, 1.42, 1.44, 0],
    [0.95, 1.42, 1.44, 0],
    [-0.95, 1.42, -1.44, 0],
    [0.95, 1.42, -1.44, 0],
    [-1.54, 1.42, -0.55, Math.PI / 2],
    [-1.54, 1.42, 0.55, Math.PI / 2],
    [1.54, 1.42, -0.55, Math.PI / 2],
    [1.54, 1.42, 0.55, Math.PI / 2],
  ];
  sideWins.forEach(([wx, wy, wz, ry]) => {
    const w = createOutlinedMesh(winGeo, windowGlowMat, 1.05, '#3d2f1d');
    w.position.set(wx, wy, wz);
    w.rotation.y = ry;
    group.add(w);
  });

  // Lower flared anime pagoda roof
  const lowerRoofGeo = new THREE.ConeGeometry(2.95, 1.12, 4);
  lowerRoofGeo.rotateY(Math.PI / 4);
  const lowerRoof = createOutlinedMesh(lowerRoofGeo, roofMainMat, 1.03, '#13283d');
  lowerRoof.position.y = 2.66;
  lowerRoof.scale.set(1.06, 0.95, 1.02);
  group.add(lowerRoof);

  // Golden roof trim ridge
  const lowerTrimGeo = new THREE.BoxGeometry(3.38, 0.15, 3.22);
  const lowerTrim = createOutlinedMesh(lowerTrimGeo, goldMat, 1.025, '#3d2f18');
  lowerTrim.position.y = 2.18;
  group.add(lowerTrim);

  // Upper sanctum tower
  const upperTowerGeo = new THREE.BoxGeometry(1.95, 1.45, 1.95);
  const upperTower = createOutlinedMesh(upperTowerGeo, ivoryWallMat, 1.03, '#2b3347');
  upperTower.position.y = 3.5;
  group.add(upperTower);

  // Upper glowing balcony windows
  const uWinGeo = new THREE.BoxGeometry(0.55, 0.58, 0.12);
  [
    [0, 3.58, 0.99, 0],
    [0, 3.58, -0.99, 0],
    [0.99, 3.58, 0, Math.PI / 2],
    [-0.99, 3.58, 0, Math.PI / 2],
  ].forEach(([wx, wy, wz, ry]) => {
    const uw = createOutlinedMesh(uWinGeo, windowGlowMat, 1.05, '#3d2f1d');
    uw.position.set(wx, wy, wz);
    uw.rotation.y = ry;
    group.add(uw);
  });

  // Upper curved anime spire roof
  const upperRoofGeo = new THREE.ConeGeometry(2.05, 1.42, 4);
  upperRoofGeo.rotateY(Math.PI / 4);
  const upperRoof = createOutlinedMesh(upperRoofGeo, roofAccentMat, 1.035, '#13283d');
  upperRoof.position.y = 4.92;
  group.add(upperRoof);

  // Golden roof spire ring
  const spireRing = createOutlinedMesh(
    new THREE.CylinderGeometry(0.24, 0.36, 0.36, 8),
    goldMat,
    1.04,
    '#3d2f18',
  );
  spireRing.position.y = 5.65;
  group.add(spireRing);

  // Floating Aether crystal above Dawn Keep (iconic animated landmark!)
  const crystal = createOutlinedMesh(
    new THREE.OctahedronGeometry(0.52, 0),
    crystalMat,
    1.08,
    '#144d6b',
  );
  crystal.position.y = 6.6;
  crystal.scale.set(0.82, 1.38, 0.82);
  group.add(crystal);

  // Orbiting miniature golden halo ring around crystal
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.055, 8, 28),
    goldMat,
  );
  haloRing.position.y = 6.6;
  haloRing.rotation.x = Math.PI / 2.3;
  group.add(haloRing);

  // Two fluttering royal crimson banners flanking the gate
  const bannerGeo = new THREE.PlaneGeometry(0.42, 0.92, 1, 4);
  const bannerL = new THREE.Mesh(bannerGeo, bannerMat);
  bannerL.position.set(-0.92, 1.85, 1.56);
  const bannerR = new THREE.Mesh(bannerGeo, bannerMat);
  bannerR.position.set(0.92, 1.85, 1.56);
  group.add(bannerL, bannerR);

  // Selection highlight ring around base (visible when player clicks Dawn Keep)
  const selectRingGeo = new THREE.RingGeometry(2.38, 2.74, 48);
  selectRingGeo.rotateX(-Math.PI / 2);
  const selectRingMat = new THREE.MeshBasicMaterial({
    color: '#ffe45e',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  const selectRing = new THREE.Mesh(selectRingGeo, selectRingMat);
  selectRing.position.y = 0.06;
  selectRing.visible = false;
  group.add(selectRing);

  // Soft selection bounce state
  let isSelected = false;
  let pulsePhase = 0;

  // Tag all meshes so raycasting anywhere on the Keep selects it cleanly
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData.isOutline) {
      obj.userData.buildingId = 'dawn-keep-1';
    }
  });

  function setSelected(selected: boolean) {
    isSelected = selected;
    selectRing.visible = selected;
    if (selected) {
      pulsePhase = 0;
    } else {
      group.scale.set(1, 1, 1);
    }
  }

  function update(elapsed: number) {
    crystal.position.y = 6.6 + Math.sin(elapsed * 2.1) * 0.16;
    crystal.rotation.y = elapsed * 1.1;
    haloRing.position.y = crystal.position.y;
    haloRing.rotation.z = elapsed * 0.8;

    // Gentle wind sway on banners
    bannerL.rotation.x = Math.sin(elapsed * 2.8) * 0.09;
    bannerR.rotation.x = Math.sin(elapsed * 2.8 + 0.8) * 0.09;

    if (isSelected) {
      pulsePhase += 0.08;
      const bounce = 1 + Math.sin(Math.min(pulsePhase, Math.PI)) * 0.035;
      group.scale.set(bounce, 1 + (bounce - 1) * 0.6, bounce);
      const rScale = 1 + Math.sin(elapsed * 4.5) * 0.03;
      selectRing.scale.setScalar(rScale);
    }
  }

  function dispose() {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !obj.userData.isOutline) {
        obj.geometry.dispose();
      }
    });
    stoneBaseMat.dispose();
    stoneTrimMat.dispose();
    ivoryWallMat.dispose();
    roofMainMat.dispose();
    roofAccentMat.dispose();
    woodDoorMat.dispose();
    goldMat.dispose();
    bannerMat.dispose();
    windowGlowMat.dispose();
    crystalMat.dispose();
    selectRingGeo.dispose();
    selectRingMat.dispose();
  }

  return { group, setSelected, update, dispose };
}
