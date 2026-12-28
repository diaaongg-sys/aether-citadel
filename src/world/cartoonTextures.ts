import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeTex(key: string, size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

/** Scalloped overlapping anime cartoon roof tiles (teal, indigo, or red). */
export function getRoofTileTexture(palette: 'teal' | 'indigo' | 'coral' = 'teal'): THREE.CanvasTexture {
  const colors =
    palette === 'teal'
      ? { base: '#2194c4', shade: '#176e99', shine: '#66d1f7', ink: '#14334d' }
      : palette === 'indigo'
        ? { base: '#5f4dc4', shade: '#433399', shine: '#a193ff', ink: '#251a57' }
        : { base: '#f05d67', shade: '#c23a48', shine: '#ffa8b0', ink: '#4d1924' };

  return makeTex(`roof-${palette}`, 256, (ctx, s) => {
    ctx.fillStyle = colors.base;
    ctx.fillRect(0, 0, s, s);

    const rows = 4;
    const cols = 4;
    const rh = s / rows;
    const cw = s / cols;

    for (let r = rows - 1; r >= 0; r -= 1) {
      const offset = r % 2 === 0 ? 0 : cw * 0.5;
      for (let c = -1; c <= cols; c += 1) {
        const x = c * cw + offset;
        const y = r * rh;

        // Tile body
        ctx.fillStyle = (r + c) % 2 === 0 ? colors.base : colors.shade;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cw, y);
        ctx.lineTo(x + cw, y + rh * 0.62);
        ctx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.15, x, y + rh * 0.62);
        ctx.closePath();
        ctx.fill();

        // Cartoon shine arc near top of each scalloped tile
        ctx.strokeStyle = colors.shine;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + cw * 0.2, y + rh * 0.25);
        ctx.lineTo(x + cw * 0.62, y + rh * 0.25);
        ctx.stroke();

        // Crisp dark ink edge
        ctx.strokeStyle = colors.ink;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x, y + rh * 0.62);
        ctx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.15, x + cw, y + rh * 0.62);
        ctx.stroke();
      }
    }
  });
}

/** Cozy hand-painted anime cartoon stone bricks (ivory cream or cool castle slate). */
export function getBrickTexture(variant: 'cream' | 'slate' | 'warm' = 'cream'): THREE.CanvasTexture {
  const pal =
    variant === 'cream'
      ? { bg: '#efe2cb', a: '#fff8ea', b: '#f7ead3', hi: '#ffffff', ink: '#856e5c' }
      : variant === 'warm'
        ? { bg: '#b08660', a: '#d6ac83', b: '#c4966c', hi: '#ebd0b3', ink: '#573b27' }
        : { bg: '#97a4ba', a: '#ced7e6', b: '#b8c4d9', hi: '#f0f5fc', ink: '#3b4a66' };

  return makeTex(`brick-${variant}`, 256, (ctx, s) => {
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, s, s);

    const rows = 4;
    const cols = 3;
    const rh = s / rows;
    const cw = s / cols;

    for (let r = 0; r < rows; r += 1) {
      const offset = r % 2 === 0 ? 0 : cw * 0.5;
      for (let c = -1; c <= cols; c += 1) {
        const x = c * cw + offset + 5;
        const y = r * rh + 5;
        const w = cw - 10;
        const h = rh - 10;

        ctx.fillStyle = (r * 3 + c) % 2 === 0 ? pal.a : pal.b;
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 10);
        ctx.fill();
        ctx.stroke();

        // Top playful cartoon highlight dash
        ctx.fillStyle = pal.hi;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.roundRect(x + 8, y + 7, w * 0.48, 7, 4);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  });
}

