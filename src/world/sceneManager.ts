import * as THREE from 'three';
import { GRID_SIZE, HALF_BOARD, TILE_SIZE } from '../core/constants';
import type { CameraPreset, GridPos, LightingMood } from '../core/types';
import { createDawnKeep } from './buildings/townHall';
import { createCameraController } from './cameraController';
import { createDecorations } from './decorations';
import { createSkySystem } from './skyDome';
import { createTerrainSystem } from './terrain';

export interface SceneCallbacks {
  onSelectBuilding: (buildingId: string | null) => void;
  onHoverTile: (tile: GridPos | null) => void;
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
  private readonly townHall: ReturnType<typeof createDawnKeep>;

  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;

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
    // Keep colors vivid & anime-clean without heavy cinematic muddiness
    this.renderer.toneMapping = THREE.NoToneMapping;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#c8ecff', 58, 150);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 320);
    this.cameraRig = createCameraController(this.camera, this.renderer.domElement);

    // Anime lighting rig: strong crisp sun, bright sky hemisphere, subtle rim light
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

    // Build world layers
    this.sky = createSkySystem(initialMood);
    this.scene.add(this.sky.group);

    this.terrain = createTerrainSystem();
    this.scene.add(this.terrain.group);

    this.decorations = createDecorations();
    this.scene.add(this.decorations.group);

    this.townHall = createDawnKeep();
    this.townHall.group.position.set(0, 0, 0);
    this.scene.add(this.townHall.group);

    this.setMood(initialMood);

    // Listeners
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);

    this.animate();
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
    this.townHall.setSelected(buildingId === 'dawn-keep-1');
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

  private handlePointerMove = (e: PointerEvent) => {
    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const hits = this.raycaster.intersectObject(this.terrain.groundHitMesh, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      const gx = Math.floor((pt.x + HALF_BOARD) / TILE_SIZE);
      const gz = Math.floor((pt.z + HALF_BOARD) / TILE_SIZE);
      if (gx >= 0 && gx < GRID_SIZE && gz >= 0 && gz < GRID_SIZE) {
        const cx = -HALF_BOARD + (gx + 0.5) * TILE_SIZE;
        const cz = -HALF_BOARD + (gz + 0.5) * TILE_SIZE;
        this.terrain.hoverCursor.position.set(cx, 0.048, cz);
        this.terrain.hoverCursor.visible = true;
        this.callbacks.onHoverTile({ x: gx, z: gz });
        return;
      }
    }
    this.terrain.hoverCursor.visible = false;
    this.callbacks.onHoverTile(null);
  };

  private handlePointerLeave = () => {
    this.terrain.hoverCursor.visible = false;
    this.callbacks.onHoverTile(null);
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    // Ignore drag-to-orbit gestures
    if (Math.hypot(dx, dy) > 6) return;

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const hits = this.raycaster.intersectObject(this.townHall.group, true);
    if (hits.length > 0) {
      this.callbacks.onSelectBuilding('dawn-keep-1');
    } else {
      this.callbacks.onSelectBuilding(null);
    }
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
    this.townHall.update(this.elapsed);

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

    this.cameraRig.dispose();
    this.sky.dispose();
    this.terrain.dispose();
    this.decorations.dispose();
    this.townHall.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
