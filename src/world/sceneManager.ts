import * as THREE from 'three';
import {
  BUILDING_DEFS,
  getDefenseDamage,
  isAreaOccupied,
} from '../core/buildings';
import { audioEngine } from '../core/audioEngine';
import { GRID_SIZE, HALF_BOARD, TILE_SIZE } from '../core/constants';
import type {
  BuildingType,
  CameraPreset,
  GridPos,
  LightingMood,
  PlacedBuilding,
  RaidHudState,
} from '../core/types';
import {
  createBuildingView,
  createGhostPreview,
  type BuildingView,
} from './buildings/factory';
import { createCameraController } from './cameraController';
import { createDecorations } from './decorations';
import {
  createEnemyMesh,
  createProjectileMesh,
  type EnemyEntity,
  type ExplosionParticle,
  type ProjectileEntity,
} from './raidEntities';
import { createSkySystem } from './skyDome';
import { createTerrainSystem } from './terrain';

export interface SceneCallbacks {
  onSelectBuilding: (buildingId: string | null) => void;
  onCollectBuilding: (buildingId: string) => void;
  onHoverTile: (tile: GridPos | null) => void;
  onPlaceAt: (type: BuildingType, x: number, z: number) => void;
  onMoveAt: (buildingId: string, x: number, z: number) => void;
  onRaidUpdate: (state: RaidHudState) => void;
}

function gridToWorldCenter(x: number, z: number, w: number, d: number): { x: number; z: number } {
  return {
    x: -HALF_BOARD + (x + w / 2) * TILE_SIZE,
    z: -HALF_BOARD + (z + d / 2) * TILE_SIZE,
  };
}

export class SceneManager {
  private readonly container: HTMLElement;
  private readonly callbacks: SceneCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly cameraRig: ReturnType<typeof createCameraController>;
  private readonly sky: ReturnType<typeof createSkySystem>;
  private readonly terrain: ReturnType<typeof createTerrainSystem>;
  private readonly decorations: ReturnType<typeof createDecorations>;
  private readonly buildingsGroup = new THREE.Group();
  private readonly combatGroup = new THREE.Group();

  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;

  private readonly buildingViews = new Map<string, BuildingView>();
  private buildingsData: PlacedBuilding[] = [];
  private selectedBuildingId: string | null = null;
  private goldFillRatio = 0.5;
  private elixirFillRatio = 0.5;

  // Placement & move preview
  private placementType: BuildingType | null = null;
  private movingBuildingId: string | null = null;
  private ghost: ReturnType<typeof createGhostPreview> | null = null;
  private lastHoverTile: GridPos | null = null;

  // Combat / Defense test simulation
  private raidActive = false;
  private raidWave = 1;
  private raidTotalEnemies = 0;
  private raidResult: 'victory' | 'defeat' | null = null;
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private particles: ExplosionParticle[] = [];
  private shockwaves: Array<{ mesh: THREE.Mesh; life: number; maxLife: number; targetScale: number }> = [];
  private readonly sharedBurstGeo = new THREE.OctahedronGeometry(0.16, 0);
  private readonly sharedRingGeo = new THREE.RingGeometry(0.45, 0.72, 24);
  private readonly sharedBurstMats = new Map<string, THREE.MeshBasicMaterial>();
  private towerCooldowns = new Map<string, number>();
  private raidHpMap = new Map<string, number>();
  private nextEnemyId = 1;
  private raidUiTimer = 0;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private rafId: number | null = null;
  private lastTime = performance.now();
  private elapsed = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialMood: LightingMood,
    callbacks: SceneCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#c8ecff', 58, 150);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 320);
    this.cameraRig = createCameraController(this.camera, this.renderer.domElement);

    this.hemiLight = new THREE.HemisphereLight('#c8ecff', '#579c4c', 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff8df', 1.65);
    this.sunLight.position.set(22, 28, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 90;
    const s = 21;
    this.sunLight.shadow.camera.left = -s;
    this.sunLight.shadow.camera.right = s;
    this.sunLight.shadow.camera.top = s;
    this.sunLight.shadow.camera.bottom = -s;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight('#7ad6ff', 0.45);
    this.rimLight.position.set(-18, 10, -20);
    this.scene.add(this.rimLight);

    this.sky = createSkySystem(initialMood);
    this.scene.add(this.sky.group);

    this.terrain = createTerrainSystem();
    this.scene.add(this.terrain.group);

    this.decorations = createDecorations();
    this.scene.add(this.decorations.group);

    this.buildingsGroup.name = 'VillageBuildings';
    this.scene.add(this.buildingsGroup);

    this.combatGroup.name = 'DefenseCombatLayer';
    this.scene.add(this.combatGroup);

    this.setMood(initialMood);

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);

    this.animate();
  }

