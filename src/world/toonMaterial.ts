import * as THREE from 'three';

let cachedThreeBand: THREE.DataTexture | null = null;
let cachedFourBand: THREE.DataTexture | null = null;

function createGradientTexture(stops: number[]): THREE.DataTexture {
  const data = new Uint8Array(stops.length * 4);
  for (let i = 0; i < stops.length; i += 1) {
    const v = Math.round(stops[i] * 255);
    data[i * 4 + 0] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, stops.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function getToonGradient(bands: 3 | 4 = 3): THREE.DataTexture {
  if (bands === 3) {
    if (!cachedThreeBand) {
      // Brighter, cheerful anime cartoon cel bands (no muddy dark shadows)
      cachedThreeBand = createGradientTexture([0.58, 0.84, 1.0]);
    }
    return cachedThreeBand;
  }
  if (!cachedFourBand) {
    cachedFourBand = createGradientTexture([0.54, 0.74, 0.90, 1.0]);
  }
  return cachedFourBand;
}

export interface ToonMatOptions {
  color: THREE.ColorRepresentation;
  bands?: 3 | 4;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  side?: THREE.Side;
  map?: THREE.Texture;
  transparent?: boolean;
  opacity?: number;
}

export function createToonMaterial(opts: ToonMatOptions): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color: opts.color,
    gradientMap: getToonGradient(opts.bands ?? 3),
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
    map: opts.map,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
}

const outlineMaterialCache = new Map<string, THREE.MeshBasicMaterial>();

function getOutlineMaterial(colorHex: string): THREE.MeshBasicMaterial {
  const existing = outlineMaterialCache.get(colorHex);
  if (existing) return existing;
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    side: THREE.BackSide,
  });
  outlineMaterialCache.set(colorHex, mat);
  return mat;
}

/**
 * Adds a crisp, bold inverted-hull anime cartoon ink outline as a child of the mesh.
 */
export function addAnimeOutline(
  mesh: THREE.Mesh,
  thickness = 1.055,
  colorHex = '#1f2238',
): THREE.Mesh {
  const outline = new THREE.Mesh(mesh.geometry, getOutlineMaterial(colorHex));
  outline.scale.setScalar(thickness);
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.userData.isOutline = true;
  mesh.add(outline);
  return outline;
}

export function createOutlinedMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  outlineScale = 1.055,
  outlineColor = '#1f2238',
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (outlineScale > 1) {
    addAnimeOutline(mesh, outlineScale, outlineColor);
  }
  return mesh;
}
