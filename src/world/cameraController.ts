import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CAMERA_CONFIG } from '../core/constants';
import type { CameraPreset } from '../core/types';

export interface CameraRig {
  controls: OrbitControls;
  update: (dt: number) => void;
  setPreset: (preset: CameraPreset) => void;
  zoomBy: (deltaFactor: number) => void;
  rotateBy: (angleRad: number) => void;
  dispose: () => void;
}

export function createCameraController(
  camera: THREE.PerspectiveCamera,
  domElement: HTMLElement,
): CameraRig {
  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enableRotate = true;
  controls.enableZoom = true;
  controls.enablePan = true;
  controls.screenSpacePanning = false;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.9;
  controls.panSpeed = 0.85;
  controls.minDistance = CAMERA_CONFIG.minDistance;
  controls.maxDistance = CAMERA_CONFIG.maxDistance;
  controls.minPolarAngle = CAMERA_CONFIG.minPolarAngle;
  controls.maxPolarAngle = CAMERA_CONFIG.maxPolarAngle;

  // Classic comfortable strategy controls: left drag rotates, right drag pans, scroll zooms
  controls.mouseButtons = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.DOLLY,
    RIGHT: THREE.MOUSE.PAN,
  };
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_PAN,
  };

  camera.position.set(
    CAMERA_CONFIG.defaultPos.x,
    CAMERA_CONFIG.defaultPos.y,
    CAMERA_CONFIG.defaultPos.z,
  );
  controls.target.set(
    CAMERA_CONFIG.defaultTarget.x,
    CAMERA_CONFIG.defaultTarget.y,
    CAMERA_CONFIG.defaultTarget.z,
  );
  controls.update();

  // Smooth transition target for presets/buttons
  let goalPos: THREE.Vector3 | null = null;
  let goalTarget: THREE.Vector3 | null = null;

  const cancelGoal = () => {
    goalPos = null;
    goalTarget = null;
  };
  controls.addEventListener('start', cancelGoal);

  // Keyboard panning & rotation (WASD / Arrow keys + Q/E)
  const pressedKeys = new Set<string>();
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    pressedKeys.add(e.code);
  };
  const onKeyUp = (e: KeyboardEvent) => {
    pressedKeys.delete(e.code);
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const moveVec = new THREE.Vector3();

  function setPreset(preset: CameraPreset) {
    if (preset === 'default') {
      goalPos = new THREE.Vector3(
        CAMERA_CONFIG.defaultPos.x,
        CAMERA_CONFIG.defaultPos.y,
        CAMERA_CONFIG.defaultPos.z,
      );
      goalTarget = new THREE.Vector3(
        CAMERA_CONFIG.defaultTarget.x,
        CAMERA_CONFIG.defaultTarget.y,
        CAMERA_CONFIG.defaultTarget.z,
      );
    } else if (preset === 'isometric') {
      goalPos = new THREE.Vector3(24, 21, 24);
      goalTarget = new THREE.Vector3(0, 0.8, 0);
    } else if (preset === 'top') {
      goalPos = new THREE.Vector3(0.1, 34, 6.5);
      goalTarget = new THREE.Vector3(0, 0, 0);
    } else if (preset === 'closeup') {
      goalPos = new THREE.Vector3(7.5, 7.2, 10.5);
      goalTarget = new THREE.Vector3(0, 2.3, 0);
    }
  }

  function zoomBy(deltaFactor: number) {
    cancelGoal();
    const offset = camera.position.clone().sub(controls.target);
    const nextLen = THREE.MathUtils.clamp(
      offset.length() * deltaFactor,
      CAMERA_CONFIG.minDistance,
      CAMERA_CONFIG.maxDistance,
    );
    offset.setLength(nextLen);
    goalPos = controls.target.clone().add(offset);
    goalTarget = controls.target.clone();
  }

  function rotateBy(angleRad: number) {
    const offset = camera.position.clone().sub(controls.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
    goalPos = controls.target.clone().add(offset);
    goalTarget = controls.target.clone();
  }

  function clampTarget() {
    const r = CAMERA_CONFIG.maxPanRadius;
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -r, r);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -r, r);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, -0.5, 4.5);
  }

  function update(dt: number) {
    // Keyboard movement relative to camera view direction
    moveVec.set(0, 0, 0);
    if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) moveVec.z += 1;
    if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) moveVec.z -= 1;
    if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) moveVec.x -= 1;
    if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) moveVec.x += 1;

    if (moveVec.lengthSq() > 0) {
      cancelGoal();
      moveVec.normalize();
      camera.getWorldDirection(forwardVec);
      forwardVec.y = 0;
      forwardVec.normalize();
      rightVec.crossVectors(forwardVec, new THREE.Vector3(0, 1, 0)).normalize();
      const speed = 16 * dt;
      const delta = forwardVec
        .clone()
        .multiplyScalar(moveVec.z * speed)
        .add(rightVec.clone().multiplyScalar(moveVec.x * speed));
      camera.position.add(delta);
      controls.target.add(delta);
    }

    if (pressedKeys.has('KeyQ')) {
      cancelGoal();
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), 1.45 * dt);
      camera.position.copy(controls.target).add(offset);
    }
    if (pressedKeys.has('KeyE')) {
      cancelGoal();
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), -1.45 * dt);
      camera.position.copy(controls.target).add(offset);
    }

    if (goalPos && goalTarget) {
      const alpha = 1 - Math.exp(-7.5 * dt);
      camera.position.lerp(goalPos, alpha);
      controls.target.lerp(goalTarget, alpha);
      if (
        camera.position.distanceTo(goalPos) < 0.08 &&
        controls.target.distanceTo(goalTarget) < 0.06
      ) {
        goalPos = null;
        goalTarget = null;
      }
    }

    clampTarget();
    controls.update();
  }

  function dispose() {
    controls.removeEventListener('start', cancelGoal);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    controls.dispose();
  }

  return { controls, update, setPreset, zoomBy, rotateBy, dispose };
}