  public syncBuildings(
    buildings: PlacedBuilding[],
    goldFillRatio: number,
    elixirFillRatio: number,
  ): void {
    this.buildingsData = buildings;
    this.goldFillRatio = goldFillRatio;
    this.elixirFillRatio = elixirFillRatio;

    const aliveIds = new Set(buildings.map((b) => b.id));
    for (const [id, view] of this.buildingViews.entries()) {
      if (!aliveIds.has(id)) {
        this.buildingsGroup.remove(view.group);
        view.dispose();
        this.buildingViews.delete(id);
      }
    }

    const now = Date.now();
    for (const b of buildings) {
      const def = BUILDING_DEFS[b.type];
      let view = this.buildingViews.get(b.id);
      if (!view) {
        view = createBuildingView(b.id, b.type, b.level);
        this.buildingViews.set(b.id, view);
        this.buildingsGroup.add(view.group);
      }

      const wc = gridToWorldCenter(b.x, b.z, def.footprint.w, def.footprint.d);
      view.group.position.set(wc.x, 0, wc.z);
      if (view.level !== b.level) {
        view.setLevel(b.level);
      }
      view.setSelected(b.id === this.selectedBuildingId);
      view.setUpgrading(b.upgradeEndsAt !== null && b.upgradeEndsAt > now);

      if (b.type === 'gold_mine' || b.type === 'elixir_collector') {
        const cap = (def.collectCap ?? 600) + (b.level - 1) * (def.collectCapPerLevel ?? 350);
        const ratio = Math.min(1, b.storedAmount / Math.max(1, cap));
        view.setFillRatio(ratio);
        view.setCollectReady(b.storedAmount >= 15 && !b.upgradeEndsAt && !this.raidActive);
      } else if (b.type === 'gold_storage') {
        view.setFillRatio(this.goldFillRatio);
      } else if (b.type === 'elixir_storage') {
        view.setFillRatio(this.elixirFillRatio);
      }

      if (this.raidActive) {
        const hp = this.raidHpMap.get(b.id) ?? b.maxHp;
        view.group.visible = hp > 0;
        view.setHpRatio(hp / b.maxHp, hp > 0 && hp < b.maxHp);
      } else {
        view.group.visible = true;
        view.setHpRatio(1, false);
      }
    }

    this.updateWallConnections();
  }

  private updateWallConnections(): void {
    const wallCoords = new Set<string>();
    for (const b of this.buildingsData) {
      if (b.type === 'wall') {
        const hp = this.raidActive ? (this.raidHpMap.get(b.id) ?? b.maxHp) : b.maxHp;
        if (hp > 0) {
          wallCoords.add(`${b.x},${b.z}`);
        }
      }
    }
    for (const b of this.buildingsData) {
      if (b.type !== 'wall') continue;
      const view = this.buildingViews.get(b.id);
      if (!view) continue;
      view.setWallNeighbors({
        north: wallCoords.has(`${b.x},${b.z - 1}`),
        south: wallCoords.has(`${b.x},${b.z + 1}`),
        east: wallCoords.has(`${b.x + 1},${b.z}`),
        west: wallCoords.has(`${b.x - 1},${b.z}`),
      });
    }
  }

  public setPlacementMode(type: BuildingType | null): void {
    this.placementType = type;
    if (type) {
      this.movingBuildingId = null;
      this.setGhost(type);
      this.terrain.setGridVisible(true);
    } else if (!this.movingBuildingId) {
      this.clearGhost();
    }
  }

  public setMoveMode(buildingId: string | null): void {
    this.movingBuildingId = buildingId;
    if (buildingId) {
      const b = this.buildingsData.find((item) => item.id === buildingId);
      if (b) {
        this.placementType = null;
        this.setGhost(b.type);
        this.terrain.setGridVisible(true);
      }
    } else if (!this.placementType) {
      this.clearGhost();
    }
  }

