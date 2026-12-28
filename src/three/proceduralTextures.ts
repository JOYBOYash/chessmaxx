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
  // Clean 2-band flat stylized illustration ramp (soft shadow + crisp lit face, zero shiny glare!)
  const data = new Uint8Array([
    168, 168, 168, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat);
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

/**
 * Generates a high-contrast monochrome digital circuit-board tabletop texture for Manga style.
 */
export function createCircuitTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#07080b';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#383d47';
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.55;
  const step = 32;
  for (let i = 0; i < 48; i++) {
    let x = Math.floor(hash(i * 5 + 3) * (size / step)) * step;
    let y = Math.floor(hash(i * 7 + 9) * (size / step)) * step;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 2 + Math.floor(hash(i * 11) * 4);
    for (let s = 0; s < segs; s++) {
      const horiz = (s + i) % 2 === 0;
      const len = (1 + Math.floor(hash(i * 13 + s * 3) * 3)) * step;
      const dir = hash(i * 17 + s) > 0.5 ? 1 : -1;
      if (horiz) x += len * dir;
      else y += len * dir;
      ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Crisp monochrome node dot
    ctx.fillStyle = i % 4 === 0 ? '#d8dde6' : '#525966';
    ctx.beginPath();
    ctx.arc(x, y, i % 4 === 0 ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2.4);
  return tex;
}

/**
 * Generates a sharp jagged comic/manga shatter crack decal texture for impact squares.
 */
export function createCrackDecalTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2 + hash(i) * 0.4;
    ctx.lineWidth = i % 2 === 0 ? 4.5 : 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    let r = 0;
    for (let seg = 0; seg < 4; seg++) {
      r += 24 + hash(i * 10 + seg) * 14;
      const jitter = (hash(i * 23 + seg * 7) - 0.5) * 0.25;
      ctx.lineTo(cx + Math.cos(ang + jitter) * r, cy + Math.sin(ang + jitter) * r);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = '#08090c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


/**
 * Generates a crisp concentric crosshair target ring texture for Manga checks.
 */
export function createCrosshairTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * size * 0.22, c + Math.sin(a) * size * 0.22);
    ctx.lineTo(c + Math.cos(a) * size * 0.48, c + Math.sin(a) * size * 0.48);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a hand-painted beveled tactics tile texture (subtle stone grain,
 * inner top-left highlight, bottom-right shadow crease, hairline grout frame).
 */
export function createPaintedTileTexture(
  baseHex: string,
  isLight: boolean,
  seed = 1,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Soft directional stone/ice wash (bright top-left, subtly shaded bottom-right)
  const wash = ctx.createLinearGradient(0, 0, size, size);
  wash.addColorStop(0, isLight ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.09)');
  wash.addColorStop(0.55, 'rgba(255,255,255,0)');
  wash.addColorStop(1, isLight ? 'rgba(20,18,14,0.14)' : 'rgba(10,12,18,0.22)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, size, size);

  // Painterly stone mottling patches
  for (let i = 0; i < 18; i++) {
    const x = hash(i * 7 + seed * 13) * size;
    const y = hash(i * 11 + seed * 5) * size;
    const r = 18 + hash(i * 19 + seed) * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const bright = hash(i * 23 + seed) > 0.45;
    g.addColorStop(0, bright ? 'rgba(255,255,255,0.08)' : 'rgba(12,14,18,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Subtle carved micro-flecks & hairline scratch
  ctx.fillStyle = 'rgba(15,15,20,0.09)';
  for (let i = 0; i < 48; i++) {
    ctx.fillRect(
      hash(i * 17 + seed * 3) * size,
      hash(i * 29 + seed * 7) * size,
      2 + hash(i * 5) * 4,
      1.6,
    );
  }

  // Inner painted highlight bevel & crisp recessed edge ink
  ctx.strokeStyle = 'rgba(255,255,255,0.26)';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, size - 10, size - 10);

  ctx.strokeStyle = 'rgba(12,12,16,0.26)';
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, size - 5, size - 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a fractured carved stone/ice apron texture for the outer floating island slab.
 */
export function createCarvedSlabTopTexture(
  baseHex: string,
  crackHex: string,
  seed = 7,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Broad weathered ice/stone patches
  for (let i = 0; i < 36; i++) {
    const x = hash(i * 9 + seed) * size;
    const y = hash(i * 13 + seed * 3) * size;
    const r = 30 + hash(i * 21) * 90;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(12,14,18,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Flagstone grid hairline fractures + angular diagonal cracks
  ctx.strokeStyle = crackHex;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.42;
  for (let i = 0; i < 34; i++) {
    let x = hash(i * 5 + seed * 11) * size;
    let y = hash(i * 7 + seed * 17) * size;
    ctx.lineWidth = i % 5 === 0 ? 3.2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 2 + Math.floor(hash(i * 19) * 3);
    for (let s = 0; s < segs; s++) {
      const ang = hash(i * 31 + s * 13) * Math.PI * 2;
      const dist = 18 + hash(i * 23 + s) * 52;
      x += Math.cos(ang) * dist;
      y += Math.sin(ang) * dist;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Subtle carved rim speckles
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = crackHex;
  for (let i = 0; i < 240; i++) {
    ctx.fillRect(hash(i * 11 + seed) * size, hash(i * 17 + seed) * size, 3, 2);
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
 * Generates vertical striated cliff strata for the thick diorama island sides.
 */
export function createCliffWallTexture(
  sideHex: string,
  deepHex: string,
  seed = 3,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, sideHex);
  grad.addColorStop(0.58, sideHex);
  grad.addColorStop(1, deepHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Horizontal sedimentary rock strata
  ctx.fillStyle = deepHex;
  for (let i = 0; i < 12; i++) {
    const y = 18 + hash(i * 11 + seed) * (size - 32);
    ctx.globalAlpha = 0.12 + hash(i * 5) * 0.18;
    ctx.fillRect(0, y, size, 4 + hash(i * 7) * 14);
  }

  // Vertical cliff cracks
  ctx.strokeStyle = deepHex;
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 18; i++) {
    const x = hash(i * 13 + seed * 3) * size;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (hash(i * 3) - 0.5) * 14, size * 0.45);
    ctx.lineTo(x + (hash(i * 9) - 0.5) * 18, size);
    ctx.stroke();
  }

  // Bright top lip catchlight
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, 12);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Generates glossy recessed glacial water/ice pool texture with crisp diagonal shine streaks.
 */
export function createWaterPoolTexture(
  waterHex: string,
  rimHex: string,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, waterHex);
  grad.addColorStop(0.55, rimHex);
  grad.addColorStop(1, waterHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Stylized diagonal anime/tactics ice sheen bands
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-0.55);
  ctx.fillRect(-size, -54, size * 2, 18);
  ctx.fillRect(-size, -12, size * 2, 8);
  ctx.fillRect(-size, 36, size * 2, 14);
  ctx.restore();

  // Crisp inner shoreline foam edge
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a detailed circular tabletop unit base texture with tactical ring & ticks.
 */
export function createFactionBaseTexture(
  outerHex: string,
  innerHex: string,
  ringHex = '#ffffff',
): THREE.CanvasTexture {
  const size = 256;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = outerHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle recessed inner core well
  const core = ctx.createRadialGradient(c, c, 12, c, c, c * 0.88);
  core.addColorStop(0, innerHex);
  core.addColorStop(0.76, innerHex);
  core.addColorStop(0.84, outerHex);
  core.addColorStop(1, outerHex);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.96, 0, Math.PI * 2);
  ctx.fill();

  // Crisp tactical compass ring + 4 cardinal ticks
  ctx.strokeStyle = ringHex;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.8, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 8;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * c * 0.69, c + Math.sin(a) * c * 0.69);
    ctx.lineTo(c + Math.cos(a) * c * 0.9, c + Math.sin(a) * c * 0.9);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates crisp vertical carnival big-top stripes for the Circus piece set.
 */
export function createCircusStripeTexture(
  stripeA: string,
  stripeB: string,
  stripes = 8,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const w = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(i * w, 0, w + 0.5, size);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, size - 16, size, 16);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a subtle tactile carved/brushed grain texture layered onto stylized pieces
 * so solids feel crafted rather than plain untextured flats.
 */
export function createCraftGrainTexture(
  baseHex: string,
  lineHex: string,
  seed = 5,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = lineHex;
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 42; i++) {
    const y = hash(i * 7 + seed) * size;
    ctx.lineWidth = 1 + hash(i * 3) * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(size * 0.5, y + (hash(i * 11) - 0.5) * 14, size, y + (hash(i * 13) - 0.5) * 8);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = lineHex;
  for (let i = 0; i < 160; i++) {
    ctx.fillRect(hash(i * 17 + seed) * size, hash(i * 19 + seed) * size, 3, 1.5);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
