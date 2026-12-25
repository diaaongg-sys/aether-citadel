import * as THREE from 'three';
import type { LightingMood } from '../core/types';
import { createToonMaterial } from './toonMaterial';

export interface SkySystem {
  group: THREE.Group;
  setMood: (mood: LightingMood) => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uBottomColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = dir.y;

    vec3 col;
    if (h >= 0.0) {
      float t1 = smoothstep(0.0, 0.24, h);
      float t2 = smoothstep(0.20, 0.85, h);
      col = mix(uHorizonColor, uMidColor, t1);
      col = mix(col, uTopColor, t2);
    } else {
      float tb = smoothstep(0.0, -0.55, h);
      col = mix(uHorizonColor, uBottomColor, tb);
    }

    // Stylized anime sun disc & crisp inner halo
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunHalo = pow(sunDot, 16.0) * 0.35;
    float sunGlow = smoothstep(0.985, 0.996, sunDot) * 0.7;
    float sunDisc = smoothstep(0.9965, 0.9985, sunDot);
    col += uSunColor * (sunHalo + sunGlow * 0.6);
    col = mix(col, vec3(1.0, 0.98, 0.92), sunDisc);

    gl_FragColor = vec4(col, 1.0);
  }
`;

interface CloudEntry {
  mesh: THREE.Group;
  angle: number;
  radius: number;
  speed: number;
  baseY: number;
  bobOffset: number;
}

export function createSkySystem(initialMood: LightingMood): SkySystem {
  const group = new THREE.Group();
  group.name = 'AnimeSkySystem';

  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#2f8be8') },
    uMidColor: { value: new THREE.Color('#74c8ff') },
    uHorizonColor: { value: new THREE.Color('#eef9ff') },
    uBottomColor: { value: new THREE.Color('#8ac9e8') },
    uSunDir: { value: new THREE.Vector3(0.55, 0.62, 0.42).normalize() },
    uSunColor: { value: new THREE.Color('#fff2bf') },
  };

  const skyGeo = new THREE.SphereGeometry(180, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // Puffy cel-shaded anime clouds drifting around the floating island
  const cloudMat = createToonMaterial({
    color: '#ffffff',
    bands: 3,
    emissive: '#dbeeff',
    emissiveIntensity: 0.25,
  });
  const cloudGeo = new THREE.SphereGeometry(1, 14, 12);
  const clouds: CloudEntry[] = [];

  const cloudSeeds = [
    { angle: 0.2, radius: 46, y: 15, scale: 2.2, speed: 0.015 },
    { angle: 1.1, radius: 58, y: 20, scale: 2.8, speed: 0.012 },
    { angle: 2.1, radius: 44, y: 12, scale: 1.9, speed: 0.019 },
    { angle: 3.0, radius: 64, y: 24, scale: 3.1, speed: 0.011 },
    { angle: 4.1, radius: 50, y: 14, scale: 2.4, speed: 0.016 },
    { angle: 5.0, radius: 56, y: 19, scale: 2.6, speed: 0.013 },
    { angle: 5.8, radius: 42, y: 11, scale: 1.7, speed: 0.021 },
    // Lower sea-of-clouds wisps underneath the island
    { angle: 0.7, radius: 38, y: -9, scale: 3.4, speed: 0.010 },
    { angle: 2.5, radius: 44, y: -11, scale: 3.8, speed: 0.008 },
    { angle: 4.5, radius: 40, y: -10, scale: 3.2, speed: 0.009 },
  ];

  cloudSeeds.forEach((seed, idx) => {
    const cloud = new THREE.Group();
    const puffs = [
      { x: 0, y: 0.25, z: 0, sx: 1.9, sy: 1.1, sz: 1.4 },
      { x: -1.45, y: -0.05, z: 0.2, sx: 1.35, sy: 0.85, sz: 1.15 },
      { x: 1.5, y: -0.1, z: -0.15, sx: 1.4, sy: 0.82, sz: 1.1 },
      { x: 0.45, y: 0.55, z: 0.35, sx: 1.15, sy: 0.85, sz: 1.0 },
    ];
    puffs.forEach((p) => {
      const m = new THREE.Mesh(cloudGeo, cloudMat);
      m.position.set(p.x, p.y, p.z);
      m.scale.set(p.sx, p.sy, p.sz);
      cloud.add(m);
    });
    cloud.scale.setScalar(seed.scale);
    cloud.position.set(
      Math.cos(seed.angle) * seed.radius,
      seed.y,
      Math.sin(seed.angle) * seed.radius,
    );
    group.add(cloud);
    clouds.push({
      mesh: cloud,
      angle: seed.angle,
      radius: seed.radius,
      speed: seed.speed,
      baseY: seed.y,
      bobOffset: idx * 1.1,
    });
  });

  function setMood(mood: LightingMood) {
    if (mood === 'day') {
      skyUniforms.uTopColor.value.set('#2884e6');
      skyUniforms.uMidColor.value.set('#6cc6ff');
      skyUniforms.uHorizonColor.value.set('#e8f7ff');
      skyUniforms.uBottomColor.value.set('#80c4e8');
      skyUniforms.uSunDir.value.set(0.58, 0.64, 0.44).normalize();
      skyUniforms.uSunColor.value.set('#fff3c4');
      cloudMat.color.set('#ffffff');
      cloudMat.emissive.set('#d5eeff');
      cloudMat.emissiveIntensity = 0.25;
    } else {
      skyUniforms.uTopColor.value.set('#314f9e');
      skyUniforms.uMidColor.value.set('#cf74a0');
      skyUniforms.uHorizonColor.value.set('#ffcb91');
      skyUniforms.uBottomColor.value.set('#6c5c94');
      skyUniforms.uSunDir.value.set(-0.74, 0.22, -0.45).normalize();
      skyUniforms.uSunColor.value.set('#ffad5c');
      cloudMat.color.set('#ffe5d6');
      cloudMat.emissive.set('#ff9b7d');
      cloudMat.emissiveIntensity = 0.22;
    }
  }

  setMood(initialMood);

  function update(elapsed: number, dt: number) {
    for (const c of clouds) {
      c.angle += c.speed * dt;
      c.mesh.position.x = Math.cos(c.angle) * c.radius;
      c.mesh.position.z = Math.sin(c.angle) * c.radius;
      c.mesh.position.y = c.baseY + Math.sin(elapsed * 0.45 + c.bobOffset) * 0.45;
      c.mesh.lookAt(0, c.baseY, 0);
    }
  }

  function dispose() {
    skyGeo.dispose();
    skyMat.dispose();
    cloudGeo.dispose();
    cloudMat.dispose();
  }

  return { group, setMood, update, dispose };
}