  private setGhost(type: BuildingType): void {
    this.clearGhost();
    this.ghost = createGhostPreview(type);
    this.ghost.group.visible = false;
    this.scene.add(this.ghost.group);
    if (this.lastHoverTile) {
      this.updateGhostAt(this.lastHoverTile);
    }
  }

  private clearGhost(): void {
    if (this.ghost) {
      this.scene.remove(this.ghost.group);
      this.ghost.dispose();
      this.ghost = null;
    }
  }

  private updateGhostAt(tile: GridPos): void {
    if (!this.ghost) return;
    const type =
      this.placementType ??
      (this.movingBuildingId
        ? this.buildingsData.find((b) => b.id === this.movingBuildingId)?.type ?? null
        : null);
    if (!type) return;

    const def = BUILDING_DEFS[type];
    const gx = Math.max(0, Math.min(GRID_SIZE - def.footprint.w, tile.x - Math.floor((def.footprint.w - 1) / 2)));
    const gz = Math.max(0, Math.min(GRID_SIZE - def.footprint.d, tile.z - Math.floor((def.footprint.d - 1) / 2)));
    const wc = gridToWorldCenter(gx, gz, def.footprint.w, def.footprint.d);
    this.ghost.group.position.set(wc.x, 0, wc.z);
    this.ghost.group.visible = true;

    const blocked = isAreaOccupied(
      this.buildingsData,
      gx,
      gz,
      def.footprint.w,
      def.footprint.d,
      GRID_SIZE,
      this.movingBuildingId ?? undefined,
    );
    this.ghost.setValid(!blocked);
  }

  public spawnCollectSparkles(buildingId: string, kind: 'gold' | 'elixir'): void {
    const view = this.buildingViews.get(buildingId);
    if (!view) return;
    const origin = view.group.position.clone().add(new THREE.Vector3(0, 1.9, 0));
    const color = kind === 'gold' ? '#ffd43b' : '#df5eff';
    this.spawnBurst(origin, color, 8, 3.6);
  }

