import * as THREE from 'three';

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Generates a high-resolution procedural wood-grain CanvasTexture with zero external network fetches.
 */
export function createWoodTexture(opts: {
  baseHex: string;
  grainHex: string;
  darkHex: string;
  rings?: number;
  size?: number;
  seed?: number;
}): THREE.CanvasTexture {
  const size = opts.size ?? 512;
  const rings = opts.rings ?? 18;
  const seed = opts.seed ?? 1;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = opts.baseHex;
  ctx.fillRect(0, 0, size, size);

  // Broad warm tonal planks
  for (let i = 0; i < 6; i++) {
    const y = (i / 6) * size;
    const grad = ctx.createLinearGradient(0, y, 0, y + size / 6);
    grad.addColorStop(0, opts.baseHex);
    grad.addColorStop(0.5, i % 2 === 0 ? opts.grainHex : opts.baseHex);
    grad.addColorStop(1, opts.darkHex);
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, size, size / 6);
  }

  // Flowing organic grain fibers
  ctx.lineCap = 'round';
  for (let i = 0; i < rings * 4; i++) {
    const yBase = (i / (rings * 4)) * size;
    const amp = 4 + hash(i + seed * 13) * 14;
    const freq = 0.008 + hash(i * 2 + seed) * 0.012;
    const phase = hash(i * 3 + seed * 7) * Math.PI * 2;
    ctx.strokeStyle = i % 3 === 0 ? opts.darkHex : opts.grainHex;
    ctx.globalAlpha = 0.12 + hash(i * 5 + seed) * 0.18;
    ctx.lineWidth = 1 + hash(i * 7 + seed) * 2.8;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 8) {
      const wave =
        Math.sin(x * freq + phase) * amp +
        Math.sin(x * freq * 2.3 + phase * 1.7) * (amp * 0.35);
      const py = yBase + wave;
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
  }

  // Fine pore speckles
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = opts.darkHex;
  for (let i = 0; i < 420; i++) {
    const x = hash(i * 11 + seed) * size;
    const y = hash(i * 17 + seed) * size;
    ctx.fillRect(x, y, 4 + hash(i) * 18, 1.2);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a 3-band crisp cel-shading ramp for Anime / Cartoon MeshToonMaterial.
 */
export function createToonGradientMap(): THREE.DataTexture {
  const data = new Uint8Array([
    92, 92, 92, 255,
    182, 182, 182, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creates a crisp embossed metallic-gold label texture for board coordinates or rim branding.
 */
export function createGoldLabelTexture(
  text: string,
  opts?: { width?: number; height?: number; fontSize?: number; color?: string },
): THREE.CanvasTexture {
  const width = opts?.width ?? 128;
  const height = opts?.height ?? 128;
  const fontSize = opts?.fontSize ?? 78;
  const color = opts?.color ?? '#f3cb6a';
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, width, height);

  ctx.font = `900 ${fontSize}px Nunito, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Soft dark engraved shadow under metallic gold glyph
  ctx.fillStyle = 'rgba(20, 8, 2, 0.55)';
  ctx.fillText(text, width / 2, height / 2 + 4);

  // Gleaming gold gradient fill
  const grad = ctx.createLinearGradient(0, height * 0.2, 0, height * 0.8);
  grad.addColorStop(0, '#fff2b8');
  grad.addColorStop(0.5, color);
  grad.addColorStop(1, '#b88218');
  ctx.fillStyle = grad;
  ctx.fillText(text, width / 2, height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Creates a crisp soft circular glow sprite texture for sparks & halos.
 */
export function createGlowDiscTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.4, 'rgba(255, 240, 180, 0.65)');
  grad.addColorStop(1, 'rgba(255, 220, 120, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
