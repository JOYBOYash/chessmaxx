import * as THREE from 'three';

export type WeatherMode =
  | 'pollen'
  | 'bokeh'
  | 'wind'
  | 'ink'
  | 'bubbles'
  | 'synth'
  | 'hail'
  | 'snow';

interface WeatherSpec {
  count: number;
  baseColor: string;
  altColor: string;
  sizeMin: number;
  sizeMax: number;
  opacity: number;
  /** Drift velocity in world units/sec */
  vx: number;
  vy: number;
  swayAmp: number;
  swayFreq: number;
  spinSpeed: number;
  /** Duty cycle fraction (0..1) each particle is visible before fading out quietly */
  duty: number;
  /** Cycle period range in seconds */
  cycleMin: number;
  cycleMax: number;
  tiltAngle: number;
}

export const WEATHER_SPECS: Record<WeatherMode, WeatherSpec> = {
  pollen: {
    count: 22,
    baseColor: '#fff3b8',
    altColor: '#ffe082',
    sizeMin: 5.5,
    sizeMax: 8.5,
    opacity: 0.48,
    vx: 0.16,
    vy: 0.22,
    swayAmp: 0.32,
    swayFreq: 0.7,
    spinSpeed: 0.0,
    duty: 0.34,
    cycleMin: 8.5,
    cycleMax: 13.5,
    tiltAngle: 0,
  },
  bokeh: {
    count: 20,
    baseColor: '#b8e3ff',
    altColor: '#e6f5ff',
    sizeMin: 7.0,
    sizeMax: 11.5,
    opacity: 0.36,
    vx: 0.04,
    vy: 0.14,
    swayAmp: 0.2,
    swayFreq: 0.45,
    spinSpeed: 0.0,
    duty: 0.32,
    cycleMin: 9.0,
    cycleMax: 14.5,
    tiltAngle: 0,
  },
  wind: {
    count: 20,
    baseColor: '#ffc2dc',
    altColor: '#ffe8f2',
    sizeMin: 7.5,
    sizeMax: 12.0,
    opacity: 0.72,
    vx: 1.35,
    vy: -0.18,
    swayAmp: 0.38,
    swayFreq: 1.15,
    spinSpeed: 1.35,
    duty: 0.35,
    cycleMin: 8.0,
    cycleMax: 12.5,
    tiltAngle: 0.4,
  },
  ink: {
    count: 18,
    baseColor: '#e2e8f0',
    altColor: '#94a3b8',
    sizeMin: 4.5,
    sizeMax: 8.0,
    opacity: 0.44,
    vx: 0.48,
    vy: 0.16,
    swayAmp: 0.16,
    swayFreq: 0.85,
    spinSpeed: 0.65,
    duty: 0.3,
    cycleMin: 9.0,
    cycleMax: 14.0,
    tiltAngle: 0.35,
  },
  bubbles: {
    count: 18,
    baseColor: '#fff7db',
    altColor: '#b8f3ff',
    sizeMin: 9.0,
    sizeMax: 14.5,
    opacity: 0.5,
    vx: 0.08,
    vy: 0.3,
    swayAmp: 0.34,
    swayFreq: 0.9,
    spinSpeed: 0.0,
    duty: 0.32,
    cycleMin: 8.5,
    cycleMax: 13.5,
    tiltAngle: 0,
  },
  synth: {
    count: 20,
    baseColor: '#72f2ff',
    altColor: '#ff7ec4',
    sizeMin: 7.5,
    sizeMax: 12.0,
    opacity: 0.64,
    vx: 0.05,
    vy: 0.2,
    swayAmp: 0.18,
    swayFreq: 0.65,
    spinSpeed: 0.4,
    duty: 0.3,
    cycleMin: 8.5,
    cycleMax: 13.5,
    tiltAngle: 0,
  },
  hail: {
    count: 28,
    baseColor: '#edf7ff',
    altColor: '#a8d8f8',
    sizeMin: 8.5,
    sizeMax: 13.5,
    opacity: 0.68,
    vx: -1.05,
    vy: -2.95,
    swayAmp: 0.08,
    swayFreq: 1.6,
    spinSpeed: 0.0,
    duty: 0.34,
    cycleMin: 7.5,
    cycleMax: 12.0,
    tiltAngle: -0.34,
  },
  snow: {
    count: 26,
    baseColor: '#ffffff',
    altColor: '#dff2ff',
    sizeMin: 9.5,
    sizeMax: 14.5,
    opacity: 0.78,
    vx: 0.14,
    vy: -0.52,
    swayAmp: 0.46,
    swayFreq: 0.8,
    spinSpeed: 0.75,
    duty: 0.38,
    cycleMin: 8.5,
    cycleMax: 13.0,
    tiltAngle: 0,
  },
};