/** Warm anime cartoon wood planks with nails. */
export function getWoodPlankTexture(): THREE.CanvasTexture {
  return makeTex('wood-planks', 256, (ctx, s) => {
    ctx.fillStyle = '#a8693e';
    ctx.fillRect(0, 0, s, s);

    const rows = 4;
    const rh = s / rows;
    for (let r = 0; r < rows; r += 1) {
      const y = r * rh;
      ctx.fillStyle = r % 2 === 0 ? '#bd7a4a' : '#ad6b3e';
      ctx.fillRect(0, y + 3, s, rh - 6);

      // Grain highlight stroke
      ctx.fillStyle = '#d99a6a';
      ctx.globalAlpha = 0.55;
      ctx.fillRect(14 + (r * 37) % 80, y + 14, 92, 6);
      ctx.globalAlpha = 1;

      // Dark seam
      ctx.fillStyle = '#4f2d19';
      ctx.fillRect(0, y, s, 4);

      // Cartoon round rivets
      ctx.fillStyle = '#3b2416';
      [20, s - 20].forEach((nx) => {
        ctx.beginPath();
        ctx.arc(nx, y + rh * 0.5, 5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  });
}

/** Glossy glowing anime window with soft yellow-peach gradient and diagonal glint. */
export function getWindowGlowTexture(): THREE.CanvasTexture {
  return makeTex('window-glow', 128, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, '#fff9cc');
    grad.addColorStop(0.55, '#ffd452');
    grad.addColorStop(1, '#ff9a3c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Diagonal anime shine streak
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath();
    ctx.moveTo(16, s);
    ctx.lineTo(54, 0);
    ctx.lineTo(78, 0);
    ctx.lineTo(40, s);
    ctx.closePath();
    ctx.fill();

    // Cross window muntin frame
    ctx.strokeStyle = '#5c3b1e';
    ctx.lineWidth = 10;
    ctx.strokeRect(4, 4, s - 8, s - 8);
    ctx.beginPath();
    ctx.moveTo(s / 2, 0);
    ctx.lineTo(s / 2, s);
    ctx.moveTo(0, s * 0.52);
    ctx.lineTo(s, s * 0.52);
    ctx.stroke();
  });
}

/** Chunky sparkling anime gold coin pile texture. */
export function getGoldCoinsTexture(): THREE.CanvasTexture {
  return makeTex('gold-coins', 256, (ctx, s) => {
    ctx.fillStyle = '#e59f14';
    ctx.fillRect(0, 0, s, s);

    for (let i = 0; i < 42; i += 1) {
      const cx = ((i * 59) % (s - 28)) + 14;
      const cy = ((i * 43) % (s - 28)) + 14;
      ctx.fillStyle = i % 3 === 0 ? '#ffe566' : '#ffcb2b';
      ctx.strokeStyle = '#8f5600';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff9c4';
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Bubbly candy-magenta anime elixir liquid texture. */
export function getElixirLiquidTexture(): THREE.CanvasTexture {
  return makeTex('elixir-liquid', 256, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, '#ff85ff');
    grad.addColorStop(0.55, '#d645f5');
    grad.addColorStop(1, '#9421c2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Floating cartoon bubbles
    const bubbles = [
      [42, 60, 14], [112, 42, 10], [186, 84, 18], [66, 150, 16],
      [154, 174, 13], [218, 198, 11], [95, 218, 9], [140, 110, 8],
    ];
    bubbles.forEach(([x, y, r]) => {
      ctx.fillStyle = 'rgba(255, 225, 255, 0.58)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    });
  });
}

/** Creates a flared, curved anime pagoda roof LatheGeometry (chunky cartoon silhouette). */
export function createCurvedRoofGeo(
  bottomRadius: number,
  height: number,
  sides = 4,
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(bottomRadius * 1.12, 0),
    new THREE.Vector2(bottomRadius * 0.92, height * 0.16),
    new THREE.Vector2(bottomRadius * 0.62, height * 0.42),
    new THREE.Vector2(bottomRadius * 0.32, height * 0.72),
    new THREE.Vector2(bottomRadius * 0.08, height * 0.96),
    new THREE.Vector2(0.01, height),
  ];
  const geo = new THREE.LatheGeometry(pts, sides);
  if (sides === 4) {
    geo.rotateY(Math.PI / 4);
  }
  geo.computeVertexNormals();
  return geo;
}
