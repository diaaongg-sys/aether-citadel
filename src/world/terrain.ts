import * as THREE from 'three';
import { GRID_SIZE, HALF_BOARD, TILE_SIZE } from '../core/constants';
import { createOutlinedMesh, createToonMaterial } from './toonMaterial';

export interface TerrainSystem {
  group: THREE.Group;
  groundHitMesh: THREE.Mesh;
  gridOverlay: THREE.LineSegments;
  hoverCursor: THREE.Mesh;
  setGridVisible: (visible: boolean) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

function createGrassBoardTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cell = size / GRID_SIZE;
  for (let z = 0; z < GRID_SIZE; z += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      const even = (x + z) % 2 === 0;
      ctx.fillStyle = even ? '#73d465' : '#65c65a';
      ctx.fillRect(x * cell, z * cell, cell + 0.5, cell + 0.5);

      // Soft painterly anime blade speckles
      if ((x * 13 + z * 7) % 5 === 0) {
        ctx.fillStyle = even ? '#84de76' : '#74cf68';
        ctx.fillRect(x * cell + cell * 0.25, z * cell + cell * 0.3, 3, 5);
        ctx.fillRect(x * cell + cell * 0.65, z * cell + cell * 0.6, 2.5, 4);
      }
    }
  }

  // Subtle decorative stone plaza ring in the exact center where Town Hall stands
  const cx = size / 2;
  const cy = size / 2;
  ctx.fillStyle = '#e8dcc1';
  ctx.fillRect(cx - cell * 2.5, cy - cell * 2.5, cell * 5, cell * 5);
  ctx.strokeStyle = '#c9b38c';
  ctx.lineWidth = 4;
  ctx.strokeRect(cx - cell * 2.5, cy - cell * 2.5, cell * 5, cell * 5);

  // Cardinal short stone walkways leading away from Dawn Keep
  ctx.fillStyle = '#e3d5b7';
  const pw = cell * 1.1;
  ctx.fillRect(cx - pw / 2, cy + cell * 2.5, pw, cell * 2.4);
  ctx.fillRect(cx - pw / 2, cy - cell * 4.9, pw, cell * 2.4);
  ctx.fillRect(cx + cell * 2.5, cy - pw / 2, cell * 2.4, pw);
  ctx.fillRect(cx - cell * 4.9, cy - pw / 2, cell * 2.4, pw);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createTerrainSystem(): TerrainSystem {
  const group = new THREE.Group();
  group.name = 'AnimeVillageTerrain';

  // Outer lush plateau grass
  const outerSize = GRID_SIZE + 8.5;
  const outerGrassGeo = new THREE.BoxGeometry(outerSize, 1.35, outerSize);
  const outerGrassMat = createToonMaterial({ color: '#53b856', bands: 3 });
  const outerGrass = createOutlinedMesh(outerGrassGeo, outerGrassMat, 1.015, '#25422e');
  outerGrass.position.y = -0.7;
  group.add(outerGrass);

  // Thick sunlit grass bevel rim around plateau edge
  const rimGeo = new THREE.BoxGeometry(outerSize + 0.5, 0.52, outerSize + 0.5);
  const rimMat = createToonMaterial({ color: '#64c95f', bands: 3 });
  const rimMesh = createOutlinedMesh(rimGeo, rimMat, 1.01, '#25422e');
  rimMesh.position.y = -0.26;
  group.add(rimMesh);

  // Floating sky-island cliff layers underneath (tucked cleanly under the grass plateau)
  const cliffTopGeo = new THREE.BoxGeometry(outerSize - 1.1, 3.2, outerSize - 1.1);
  const cliffTopMat = createToonMaterial({ color: '#c48f5f', bands: 3 });
  const cliffTop = createOutlinedMesh(cliffTopGeo, cliffTopMat, 1.015, '#3b2b26');
  cliffTop.position.y = -2.85;
  group.add(cliffTop);

  const cliffMidGeo = new THREE.CylinderGeometry(outerSize * 0.49, outerSize * 0.28, 4.8, 4);
  cliffMidGeo.rotateY(Math.PI / 4);
  const cliffMidMat = createToonMaterial({ color: '#9c6c49', bands: 3 });
  const cliffMid = createOutlinedMesh(cliffMidGeo, cliffMidMat, 1.02, '#302320');
  cliffMid.position.y = -6.5;
  group.add(cliffMid);

  const cliffTipGeo = new THREE.ConeGeometry(outerSize * 0.25, 4.2, 6);
  cliffTipGeo.rotateX(Math.PI);
  const cliffTipMat = createToonMaterial({ color: '#7a523c', bands: 3 });
  const cliffTip = createOutlinedMesh(cliffTipGeo, cliffTipMat, 1.025, '#2b1e1c');
  cliffTip.position.y = -10.6;
  group.add(cliffTip);

  // Glowing Aether core crystal hanging under the floating island
  const underCrystalGeo = new THREE.OctahedronGeometry(1.75, 0);
  const underCrystalMat = createToonMaterial({
    color: '#4de6ff',
    emissive: '#14b9e6',
    emissiveIntensity: 0.75,
  });
  const underCrystal = new THREE.Mesh(underCrystalGeo, underCrystalMat);
  underCrystal.position.y = -13.2;
  underCrystal.scale.set(0.85, 1.45, 0.85);
  group.add(underCrystal);

  // Main buildable 24x24 lawn surface
  const boardTex = createGrassBoardTexture();
  const boardGeo = new THREE.PlaneGeometry(GRID_SIZE * TILE_SIZE, GRID_SIZE * TILE_SIZE);
  boardGeo.rotateX(-Math.PI / 2);
  const boardMat = createToonMaterial({
    color: '#ffffff',
    map: boardTex,
    bands: 3,
  });
  const groundHitMesh = new THREE.Mesh(boardGeo, boardMat);
  groundHitMesh.receiveShadow = true;
  groundHitMesh.position.y = 0.015;
  groundHitMesh.name = 'BuildableGridSurface';
  group.add(groundHitMesh);

  // Soft golden-wood border frame delineating the 24x24 buildable village area
  const borderMat = createToonMaterial({ color: '#d9c698', bands: 3 });
  const bThick = 0.24;
  const bLen = GRID_SIZE * TILE_SIZE + bThick * 2;
  const northSouthGeo = new THREE.BoxGeometry(bLen, 0.08, bThick);
  const eastWestGeo = new THREE.BoxGeometry(bThick, 0.08, GRID_SIZE * TILE_SIZE);

  const bNorth = new THREE.Mesh(northSouthGeo, borderMat);
  bNorth.position.set(0, 0.04, -HALF_BOARD - bThick / 2);
  bNorth.receiveShadow = true;
  const bSouth = bNorth.clone();
  bSouth.position.z = HALF_BOARD + bThick / 2;
  const bWest = new THREE.Mesh(eastWestGeo, borderMat);
  bWest.position.set(-HALF_BOARD - bThick / 2, 0.04, 0);
  bWest.receiveShadow = true;
  const bEast = bWest.clone();
  bEast.position.x = HALF_BOARD + bThick / 2;
  group.add(bNorth, bSouth, bWest, bEast);

  // Crisp toggleable construction grid overlay
  const gridPoints: number[] = [];
  for (let i = 0; i <= GRID_SIZE; i += 1) {
    const p = -HALF_BOARD + i * TILE_SIZE;
    gridPoints.push(p, 0.032, -HALF_BOARD, p, 0.032, HALF_BOARD);
    gridPoints.push(-HALF_BOARD, 0.032, p, HALF_BOARD, 0.032, p);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPoints, 3));
  const gridMat = new THREE.LineBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.28,
  });
  const gridOverlay = new THREE.LineSegments(gridGeo, gridMat);
  gridOverlay.visible = true;
  group.add(gridOverlay);

  // Hover tile cursor (shows exact snapped tile when moving pointer across grid)
  const cursorGeo = new THREE.PlaneGeometry(TILE_SIZE * 0.96, TILE_SIZE * 0.96);
  cursorGeo.rotateX(-Math.PI / 2);
  const cursorMat = new THREE.MeshBasicMaterial({
    color: '#fff6b0',
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const hoverCursor = new THREE.Mesh(cursorGeo, cursorMat);
  hoverCursor.position.y = 0.048;
  hoverCursor.visible = false;
  group.add(hoverCursor);

  // Decorative waterfall streaming from the south-east plateau edge into the sky
  const waterGeo = new THREE.BoxGeometry(2.6, 0.14, 4.1);
  const waterMat = createToonMaterial({
    color: '#46c7ff',
    emissive: '#1e9ce0',
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.88,
  });
  const streamTop = new THREE.Mesh(waterGeo, waterMat);
  streamTop.position.set(HALF_BOARD + 2.2, 0.02, 5.2);
  streamTop.rotation.y = Math.PI / 2;
  group.add(streamTop);

  const fallGeo = new THREE.BoxGeometry(2.5, 11.5, 0.35);
  const fallMesh = new THREE.Mesh(fallGeo, waterMat);
  fallMesh.position.set(HALF_BOARD + 4.35, -5.8, 5.2);
  fallMesh.rotation.y = Math.PI / 2;
  group.add(fallMesh);

  // Distant floating mini-islands for Anime fantasy depth
  const miniIslands: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const miniSeeds = [
    { x: -34, y: 1.5, z: -26, s: 1.15 },
    { x: 38, y: 4.5, z: -30, s: 1.35 },
    { x: -38, y: -2.0, z: 24, s: 0.9 },
    { x: 34, y: -3.5, z: 28, s: 0.85 },
  ];
  const miniTopGeo = new THREE.CylinderGeometry(3.4, 2.8, 1.1, 7);
  const miniRockGeo = new THREE.ConeGeometry(2.6, 5.2, 6);
  miniRockGeo.rotateX(Math.PI);
  const miniTreeTrunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.2, 6);
  const miniTreeTopGeo = new THREE.DodecahedronGeometry(1.15, 0);
  const miniTrunkMat = createToonMaterial({ color: '#785038' });
  const miniSakuraMat = createToonMaterial({ color: '#ff9ec4' });
  const miniEmeraldMat = createToonMaterial({ color: '#45b85c' });

  miniSeeds.forEach((s, idx) => {
    const g = new THREE.Group();
    const top = createOutlinedMesh(miniTopGeo, outerGrassMat, 1.03, '#25422e');
    const rock = createOutlinedMesh(miniRockGeo, cliffTopMat, 1.03, '#3b2b26');
    rock.position.y = -3.0;
    g.add(top, rock);

    const trunk = createOutlinedMesh(miniTreeTrunkGeo, miniTrunkMat, 1.04);
    trunk.position.set(0.6, 1.1, -0.3);
    const canopy = createOutlinedMesh(
      miniTreeTopGeo,
      idx % 2 === 0 ? miniSakuraMat : miniEmeraldMat,
      1.04,
      '#243347',
    );
    canopy.position.set(0.6, 2.35, -0.3);
    g.add(trunk, canopy);

    g.scale.setScalar(s.s);
    g.position.set(s.x, s.y, s.z);
    group.add(g);
    miniIslands.push({ group: g, baseY: s.y, phase: idx * 1.6 });
  });

  function setGridVisible(visible: boolean) {
    gridOverlay.visible = visible;
  }

  function update(elapsed: number) {
    underCrystal.rotation.y = elapsed * 0.7;
    for (const mi of miniIslands) {
      mi.group.position.y = mi.baseY + Math.sin(elapsed * 0.65 + mi.phase) * 0.65;
    }
  }

  function dispose() {
    boardTex.dispose();
    outerGrassGeo.dispose();
    outerGrassMat.dispose();
    rimGeo.dispose();
    rimMat.dispose();
    cliffTopGeo.dispose();
    cliffTopMat.dispose();
    cliffMidGeo.dispose();
    cliffMidMat.dispose();
    cliffTipGeo.dispose();
    cliffTipMat.dispose();
    underCrystalGeo.dispose();
    underCrystalMat.dispose();
    boardGeo.dispose();
    boardMat.dispose();
    borderMat.dispose();
    northSouthGeo.dispose();
    eastWestGeo.dispose();
    gridGeo.dispose();
    gridMat.dispose();
    cursorGeo.dispose();
    cursorMat.dispose();
    waterGeo.dispose();
    waterMat.dispose();
    fallGeo.dispose();
    miniTopGeo.dispose();
    miniRockGeo.dispose();
    miniTreeTrunkGeo.dispose();
    miniTreeTopGeo.dispose();
    miniTrunkMat.dispose();
    miniSakuraMat.dispose();
    miniEmeraldMat.dispose();
  }

  return {
    group,
    groundHitMesh,
    gridOverlay,
    hoverCursor,
    setGridVisible,
    update,
    dispose,
  };
}