function makeSpriteTexture(mode: WeatherMode): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);
    ctx.translate(32, 32);

    switch (mode) {
      case 'snow': {
        // Delicate crisp 6-point crystalline snowflake
        ctx.strokeStyle = 'rgba(255,255,255,0.96)';
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 3);
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -24);
          ctx.stroke();
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(0, -13);
          ctx.lineTo(-7, -19);
          ctx.moveTo(0, -13);
          ctx.lineTo(7, -19);
          ctx.stroke();
          ctx.restore();
        }
        const core = ctx.createRadialGradient(0, 0, 1, 0, 0, 10);
        core.addColorStop(0, 'rgba(255,255,255,1)');
        core.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'hail': {
        // Crisp diagonal falling ice shard / hailstone streak
        const g = ctx.createLinearGradient(0, -26, 0, 26);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.55, 'rgba(225,244,255,0.85)');
        g.addColorStop(0.86, 'rgba(255,255,255,1)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.lineTo(4.5, 16);
        ctx.arc(0, 17, 4.5, 0, Math.PI);
        ctx.lineTo(-4.5, 16);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'wind': {
        // Graceful notched sakura petal silhouette
        const g = ctx.createRadialGradient(-2, -2, 2, 0, 0, 22);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.75, 'rgba(255,232,242,0.92)');
        g.addColorStop(1, 'rgba(255,210,230,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 20);
        ctx.bezierCurveTo(-18, 8, -20, -14, -6, -20);
        ctx.lineTo(0, -12);
        ctx.lineTo(6, -20);
        ctx.bezierCurveTo(20, -14, 18, 8, 0, 20);
        ctx.fill();
        break;
      }
      case 'bubbles': {
        // Light translucent soap bubble with crisp specular crescent
        const fill = ctx.createRadialGradient(-5, -5, 4, 0, 0, 24);
        fill.addColorStop(0, 'rgba(255,255,255,0.06)');
        fill.addColorStop(0.72, 'rgba(255,255,255,0.18)');
        fill.addColorStop(0.92, 'rgba(255,255,255,0.88)');
        fill.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(-2, -2, 16, Math.PI * 1.12, Math.PI * 1.48);
        ctx.stroke();
        break;
      }
      case 'synth': {
        // Crisp 4-point retro star glint
        const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 20);
        glow.addColorStop(0, 'rgba(255,255,255,0.95)');
        glow.addColorStop(0.45, 'rgba(255,255,255,0.35)');
        glow.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 24 : 5;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'ink': {
        // Crisp angled manga ink/diamond fleck
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(10, -2);
        ctx.lineTo(0, 20);
        ctx.lineTo(-10, 2);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'bokeh':
      case 'pollen':
      default: {
        // Smooth radial sunlit mote / bokeh orb
        const r = mode === 'bokeh' ? 26 : 22;
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(mode === 'bokeh' ? 0.6 : 0.42, 'rgba(255,255,255,0.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Smooth travelling-stroke shader for curved gusty wind ribbons.
 * Draws gracefully from curve start, glides smoothly along vUv.x,
 * and fades cleanly into nothingness at both ends without popping.
 */
export function createFlowRibbonMaterial(
  color: string,
  opacity: number,
  length = 0.44,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uHead: { value: 0.0 },
      uLength: { value: length },
      uOpacity: { value: opacity },
      uCamCotXZ: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uHead;
      uniform float uLength;
      uniform float uOpacity;
      uniform vec2 uCamCotXZ;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        // Project point onto y=0 plane along orthographic view ray so gusts never overlap the board
        vec2 gxz = vWorldPos.xz - vWorldPos.y * uCamCotXZ;
        float boardDist = max(abs(gxz.x), abs(gxz.y));
        float outside = smoothstep(5.45, 6.25, boardDist);

        float tail = uHead - uLength;
        float lead = 1.0 - smoothstep(uHead - 0.09, uHead + 0.02, vUv.x);
        float trail = smoothstep(tail, tail + uLength * 0.68, vUv.x);
        float endFade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
        float across = sin(vUv.y * 6.2831853) * 0.5 + 0.5;
        float softCore = 0.55 + 0.45 * smoothstep(0.15, 0.85, across);
        float alpha = lead * trail * endFade * softCore * outside * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

export interface AtmosphereHandle {
  points: THREE.Points;
  update: (time: number, dt: number, camCotX: number, camCotZ: number) => void;
  setPixelRatio: (dpr: number) => void;
  dispose: () => void;
}

const MAX_BOUND_X = 9.4;
const MIN_BOUND_Y = -0.9;
const MAX_BOUND_Y = 3.8;
const MAX_BOUND_Z = 8.4;

function pickOuterPerimeterPoint(): [number, number] {
  // Spawn strictly outside the 8x8 board + stone rim (never inside ±5.9)
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return [-MAX_BOUND_X + Math.random() * (MAX_BOUND_X - 6.0), (Math.random() - 0.5) * MAX_BOUND_Z * 1.9];
  if (side === 1) return [6.0 + Math.random() * (MAX_BOUND_X - 6.0), (Math.random() - 0.5) * MAX_BOUND_Z * 1.9];
  if (side === 2) return [(Math.random() - 0.5) * MAX_BOUND_X * 1.9, -MAX_BOUND_Z + Math.random() * (MAX_BOUND_Z - 6.0)];
  return [(Math.random() - 0.5) * MAX_BOUND_X * 1.9, 6.0 + Math.random() * (MAX_BOUND_Z - 6.0)];
}

/**
 * Lightweight per-theme orthographic particle atmosphere:
 * - Strictly masked outside the board footprint in screen/projected space
 * - Appears fleetingly on staggered fade-in/fade-out lifecycles with quiet gaps
 */
export function createThemeAtmosphere(mode: WeatherMode, dpr: number): AtmosphereHandle {
  const spec = WEATHER_SPECS[mode];
  const count = spec.count;

  const positions = new Float32Array(count * 3);
  const basePos = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);
  const angles = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const cycleProg = new Float32Array(count);
  const cycleDur = new Float32Array(count);

  const cA = new THREE.Color(spec.baseColor);
  const cB = new THREE.Color(spec.altColor);

  for (let i = 0; i < count; i++) {
    const [x, z] = pickOuterPerimeterPoint();
    const y = MIN_BOUND_Y + Math.random() * (MAX_BOUND_Y - MIN_BOUND_Y);

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    basePos[i * 3] = x;
    basePos[i * 3 + 1] = y;
    basePos[i * 3 + 2] = z;

    sizes[i] = spec.sizeMin + Math.random() * (spec.sizeMax - spec.sizeMin);
    alphas[i] = 0.0;
    angles[i] = spec.tiltAngle + (spec.spinSpeed > 0 ? Math.random() * Math.PI * 2 : 0);
    phases[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.72 + Math.random() * 0.56;
    cycleDur[i] = spec.cycleMin + Math.random() * (spec.cycleMax - spec.cycleMin);
    cycleProg[i] = Math.random();

    const mixed = cA.clone().lerp(cB, Math.random());
    colors[i * 3] = mixed.r;
    colors[i * 3 + 1] = mixed.g;
    colors[i * 3 + 2] = mixed.b;
  }

  const geom = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const alphaAttr = new THREE.BufferAttribute(alphas, 1);
  const angleAttr = new THREE.BufferAttribute(angles, 1);
  geom.setAttribute('position', posAttr);
  geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geom.setAttribute('aAlpha', alphaAttr);
  geom.setAttribute('aAngle', angleAttr);
  geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const tex = makeSpriteTexture(mode);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: tex },
      uOpacity: { value: spec.opacity },
      uPixelRatio: { value: dpr },
      uCamCotXZ: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      attribute float aAngle;
      attribute vec3 aColor;
      uniform float uPixelRatio;
      uniform vec2 uCamCotXZ;
      varying float vAlpha;
      varying float vAngle;
      varying vec3 vColor;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        // Project onto y=0 plane along orthographic view ray so nothing ever appears over the board!
        vec2 gxz = wp.xz - wp.y * uCamCotXZ;
        float boardDist = max(abs(gxz.x), abs(gxz.y));
        float outside = smoothstep(5.45, 6.25, boardDist);
        vAlpha = aAlpha * outside;
        vAngle = aAngle;
        vColor = aColor;
        gl_Position = projectionMatrix * viewMatrix * wp;
        gl_PointSize = aSize * uPixelRatio;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uOpacity;
      varying float vAlpha;
      varying float vAngle;
      varying vec3 vColor;
      void main() {
        if (vAlpha < 0.01) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float s = sin(vAngle);
        float c = cos(vAngle);
        vec2 rot = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c) + vec2(0.5);
        vec4 texel = texture2D(uMap, rot);
        float alpha = texel.a * vAlpha * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(vColor * texel.rgb, alpha);
      }
    `,
  });

  const points = new THREE.Points(geom, mat);
  points.frustumCulled = false;

  const smoothstep01 = (edge0: number, edge1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

  const update = (time: number, dt: number, camCotX: number, camCotZ: number) => {
    mat.uniforms.uCamCotXZ.value.set(camCotX, camCotZ);
    const pArr = posAttr.array as Float32Array;
    const aArr = alphaAttr.array as Float32Array;
    const rArr = angleAttr.array as Float32Array;

    for (let i = 0; i < count; i++) {
      const sp = speeds[i];
      const ph = phases[i];
      const ix = i * 3;

      // Advance fleeting lifecycle; respawn cleanly in a fresh outer spot when entering a new cycle
      const prevProg = cycleProg[i];
      cycleProg[i] = (prevProg + dt / cycleDur[i]) % 1;
      if (cycleProg[i] < prevProg) {
        const [nx, nz] = pickOuterPerimeterPoint();
        const ny = MIN_BOUND_Y + Math.random() * (MAX_BOUND_Y - MIN_BOUND_Y);
        pArr[ix] = nx;
        pArr[ix + 1] = ny;
        pArr[ix + 2] = nz;
        basePos[ix] = nx;
        basePos[ix + 1] = ny;
        basePos[ix + 2] = nz;
      }

      // Fleeting visibility window: gently fades in, whispers past, fades out, then rests quietly
      const prog = cycleProg[i];
      if (prog > spec.duty) {
        aArr[i] = 0.0;
        continue;
      }

      pArr[ix] += spec.vx * sp * dt;
      pArr[ix + 1] += spec.vy * sp * dt;

      if (spec.swayAmp > 0) {
        if (spec.vy < -0.5) {
          pArr[ix] += Math.cos(time * spec.swayFreq + ph) * spec.swayAmp * dt;
        } else {
          pArr[ix + 1] += Math.sin(time * spec.swayFreq + ph) * spec.swayAmp * 0.45 * dt;
          pArr[ix + 2] = basePos[ix + 2] + Math.sin(time * spec.swayFreq * 0.8 + ph) * spec.swayAmp * 0.7;
        }
      }

      const lifeU = prog / spec.duty;
      const lifeEnv = Math.pow(Math.sin(lifeU * Math.PI), 1.45);
      const fx =
        smoothstep01(-MAX_BOUND_X - 0.6, -MAX_BOUND_X + 1.0, pArr[ix]) *
        (1.0 - smoothstep01(MAX_BOUND_X - 1.0, MAX_BOUND_X + 0.6, pArr[ix]));
      const fy =
        smoothstep01(MIN_BOUND_Y - 0.4, MIN_BOUND_Y + 0.7, pArr[ix + 1]) *
        (1.0 - smoothstep01(MAX_BOUND_Y - 0.7, MAX_BOUND_Y + 0.4, pArr[ix + 1]));
      const twinkle =
        mode === 'synth' || mode === 'bokeh' || mode === 'pollen'
          ? 0.62 + 0.38 * Math.sin(time * (mode === 'synth' ? 2.6 : 1.35) + ph)
          : 1.0;

      aArr[i] = lifeEnv * fx * fy * twinkle;

      if (spec.spinSpeed > 0) {
        rArr[i] += spec.spinSpeed * (i % 2 === 0 ? 1 : -1) * sp * dt;
      }
    }

    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
    if (spec.spinSpeed > 0) angleAttr.needsUpdate = true;
  };

  return {
    points,
    update,
    setPixelRatio: (nextDpr: number) => {
      mat.uniforms.uPixelRatio.value = nextDpr;
    },
    dispose: () => {
      geom.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}