  public startDefenseRaid(wave = 1): void {
    this.clearCombatEntities();
    this.setPlacementMode(null);
    this.setMoveMode(null);
    this.setSelectedBuilding(null);

    this.raidActive = true;
    this.raidWave = wave;
    this.raidResult = null;
    this.towerCooldowns.clear();
    this.raidHpMap.clear();
    for (const b of this.buildingsData) {
      this.raidHpMap.set(b.id, b.maxHp);
      const view = this.buildingViews.get(b.id);
      if (view) {
        view.group.visible = true;
        view.setCollectReady(false);
        view.setHpRatio(1, false);
      }
    }
    this.updateWallConnections();

    const slimeCount = 5 + wave * 2;
    const raiderCount = 2 + wave;
    const total = slimeCount + raiderCount;
    this.raidTotalEnemies = total;

    for (let i = 0; i < total; i += 1) {
      const kind: 'slime' | 'raider' = i < slimeCount ? 'slime' : 'raider';
      const angle = (i / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const dist = HALF_BOARD - 0.6;
      const pos = new THREE.Vector3(
        Math.cos(angle) * dist,
        0,
        Math.sin(angle) * dist,
      );
      const { mesh, hpGroup, hpFill } = createEnemyMesh(kind);
      mesh.position.copy(pos);
      this.combatGroup.add(mesh);

      const maxHp = kind === 'slime' ? 140 + wave * 35 : 320 + wave * 75;
      this.enemies.push({
        id: this.nextEnemyId++,
        kind,
        mesh,
        hpGroup,
        hpFill,
        pos,
        hp: maxHp,
        maxHp,
        speed: kind === 'slime' ? 1.75 : 1.25,
        damage: kind === 'slime' ? 22 + wave * 5 : 44 + wave * 9,
        attackCooldown: 0.4 + Math.random() * 0.4,
        hopPhase: Math.random() * Math.PI * 2,
      });
    }

    audioEngine.playSfx('train');
    this.emitRaidState();
  }

  public stopDefenseRaid(): void {
    this.clearCombatEntities();
    this.raidActive = false;
    this.raidResult = null;
    this.raidHpMap.clear();
    for (const b of this.buildingsData) {
      const view = this.buildingViews.get(b.id);
      if (view) {
        view.group.visible = true;
        view.setHpRatio(1, false);
      }
    }
    this.updateWallConnections();
    this.emitRaidState();
  }

  private clearCombatEntities(): void {
    for (const e of this.enemies) {
      this.combatGroup.remove(e.mesh);
    }
    this.enemies = [];
    for (const p of this.projectiles) {
      this.combatGroup.remove(p.mesh);
      p.mesh.geometry.dispose();
    }
    this.projectiles = [];
  }

  private emitRaidState(): void {
    const th = this.buildingsData.find((b) => b.type === 'town_hall');
    const thMax = th?.maxHp ?? 1500;
    const thHp = th ? (this.raidHpMap.get(th.id) ?? thMax) : 0;
    const rewardGold = this.raidResult === 'victory' ? 350 + this.raidWave * 150 : 0;
    const rewardElixir = this.raidResult === 'victory' ? 300 + this.raidWave * 120 : 0;

    this.callbacks.onRaidUpdate({
      active: this.raidActive,
      wave: this.raidWave,
      enemiesRemaining: this.enemies.length,
      enemiesTotal: this.raidTotalEnemies,
      townHallHp: Math.max(0, Math.round(thHp)),
      townHallMaxHp: thMax,
      result: this.raidResult,
      rewardGold,
      rewardElixir,
    });
  }

  private getBurstMat(colorHex: string): THREE.MeshBasicMaterial {
    const existing = this.sharedBurstMats.get(colorHex);
    if (existing) return existing;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 1 });
    this.sharedBurstMats.set(colorHex, mat);
    return mat;
  }

  private spawnBurst(origin: THREE.Vector3, colorHex: string, count: number, speed = 4.5): void {
    const mat = this.getBurstMat(colorHex);
    for (let i = 0; i < count; i += 1) {
      const m = new THREE.Mesh(this.sharedBurstGeo, mat);
      m.position.copy(origin);
      this.combatGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed * 2,
          2 + Math.random() * speed,
          (Math.random() - 0.5) * speed * 2,
        ),
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
      });
    }
  }

  private spawnShockwave(pos: THREE.Vector3, colorHex: string, targetScale: number): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.sharedRingGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.16, pos.z);
    ring.scale.setScalar(0.35);
    this.combatGroup.add(ring);
    this.shockwaves.push({ mesh: ring, life: 0, maxLife: 0.34, targetScale });
  }

  private updateCombat(dt: number): void {
    if (!this.raidActive || this.raidResult !== null) return;

    // 1. Update enemy movement & melee attacks on buildings
    for (const enemy of this.enemies) {
      enemy.hopPhase += dt * (enemy.kind === 'slime' ? 8 : 6);
      enemy.hpGroup.lookAt(this.camera.position);

      let nearest: PlacedBuilding | null = null;
      let nearestDist = Infinity;
      let nearestPos = new THREE.Vector3();

      for (const b of this.buildingsData) {
        const hp = this.raidHpMap.get(b.id) ?? 0;
        if (hp <= 0) continue;
        const def = BUILDING_DEFS[b.type];
        const wc = gridToWorldCenter(b.x, b.z, def.footprint.w, def.footprint.d);
        const bp = new THREE.Vector3(wc.x, 0, wc.z);
        const dist = enemy.pos.distanceTo(bp) - Math.max(def.footprint.w, def.footprint.d) * 0.45;
        if (dist < nearestDist) {
          nearestDist = dist;
          nearest = b;
          nearestPos = bp;
        }
      }

      if (!nearest) break;

      const dir = nearestPos.clone().sub(enemy.pos);
      dir.y = 0;
      if (dir.lengthSq() > 0.001) {
        enemy.mesh.rotation.y = Math.atan2(dir.x, dir.z);
      }

      if (nearestDist > 0.65) {
        dir.normalize();
        enemy.pos.addScaledVector(dir, enemy.speed * dt);
        enemy.mesh.position.set(
          enemy.pos.x,
          Math.abs(Math.sin(enemy.hopPhase)) * (enemy.kind === 'slime' ? 0.26 : 0.1),
          enemy.pos.z,
        );
      } else {
        enemy.mesh.position.set(enemy.pos.x, 0, enemy.pos.z);
        enemy.attackCooldown -= dt;
        if (enemy.attackCooldown <= 0) {
          enemy.attackCooldown = 1.05;
          const prevHp = this.raidHpMap.get(nearest.id) ?? nearest.maxHp;
          const nextHp = Math.max(0, prevHp - enemy.damage);
          this.raidHpMap.set(nearest.id, nextHp);
          const view = this.buildingViews.get(nearest.id);
          if (view) {
            view.setHpRatio(nextHp / nearest.maxHp, true);
          }
          if (nextHp <= 0) {
            audioEngine.playSfx('destroy');
            this.spawnBurst(nearestPos.clone().add(new THREE.Vector3(0, 1.1, 0)), '#ffd166', 14, 5.5);
            if (view) view.group.visible = false;
            if (nearest.type === 'wall') this.updateWallConnections();
            if (nearest.type === 'town_hall') {
              this.raidResult = 'defeat';
              audioEngine.playSfx('defeat');
              this.emitRaidState();
              return;
            }
          } else {
            audioEngine.playSfx('hit');
            this.spawnBurst(nearestPos.clone().add(new THREE.Vector3(0, 0.8, 0)), '#ff8787', 3, 2.5);
          }
        }
      }
    }

    // 2. Active Defensive Buildings aim & fire automatically
    const now = Date.now();
    for (const b of this.buildingsData) {
      if (b.type !== 'archer_tower' && b.type !== 'cannon' && b.type !== 'mage_tower') continue;
      if (b.upgradeEndsAt && b.upgradeEndsAt > now) continue;
      const bHp = this.raidHpMap.get(b.id) ?? 0;
      if (bHp <= 0) continue;

      const def = BUILDING_DEFS[b.type];
      const range = def.range ?? 7;
      const cd = (this.towerCooldowns.get(b.id) ?? 0) - dt;
      this.towerCooldowns.set(b.id, cd);

      const wc = gridToWorldCenter(b.x, b.z, def.footprint.w, def.footprint.d);
      const towerPos = new THREE.Vector3(wc.x, 0, wc.z);

      let target: EnemyEntity | null = null;
      let bestDist = range;
      for (const e of this.enemies) {
        const d = towerPos.distanceTo(e.pos);
        if (d <= bestDist) {
          bestDist = d;
          target = e;
        }
      }

      const view = this.buildingViews.get(b.id);
      if (target && view?.turretHead) {
        const angle = Math.atan2(target.pos.x - towerPos.x, target.pos.z - towerPos.z);
        view.turretHead.rotation.y = angle;
      }

      if (target && cd <= 0) {
        this.towerCooldowns.set(b.id, 1 / (def.fireRate ?? 1));
        view?.triggerFireAnim();

        const projKind: ProjectileEntity['kind'] =
          b.type === 'archer_tower' ? 'arrow' : b.type === 'cannon' ? 'cannon' : 'magic';
        const startY = b.type === 'archer_tower' ? 3.05 : b.type === 'mage_tower' ? 3.4 : 1.15;
        const start = new THREE.Vector3(towerPos.x, startY, towerPos.z);
        const mesh = createProjectileMesh(projKind);
        mesh.position.copy(start);
        this.combatGroup.add(mesh);

        this.projectiles.push({
          kind: projKind,
          mesh,
          start,
          pos: start.clone(),
          targetPos: target.pos.clone().add(new THREE.Vector3(0, 0.55, 0)),
          targetEnemyId: target.id,
          progress: 0,
          duration: projKind === 'arrow' ? 0.24 : projKind === 'cannon' ? 0.38 : 0.44,
          arcHeight: projKind === 'cannon' ? 1.85 : projKind === 'magic' ? 1.5 : 0.85,
          damage: getDefenseDamage(b.type, b.level),
          splashRadius: def.splashRadius ?? 0,
        });

        audioEngine.playSfx(
          projKind === 'arrow'
            ? 'archerShot'
            : projKind === 'cannon'
              ? 'cannonShot'
              : 'mageShot',
        );
      }
    }

    // 3. Move projectiles & apply impact damage
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.progress += dt / p.duration;

      const liveEnemy = this.enemies.find((e) => e.id === p.targetEnemyId);
      if (liveEnemy) {
        p.targetPos.copy(liveEnemy.pos).add(new THREE.Vector3(0, 0.55, 0));
      }

      const t = Math.min(1, p.progress);
      p.pos.lerpVectors(p.start, p.targetPos, t);
      p.pos.y += Math.sin(t * Math.PI) * p.arcHeight;
      p.mesh.position.copy(p.pos);
      if (p.kind === 'arrow') {
        p.mesh.lookAt(p.targetPos);
      } else if (p.kind === 'magic') {
        p.mesh.rotation.y += dt * 8;
      }

      if (t >= 1) {
        this.combatGroup.remove(p.mesh);
        p.mesh.geometry.dispose();
        this.projectiles.splice(i, 1);

        if (p.splashRadius > 0) {
          this.spawnBurst(p.targetPos, '#c084fc', 12, 4.8);
          this.spawnShockwave(p.targetPos, '#c084fc', p.splashRadius * 1.45);
          for (const e of this.enemies) {
            if (e.pos.distanceTo(p.targetPos) <= p.splashRadius) {
              this.damageEnemy(e, p.damage);
            }
          }
          audioEngine.playSfx('explosion');
        } else if (liveEnemy) {
          if (p.kind === 'cannon') {
            this.spawnBurst(p.targetPos, '#fb923c', 10, 4.5);
            this.spawnShockwave(p.targetPos, '#ffb703', 2.2);
            audioEngine.playSfx('explosion');
          } else {
            this.spawnBurst(p.targetPos, '#fde047', 5, 2.8);
            audioEngine.playSfx('hit');
          }
          this.damageEnemy(liveEnemy, p.damage);
        }
      }
    }

    // 4. Clean up defeated enemies & check victory
    const before = this.enemies.length;
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      if (this.enemies[i].hp <= 0) {
        const dead = this.enemies[i];
        this.spawnBurst(dead.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), '#ff7aa2', 10, 4.6);
        this.combatGroup.remove(dead.mesh);
        this.enemies.splice(i, 1);
      }
    }

    if (this.enemies.length === 0 && before > 0) {
      this.raidResult = 'victory';
      audioEngine.playSfx('victory');
      this.emitRaidState();
      return;
    }

    this.raidUiTimer += dt;
    if (this.raidUiTimer >= 0.25) {
      this.raidUiTimer = 0;
      this.emitRaidState();
    }
  }

  private damageEnemy(enemy: EnemyEntity, dmg: number): void {
    enemy.hp -= dmg;
    const ratio = Math.max(0, enemy.hp / enemy.maxHp);
    enemy.hpFill.scale.x = Math.max(0.01, ratio);
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.combatGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 11 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const s = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(s);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
      const sw = this.shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        this.combatGroup.remove(sw.mesh);
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(0.35 + t * sw.targetScale);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
    }
  }

  public setMood(mood: LightingMood) {
    this.sky.setMood(mood);
    if (mood === 'day') {
      this.scene.fog = new THREE.Fog('#c8ecff', 60, 155);
      this.sunLight.color.set('#fff8df');
      this.sunLight.intensity = 1.65;
      this.sunLight.position.set(22, 28, 18);
      this.hemiLight.color.set('#cceeff');
      this.hemiLight.groundColor.set('#58a34d');
      this.hemiLight.intensity = 0.95;
      this.rimLight.color.set('#75d4ff');
      this.rimLight.intensity = 0.45;
    } else {
      this.scene.fog = new THREE.Fog('#f4b49a', 55, 145);
      this.sunLight.color.set('#ffae6e');
      this.sunLight.intensity = 1.55;
      this.sunLight.position.set(-28, 14, -18);
      this.hemiLight.color.set('#c48abf');
      this.hemiLight.groundColor.set('#5c4f66');
      this.hemiLight.intensity = 0.92;
      this.rimLight.color.set('#ffcf87');
      this.rimLight.intensity = 0.52;
    }
  }

  public setGridVisible(visible: boolean) {
    this.terrain.setGridVisible(visible);
  }

  public setSelectedBuilding(buildingId: string | null) {
    this.selectedBuildingId = buildingId;
    for (const [id, view] of this.buildingViews.entries()) {
      view.setSelected(id === buildingId);
    }
  }

  public focusBuilding(buildingId: string) {
    const view = this.buildingViews.get(buildingId);
    if (!view) return;
    this.cameraRig.controls.target.set(view.group.position.x, 1.4, view.group.position.z);
    this.cameraRig.setPreset('closeup');
  }

  public setCameraPreset(preset: CameraPreset) {
    this.cameraRig.setPreset(preset);
  }

  public zoomBy(factor: number) {
    this.cameraRig.zoomBy(factor);
  }

  public rotateBy(angleRad: number) {
    this.cameraRig.rotateBy(angleRad);
  }

  private updatePointerNdc(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private getGridTileFromRay(): GridPos | null {
    const hits = this.raycaster.intersectObject(this.terrain.groundHitMesh, false);
    if (hits.length === 0) return null;
    const pt = hits[0].point;
    const gx = Math.floor((pt.x + HALF_BOARD) / TILE_SIZE);
    const gz = Math.floor((pt.z + HALF_BOARD) / TILE_SIZE);
    if (gx < 0 || gx >= GRID_SIZE || gz < 0 || gz >= GRID_SIZE) return null;
    return { x: gx, z: gz };
  }

  private handlePointerMove = (e: PointerEvent) => {
    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const tile = this.getGridTileFromRay();
    this.lastHoverTile = tile;
    if (tile) {
      const cx = -HALF_BOARD + (tile.x + 0.5) * TILE_SIZE;
      const cz = -HALF_BOARD + (tile.z + 0.5) * TILE_SIZE;
      this.terrain.hoverCursor.position.set(cx, 0.048, cz);
      this.terrain.hoverCursor.visible = !this.ghost;
      if (this.ghost) this.updateGhostAt(tile);
      this.callbacks.onHoverTile(tile);
      return;
    }
    this.terrain.hoverCursor.visible = false;
    if (this.ghost) this.ghost.group.visible = false;
    this.callbacks.onHoverTile(null);
  };

  private handlePointerLeave = () => {
    this.terrain.hoverCursor.visible = false;
    this.callbacks.onHoverTile(null);
  };

  private handlePointerDown = (e: PointerEvent) => {
    audioEngine.unlock();
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 8) return;

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    // Placement or Move confirmation
    if (this.placementType || this.movingBuildingId) {
      const tile = this.getGridTileFromRay();
      if (!tile) return;
      const type =
        this.placementType ??
        this.buildingsData.find((b) => b.id === this.movingBuildingId)?.type;
      if (!type) return;
      const def = BUILDING_DEFS[type];
      const gx = Math.max(0, Math.min(GRID_SIZE - def.footprint.w, tile.x - Math.floor((def.footprint.w - 1) / 2)));
      const gz = Math.max(0, Math.min(GRID_SIZE - def.footprint.d, tile.z - Math.floor((def.footprint.d - 1) / 2)));
      if (this.placementType) {
        this.callbacks.onPlaceAt(this.placementType, gx, gz);
      } else if (this.movingBuildingId) {
        this.callbacks.onMoveAt(this.movingBuildingId, gx, gz);
      }
      return;
    }

    // Normal click: check resource bubble sprite or building mesh
    const hits = this.raycaster.intersectObject(this.buildingsGroup, true);
    for (const hit of hits) {
      const id = hit.object.userData.buildingId as string | undefined;
      if (!id) continue;
      if (hit.object.userData.isCollectBubble) {
        this.callbacks.onCollectBuilding(id);
        return;
      }
      const b = this.buildingsData.find((item) => item.id === id);
      if (
        b &&
        (b.type === 'gold_mine' || b.type === 'elixir_collector') &&
        b.storedAmount >= 25 &&
        !b.upgradeEndsAt &&
        !this.raidActive
      ) {
        this.callbacks.onCollectBuilding(id);
      }
      this.callbacks.onSelectBuilding(id);
      return;
    }

    this.callbacks.onSelectBuilding(null);
  };

  private handleResize = () => {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private animate = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    this.cameraRig.update(dt);
    this.sky.update(this.elapsed, dt);
    this.terrain.update(this.elapsed);
    this.decorations.update(this.elapsed, dt);

    for (const view of this.buildingViews.values()) {
      view.update(this.elapsed, dt);
      if (view.hpBarGroup.visible) {
        view.hpBarGroup.lookAt(this.camera.position);
      }
    }

    this.updateCombat(dt);
    this.updateParticles(dt);

    this.renderer.render(this.scene, this.camera);
  };

  public dispose() {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointerleave', this.handlePointerLeave);

    this.clearGhost();
    this.clearCombatEntities();
    for (const sw of this.shockwaves) {
      this.combatGroup.remove(sw.mesh);
      (sw.mesh.material as THREE.Material).dispose();
    }
    this.shockwaves = [];
    this.sharedBurstGeo.dispose();
    this.sharedRingGeo.dispose();
    for (const mat of this.sharedBurstMats.values()) {
      mat.dispose();
    }
    this.sharedBurstMats.clear();
    for (const view of this.buildingViews.values()) {
      view.dispose();
    }
    this.buildingViews.clear();
    this.cameraRig.dispose();
    this.sky.dispose();
    this.terrain.dispose();
    this.decorations.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
