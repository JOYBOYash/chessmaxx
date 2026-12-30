import * as THREE from 'three';
import type { ThemeId } from '../config/skins';
import type { OrthoThemeColors } from './orthoThemes';
import { createFlowRibbonMaterial, type WeatherMode } from './themeAtmosphere';

export interface WindRibbonEntry {
  mat: THREE.ShaderMaterial;
  speed: number;
  phase: number;
  length: number;
}

export interface ThemePropsHandle {
  group: THREE.Group;
  flames: THREE.Object3D[];
  bobTargets: THREE.Object3D[];
  spinTargets: THREE.Object3D[];
  pulseLights: THREE.Mesh[];
  windRibbons: WindRibbonEntry[];
  weatherMode: WeatherMode;
  dispose: () => void;
}

const WING_TOP_Y = 0.02;
const WING_X = 5.86;

/**
 * Builds unique stylized 3D side & corner props matched to each theme.
 * Every side prop rests firmly on a solid stone wing extension fused directly
 * into the main board slab so nothing ever looks floating from any 360° angle.
 */
export function buildThemeProps(themeId: ThemeId, palette: OrthoThemeColors): ThemePropsHandle {
  const group = new THREE.Group();
  const flames: THREE.Object3D[] = [];
  const bobTargets: THREE.Object3D[] = [];
  const spinTargets: THREE.Object3D[] = [];
  const pulseLights: THREE.Mesh[] = [];
  const windRibbons: WindRibbonEntry[] = [];
  let weatherMode: WeatherMode = 'pollen';

  const geoms: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const keepG = <T extends THREE.BufferGeometry>(g: T): T => {
    geoms.push(g);
    return g;
  };
  const keepM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const makeStd = (color: string, roughness = 0.65, metalness = 0.08) =>
    keepM(new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  const makeGlow = (color: string, opacity = 0.96) =>
    keepM(new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity }));

  const inkMat = keepM(
    new THREE.LineBasicMaterial({ color: palette.inkHex, transparent: true, opacity: 0.44 }),
  );
  const wingTopMat = makeStd(palette.slabTop, 0.7, 0.04);
  const wingSideMat = makeStd(palette.slabSide, 0.78, 0.05);
  const wingDeepMat = makeStd(palette.slabDeep, 0.88, 0.03);

  const addMesh = (
    geom: THREE.BufferGeometry,
    mat: THREE.Material | THREE.Material[],
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = group,
    inkEdges = false,
  ) => {
    const m = new THREE.Mesh(keepG(geom), mat);
    m.position.set(x, y, z);
    m.castShadow = Array.isArray(mat) || !(mat instanceof THREE.MeshBasicMaterial);
    m.receiveShadow = true;
    parent.add(m);
    if (inkEdges) {
      const e = new THREE.LineSegments(keepG(new THREE.EdgesGeometry(geom, 24)), inkMat);
      e.position.copy(m.position);
      e.rotation.copy(m.rotation);
      parent.add(e);
    }
    return m;
  };

  // Solid fused stone wing pedestal matching the board deck — visible & grounded from ALL 360°!
  const addWingPedestal = (side: -1 | 1) => {
    const wMats = [wingSideMat, wingSideMat, wingTopMat, wingDeepMat, wingSideMat, wingSideMat];
    addMesh(new THREE.BoxGeometry(1.34, 0.54, 1.56), wMats, side * WING_X, -0.25, 0, group, true);
    addMesh(new THREE.BoxGeometry(1.16, 0.34, 1.32), wingDeepMat, side * (WING_X - 0.04), -0.66, 0, group, false);
    const cap = addMesh(new THREE.BoxGeometry(0.98, 0.14, 1.08), wingSideMat, side * WING_X, WING_TOP_Y + 0.07, 0, group, true);
    cap.receiveShadow = true;
  };

  const addCornerRocks = (color: string, corners: Array<[number, number]>, scaleH = 0.58) => {
    const rMat = makeStd(color, 0.68, 0.1);
    for (let i = 0; i < corners.length; i++) {
      const [cx, cz] = corners[i];
      const r = addMesh(new THREE.DodecahedronGeometry(0.36, 0), rMat, cx, 0.12, cz, group, true);
      r.scale.set(1.15, scaleH, 1.0);
      r.rotation.set(0.18 * i, i * 1.15, 0.1);
    }
  };

  // Sculpted stylized Chess Knight Statue helper for Classic Sunrise
  const addKnightStatue = (side: -1 | 1) => {
    const marble = makeStd('#ebe2cc', 0.66, 0.05);
    const trim = makeStd('#7c9e64', 0.62, 0.08);
    const bronze = makeStd('#a88446', 0.45, 0.32);

    const g = new THREE.Group();
    g.position.set(side * WING_X, WING_TOP_Y + 0.14, 0);
    g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    addMesh(new THREE.CylinderGeometry(0.36, 0.42, 0.16, 12), trim, 0, 0.08, 0, g, true);
    addMesh(new THREE.CylinderGeometry(0.3, 0.34, 0.1, 12), bronze, 0, 0.2, 0, g);
    // Chest / arched neck
    const chest = addMesh(new THREE.BoxGeometry(0.34, 0.48, 0.42), marble, 0, 0.46, -0.02, g, true);
    chest.rotation.x = 0.18;
    const neck = addMesh(new THREE.BoxGeometry(0.3, 0.42, 0.32), marble, 0, 0.78, -0.06, g, true);
    neck.rotation.x = -0.22;
    // Snout
    const muzzle = addMesh(new THREE.BoxGeometry(0.24, 0.22, 0.42), marble, 0, 0.9, 0.2, g, true);
    muzzle.rotation.x = 0.26;
    // Mane ridge
    const mane = addMesh(new THREE.BoxGeometry(0.11, 0.62, 0.18), trim, 0, 0.72, -0.22, g);
    mane.rotation.x = -0.18;
    // Sculpted ears
    for (const ex of [-0.085, 0.085]) {
      const ear = addMesh(new THREE.ConeGeometry(0.06, 0.2, 5), marble, ex, 1.12, -0.04, g);
      ear.rotation.x = -0.15;
    }
    group.add(g);
  };

  // Helper for minimalist curved Torii Shinto gates (Anime)
  const addToriiGate = (side: -1 | 1) => {
    const vermilion = makeStd('#df3e54', 0.56, 0.08);
    const slate = makeStd('#241824', 0.65, 0.14);
    const gold = makeStd('#e8bc54', 0.38, 0.42);

    const g = new THREE.Group();
    g.position.set(side * WING_X, WING_TOP_Y + 0.14, 0);
    g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    // Stone pillar bases + twin leaning pillars (hashira)
    for (const px of [-0.3, 0.3]) {
      addMesh(new THREE.CylinderGeometry(0.085, 0.105, 0.14, 10), slate, px, 0.07, 0, g, true);
      const pillar = addMesh(new THREE.CylinderGeometry(0.056, 0.07, 0.94, 10), vermilion, px * 0.97, 0.56, 0, g);
      pillar.rotation.z = px < 0 ? -0.045 : 0.045;
    }

    // Lower tie beam (nuki) + center plaque (gakuzuka)
    addMesh(new THREE.BoxGeometry(0.92, 0.072, 0.068), vermilion, 0, 0.78, 0, g, true);
    addMesh(new THREE.BoxGeometry(0.115, 0.17, 0.082), slate, 0, 0.9, 0, g);
    addMesh(new THREE.BoxGeometry(0.06, 0.11, 0.09), gold, 0, 0.9, 0, g);

    // Lower dark lintel (shimaki) + gently upturned curved top beam (kasagi) with clean gaps (zero Z-fighting)
    addMesh(new THREE.BoxGeometry(1.02, 0.064, 0.115), slate, 0, 0.99, 0, g, true);
    addMesh(new THREE.BoxGeometry(1.06, 0.076, 0.145), vermilion, 0, 1.064, 0, g, true);
    addMesh(new THREE.BoxGeometry(1.08, 0.028, 0.16), slate, 0, 1.12, 0, g);

    // Curved upturned outer wing tips cleanly joined past kasagi ends
    for (const s of [-1, 1]) {
      const tip = addMesh(new THREE.BoxGeometry(0.22, 0.072, 0.138), vermilion, s * 0.635, 1.095, 0, g);
      tip.rotation.z = s * 0.26;
      const tipCap = addMesh(new THREE.BoxGeometry(0.23, 0.028, 0.152), slate, s * 0.635, 1.148, 0, g);
      tipCap.rotation.z = s * 0.26;
    }

    group.add(g);
  };

  switch (themeId) {
    // ── 1. Classic Sunrise: Knight Statues + Mossy Garden Corner Stones ──
    case 'classic-sunrise': {
      weatherMode = 'pollen';
      for (const side of [-1, 1] as const) {
        addWingPedestal(side);
        addKnightStatue(side);
      }
      const bollard = makeStd('#d6ccb4', 0.7, 0.05);
      const cap = makeStd('#5f8f4e', 0.68, 0.04);
      for (const [cx, cz] of [[-5.06, -5.06], [5.06, 5.06]] as Array<[number, number]>) {
        addMesh(new THREE.CylinderGeometry(0.22, 0.28, 0.56, 8), bollard, cx, 0.28, cz, group, true);
        addMesh(new THREE.SphereGeometry(0.24, 10, 8), cap, cx, 0.62, cz);
      }
      addCornerRocks('#6b7561', [[5.06, -5.06], [-5.06, 5.06]], 0.58);
      break;
    }

    // ── 2. Modern Midnight: Minimalist Steel Arch Orbs + Stepped Slate Lanterns ──
    case 'modern-midnight': {
      weatherMode = 'bokeh';
      const slate = makeStd('#16233b', 0.48, 0.35);
      const steel = makeStd('#9db4d8', 0.28, 0.68);
      const corePearl = makeStd('#e2ecf7', 0.32, 0.35);
      const cyan = makeGlow('#38bdf8', 0.96);

      for (const side of [-1, 1] as const) {
        addWingPedestal(side);
        const g = new THREE.Group();
        g.position.set(side * WING_X, WING_TOP_Y + 0.14, 0);
        g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

        // Clean stepped architectural plinth
        addMesh(new THREE.BoxGeometry(0.66, 0.1, 0.54), slate, 0, 0.05, 0, g, true);
        addMesh(new THREE.BoxGeometry(0.46, 0.07, 0.38), steel, 0, 0.13, 0, g);

        // Sleek brushed-steel sculpture arch framing a suspended orb + cyan horizon halo
        const arch = addMesh(new THREE.TorusGeometry(0.48, 0.046, 12, 32), steel, 0, 0.64, 0, g);
        arch.rotation.y = 0;

        const orbGroup = new THREE.Group();
        orbGroup.position.set(0, 0.64, 0);
        orbGroup.userData = { baseY: 0.64, phase: side < 0 ? 0 : 1.7, noSpin: true };
        addMesh(new THREE.SphereGeometry(0.165, 18, 14), corePearl, 0, 0, 0, orbGroup);
        const halo = addMesh(new THREE.TorusGeometry(0.28, 0.024, 8, 28), cyan, 0, 0, 0, orbGroup);
        halo.rotation.x = Math.PI / 2 - 0.35;
        halo.rotation.y = 0.25;
        g.add(orbGroup);
        bobTargets.push(orbGroup);
        spinTargets.push(orbGroup);

        group.add(g);
      }

      // Minimalist architectural cube lanterns on opposite corners
      for (const [cx, cz] of [[-5.06, -5.06], [5.06, 5.06]] as Array<[number, number]>) {
        addMesh(new THREE.BoxGeometry(0.46, 0.14, 0.46), slate, cx, 0.07, cz, group, true);
        addMesh(new THREE.BoxGeometry(0.38, 0.07, 0.38), cyan, cx, 0.175, cz, group);
        addMesh(new THREE.BoxGeometry(0.46, 0.24, 0.46), slate, cx, 0.33, cz, group, true);
        addMesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), steel, cx, 0.47, cz, group);
      }
      addCornerRocks('#253552', [[5.06, -5.06], [-5.06, 5.06]], 0.48);
      break;
    }

    // ── 3. Anime: Shinto Torii Gates + Sakura Trees + Curved Flowing Gusty Winds ──
    case 'anime': {
      weatherMode = 'wind';
      const bark = makeStd('#3b2032', 0.82, 0.04);
      const bloomA = makeStd('#ff85b3', 0.72, 0.02);
      const bloomB = makeStd('#ffc2d9', 0.72, 0.02);

      for (const side of [-1, 1] as const) {
        addWingPedestal(side);
        addToriiGate(side);
      }

      for (const [cx, cz] of [[-5.06, -5.06], [5.06, 5.06]] as Array<[number, number]>) {
        const t = addMesh(new THREE.CylinderGeometry(0.08, 0.13, 0.56, 7), bark, cx, 0.28, cz);
        t.rotation.z = cx > 0 ? 0.16 : -0.16;
        addMesh(new THREE.DodecahedronGeometry(0.35, 1), bloomA, cx + (cx > 0 ? -0.1 : 0.1), 0.72, cz);
        addMesh(new THREE.DodecahedronGeometry(0.26, 1), bloomB, cx + (cx > 0 ? 0.18 : -0.18), 0.9, cz + 0.08);
        addMesh(new THREE.DodecahedronGeometry(0.22, 1), bloomB, cx, 1.04, cz - 0.1);
      }
      addCornerRocks('#452540', [[5.06, -5.06], [-5.06, 5.06]], 0.54);

      // Silky curved S-sweeping gust ribbons with smooth travelling draw-in / fade-out shader
      const gustSpecs: Array<{
        pts: Array<[number, number, number]>;
        radius: number;
        color: string;
        opacity: number;
        speed: number;
        phase: number;
        length: number;
      }> = [
        {
          pts: [[-6.8, 1.55, -6.2], [-3.5, 2.05, -5.1], [0.4, 1.65, -6.4], [4.2, 2.25, -4.8], [7.2, 1.75, -5.9]],
          radius: 0.036,
          color: '#fff2f7',
          opacity: 0.44,
          speed: 0.16,
          phase: 0.0,
          length: 0.44,
        },
        {
          pts: [[-7.2, 2.2, -2.4], [-5.6, 2.55, 0.6], [-6.7, 2.05, 3.6], [-4.4, 2.35, 6.2], [-1.0, 1.95, 6.8]],
          radius: 0.032,
          color: '#ffa8cc',
          opacity: 0.36,
          speed: 0.13,
          phase: 0.38,
          length: 0.48,
        },
        {
          pts: [[-3.8, 1.15, 6.2], [-0.2, 1.55, 5.1], [3.2, 1.18, 6.3], [6.4, 1.72, 4.4], [7.6, 1.35, 1.4]],
          radius: 0.038,
          color: '#fff0f6',
          opacity: 0.42,
          speed: 0.17,
          phase: 0.72,
          length: 0.42,
        },
        {
          pts: [[6.8, 2.3, 2.8], [5.4, 2.75, -0.4], [6.5, 2.25, -3.5], [3.8, 2.6, -6.0], [0.2, 2.15, -6.7]],
          radius: 0.03,
          color: '#ff96c0',
          opacity: 0.34,
          speed: 0.14,
          phase: 0.18,
          length: 0.46,
        },
        {
          pts: [[-6.2, 0.9, -4.6], [-5.0, 1.25, -1.8], [-5.9, 0.85, 1.2], [-4.6, 1.3, 4.0]],
          radius: 0.026,
          color: '#ffeef5',
          opacity: 0.32,
          speed: 0.19,
          phase: 0.55,
          length: 0.4,
        },
        {
          pts: [[6.0, 1.0, 4.6], [4.9, 1.4, 1.6], [6.0, 1.0, -1.6], [4.8, 1.38, -4.4]],
          radius: 0.026,
          color: '#ffb5d3',
          opacity: 0.32,
          speed: 0.15,
          phase: 0.84,
          length: 0.4,
        },
      ];

      for (const spec of gustSpecs) {
        const curve = new THREE.CatmullRomCurve3(spec.pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
        const mat = keepM(createFlowRibbonMaterial(spec.color, spec.opacity, spec.length));
        const ribbon = new THREE.Mesh(keepG(new THREE.TubeGeometry(curve, 44, spec.radius, 6, false)), mat);
        group.add(ribbon);
        windRibbons.push({ mat, speed: spec.speed, phase: spec.phase, length: spec.length });
      }
      break;
    }

    // ── 4. Manga: Sculpted Monochrome Oni Masks + Origami Crystal Spires + Ink Gusts ──
    case 'manga': {
      weatherMode = 'ink';
      const bladeW = makeStd('#f4f6fa', 0.56, 0.12);
      const bladeB = makeStd('#161922', 0.58, 0.16);
      const slateMid = makeStd('#3b4252', 0.62, 0.15);
      const glintW = makeGlow('#f8fafc', 1);
      const glintB = makeGlow('#090b10', 1);

      const addOniMask = (side: -1 | 1) => {
        // White porcelain Oni facing White side, Jet-ink Oni facing Black side!
        const isLightMask = side < 0;
        const shell = isLightMask ? bladeW : bladeB;
        const accent = isLightMask ? bladeB : bladeW;
        const eyeGlow = isLightMask ? glintW : glintW;

        const g = new THREE.Group();
        g.position.set(side * WING_X, WING_TOP_Y + 0.14, 0);
        g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

        // Clean carved stand plinth & rear riser post
        addMesh(new THREE.BoxGeometry(0.66, 0.12, 0.44), bladeB, 0, 0.06, 0, g, true);
        addMesh(new THREE.BoxGeometry(0.11, 0.44, 0.09), slateMid, 0, 0.34, -0.09, g, true);

        const m = new THREE.Group();
        m.position.set(0, 0.68, 0.03);
        m.rotation.x = -0.14;

        // Sculpted layered Oni face planes (broad fierce brow + tapered jaw + side ear crests)
        addMesh(new THREE.BoxGeometry(0.56, 0.48, 0.22), shell, 0, 0.06, 0, m, true);
        addMesh(new THREE.BoxGeometry(0.42, 0.24, 0.2), shell, 0, -0.22, 0.01, m, true);
        addMesh(new THREE.BoxGeometry(0.64, 0.12, 0.18), accent, 0, 0.25, 0.04, m);

        // Side ear fins / fierce flared cheek crests
        for (const s of [-1, 1]) {
          const ear = addMesh(new THREE.BoxGeometry(0.11, 0.26, 0.12), accent, s * 0.32, 0.04, -0.02, m);
          ear.rotation.z = s * -0.24;
          const cheek = addMesh(new THREE.BoxGeometry(0.09, 0.18, 0.06), accent, s * 0.22, -0.08, 0.12, m);
          cheek.rotation.z = s * 0.35;
        }

        // Forehead crest mark
        addMesh(new THREE.OctahedronGeometry(0.065, 0), accent, 0, 0.16, 0.13, m);

        // Fierce slanted brow ridges + dark recessed sockets + stark pinpoint eye glints
        for (const s of [-1, 1]) {
          const brow = addMesh(new THREE.BoxGeometry(0.21, 0.055, 0.08), accent, s * 0.145, 0.11, 0.145, m);
          brow.rotation.z = s * 0.32;
          const socket = addMesh(new THREE.BoxGeometry(0.145, 0.075, 0.05), glintB, s * 0.13, 0.035, 0.125, m);
          socket.rotation.z = s * 0.18;
          addMesh(new THREE.SphereGeometry(0.028, 8, 6), eyeGlow, s * 0.125, 0.035, 0.16, m);
        }

        // Broad sculpted Oni nose bridge
        addMesh(new THREE.BoxGeometry(0.11, 0.12, 0.09), accent, 0, -0.06, 0.14, m);

        // Wide snarling mouth recess + 4 sharp contrasting tusks/fangs!
        addMesh(new THREE.BoxGeometry(0.32, 0.11, 0.06), isLightMask ? glintB : slateMid, 0, -0.21, 0.125, m);
        for (const [fx, fy, up] of [
          [-0.12, -0.21, true],
          [0.12, -0.21, true],
          [-0.055, -0.17, false],
          [0.055, -0.17, false],
        ] as Array<[number, number, boolean]>) {
          const fang = addMesh(
            new THREE.ConeGeometry(up ? 0.034 : 0.024, up ? 0.12 : 0.075, 5),
            bladeW,
            fx,
            fy,
            0.16,
            m,
          );
          if (!up) fang.rotation.x = Math.PI;
          else fang.rotation.z = fx < 0 ? 0.18 : -0.18;
        }

        // Twin fierce swept demon horns curving upward from the forehead!
        for (const s of [-1, 1]) {
          const hBase = addMesh(new THREE.ConeGeometry(0.088, 0.28, 7), accent, s * 0.19, 0.42, 0.02, m);
          hBase.rotation.z = s * -0.28;
          hBase.rotation.x = 0.16;
          const hTip = addMesh(new THREE.ConeGeometry(0.048, 0.22, 7), shell, s * 0.26, 0.62, 0.05, m);
          hTip.rotation.z = s * -0.12;
          hTip.rotation.x = 0.26;
        }

        g.add(m);
        group.add(g);
      };

      for (const side of [-1, 1] as const) {
        addWingPedestal(side);
        addOniMask(side);
      }
      for (const [cx, cz] of [[-5.06, -5.06], [5.06, 5.06]] as Array<[number, number]>) {
        const sp1 = addMesh(new THREE.ConeGeometry(0.26, 1.08, 4), bladeB, cx, 0.54, cz, group, true);
        sp1.rotation.y = Math.PI / 4;
        const sp2 = addMesh(new THREE.ConeGeometry(0.17, 0.72, 4), bladeW, cx + (cx > 0 ? -0.2 : 0.2), 0.36, cz + 0.15, group, true);
        sp2.rotation.z = cx > 0 ? 0.2 : -0.2;
      }
      addCornerRocks('#252933', [[5.06, -5.06], [-5.06, 5.06]], 0.55);

      // Subtle monochrome curved wind arcs framing the manga perimeter
      const inkGusts: Array<Array<[number, number, number]>> = [
        [[-6.8, 1.7, -5.6], [-2.5, 2.05, -6.2], [2.4, 1.6, -5.3], [6.6, 1.95, -6.1]],
        [[6.4, 1.35, 5.7], [2.0, 1.7, 6.4], [-2.6, 1.25, 5.4], [-6.5, 1.65, 6.0]],
      ];
      inkGusts.forEach((pts, i) => {
        const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
        const len = 0.38;
        const mat = keepM(createFlowRibbonMaterial('#f1f5f9', 0.22, len));
        group.add(new THREE.Mesh(keepG(new THREE.TubeGeometry(curve, 36, 0.022, 5, false)), mat));
        windRibbons.push({ mat, speed: 0.15 + i * 0.03, phase: i * 0.5, length: len });
      });
      break;
    }

    // ── 5. Cartoon: Cute Bobbing Ghosts with Googly Eyes + Puffy Bushes + Bubbles ──
    case 'cartoon': {
      weatherMode = 'bubbles';
      const sheet = makeStd('#f9fbff', 0.7, 0.02);
      const sclera = makeGlow('#ffffff', 1);
      const pupil = makeStd('#111827', 0.35, 0.1);
      const blush = makeStd('#ff8fa3', 0.7, 0.02);
      const bushA = makeStd('#58cc02', 0.72, 0.02);
      const bushB = makeStd('#82e034', 0.72, 0.02);

      for (const side of [-1, 1] as const) {
        addWingPedestal(side);
        const g = new THREE.Group();
        const baseY = WING_TOP_Y + 0.62;
        g.position.set(side * WING_X, baseY, 0);
        g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        g.userData = { baseY, phase: side < 0 ? 0 : Math.PI * 0.9, isGhost: true };

        // Round plump sheet body + playful wavy hem nubs
        addMesh(new THREE.SphereGeometry(0.38, 16, 14), sheet, 0, 0.22, 0, g);
        addMesh(new THREE.CylinderGeometry(0.38, 0.42, 0.44, 16), sheet, 0, 0, 0, g);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          addMesh(new THREE.SphereGeometry(0.14, 10, 8), sheet, Math.cos(a) * 0.28, -0.22, Math.sin(a) * 0.28, g);
        }
        // Cute tiny side stub arms
        for (const s of [-1, 1]) {
          const arm = addMesh(new THREE.SphereGeometry(0.13, 10, 8), sheet, s * 0.42, 0.06, 0.08, g);
          arm.scale.set(1.1, 0.8, 0.8);
        }
        // Big hilarious googly eyes!
        for (const [ex, off] of [[-0.14, 0.03], [0.14, -0.025]] as Array<[number, number]>) {
          addMesh(new THREE.SphereGeometry(0.135, 12, 10), sclera, ex, 0.26, 0.34, g);
          addMesh(new THREE.SphereGeometry(0.062, 10, 8), pupil, ex + off, 0.25 + off * 0.5, 0.45, g);
        }
        // Rosy blush cheeks
        for (const bx of [-0.25, 0.25]) {
          addMesh(new THREE.SphereGeometry(0.055, 8, 6), blush, bx, 0.14, 0.34, g);
        }

        group.add(g);
        bobTargets.push(g);
      }

      for (const [cx, cz] of [[-5.06, -5.06], [5.06, 5.06]] as Array<[number, number]>) {
        addMesh(new THREE.SphereGeometry(0.32, 12, 10), bushA, cx, 0.22, cz);
        addMesh(new THREE.SphereGeometry(0.23, 12, 10), bushB, cx + 0.22, 0.18, cz + 0.12);
        addMesh(new THREE.SphereGeometry(0.22, 12, 10), bushB, cx - 0.18, 0.28, cz - 0.12);
      }
      addCornerRocks('#d99b52', [[5.06, -5.06], [-5.06, 5.06]], 0.56);
      break;
    }

    // ── 6. Synth Neon: Spinning DJ Disco Balls + Floating Neon Crystals + Star Glints ──
    case 'synth-neon': {
      weatherMode = 'synth';
      const hull = makeStd('#1a1636', 0.42, 0.48);
      const chrome = makeStd('#cbd5e1', 0.2, 0.85);
      const neonCyan = makeGlow('#22d3ee', 0.98);
      const neonPink = makeGlow('#ff4fa3', 0.98);
      const neonYellow = makeGlow('#ffe066', 0.98);

      for (const side of [-1, 1] as const) {
        addWingPedestal(side);
        const px = side * WING_X;
        // Sleek DJ truss cradle seated firmly on wing pedestal
        addMesh(new THREE.CylinderGeometry(0.32, 0.38, 0.18, 8), hull, px, WING_TOP_Y + 0.23, 0, group, true);
        addMesh(new THREE.CylinderGeometry(0.06, 0.08, 0.42, 8), chrome, px, WING_TOP_Y + 0.48, 0, group);
        const ring = addMesh(new THREE.TorusGeometry(0.46, 0.035, 8, 22), side < 0 ? neonCyan : neonPink, px, WING_TOP_Y + 0.98, 0);
        ring.rotation.x = Math.PI / 2 - 0.22;

        // Sparkling DJ Disco Ball!
        const ballGroup = new THREE.Group();
        ballGroup.position.set(px, WING_TOP_Y + 0.98, 0);
        addMesh(new THREE.IcosahedronGeometry(0.34, 1), chrome, 0, 0, 0, ballGroup, true);
        const tileColors = [neonCyan, neonPink, neonYellow];
        for (let i = 0; i < 18; i++) {
          const phi = Math.acos(1 - (2 * (i + 0.5)) / 18);
          const theta = Math.PI * (1 + Math.sqrt(5)) * i;
          const pip = addMesh(
            new THREE.BoxGeometry(0.09, 0.09, 0.04),
            tileColors[i % tileColors.length],
            Math.sin(phi) * Math.cos(theta) * 0.345,
            Math.cos(phi) * 0.345,
            Math.sin(phi) * Math.sin(theta) * 0.345,
            ballGroup,
          );
          pip.lookAt(0, 0, 0);
          pulseLights.push(pip);
        }
        group.add(ballGroup);
        spinTargets.push(ballGroup);
      }

      for (const [cx, cz] of [[-5.06, -5.06], [5.06, 5.06]] as Array<[number, number]>) {
        addMesh(new THREE.CylinderGeometry(0.38, 0.44, 0.14, 6), hull, cx, 0.07, cz, group, true);
        const crystal = addMesh(new THREE.OctahedronGeometry(0.26, 0), cx < 0 ? neonPink : neonCyan, cx, 0.72, cz);
        crystal.userData = { baseY: 0.72, phase: cx > 0 ? 1.2 : 0.3 };
        bobTargets.push(crystal);
      }
      addCornerRocks('#352157', [[5.06, -5.06], [-5.06, 5.06]], 0.56);
      break;
    }

    // ── 7. Iceland Tactics: Solid Wing Fire Braziers + Glacier Clusters + Falling Hail ──
    case 'iceland-tactics': {
      weatherMode = 'hail';
      const iron = makeStd('#39414f', 0.46, 0.58);
      const flameOuter = makeGlow('#ff8a24', 0.92);
      const flameInner = makeGlow('#fff3a1', 0.96);
      const iceA = makeStd('#7dd3fc', 0.25, 0.18);
      const iceB = makeStd('#d8f0ff', 0.28, 0.1);

      for (const side of [-1, 1] as const) {
        addWingPedestal(side);
        const px = side * WING_X;
        addMesh(new THREE.CylinderGeometry(0.14, 0.22, 0.48, 8), iron, px, WING_TOP_Y + 0.38, 0, group, true);
        addMesh(new THREE.CylinderGeometry(0.38, 0.2, 0.24, 12), iron, px, WING_TOP_Y + 0.7, 0, group);
        const outer = addMesh(new THREE.ConeGeometry(0.25, 0.68, 10), flameOuter, px, WING_TOP_Y + 1.1, 0);
        const inner = addMesh(new THREE.ConeGeometry(0.13, 0.42, 8), flameInner, px, WING_TOP_Y + 1.02, 0);
        flames.push(outer, inner);
      }

      for (const [cx, cz] of [[-5.06, -5.06], [5.06, 5.06]] as Array<[number, number]>) {
        const s1 = addMesh(new THREE.ConeGeometry(0.28, 1.05, 5), iceA, cx, 0.52, cz, group, true);
        s1.rotation.z = cx > 0 ? -0.14 : 0.14;
        const s2 = addMesh(new THREE.ConeGeometry(0.2, 0.68, 5), iceB, cx + (cx > 0 ? -0.22 : 0.22), 0.34, cz + 0.15);
        s2.rotation.z = cx > 0 ? 0.28 : -0.28;
      }
      addCornerRocks('#546a78', [[5.06, -5.06], [-5.06, 5.06]], 0.6);
      break;
    }

    // ── 8. Christmas Vibe: Glowing Pulsing Trees + Gifts + Falling Snowflakes ──
    case 'christmas-vibe': {
      weatherMode = 'snow';
      const gold = makeStd('#d9a426', 0.38, 0.45);
      const trunk = makeStd('#6e4228', 0.86, 0.02);
      const pineA = makeStd('#1b633c', 0.76, 0.02);
      const pineB = makeStd('#25804f', 0.76, 0.02);
      const snow = makeStd('#f8fafc', 0.7, 0.02);
      const redGift = makeStd('#d92638', 0.55, 0.06);
      const greenGift = makeStd('#229954', 0.55, 0.06);
      const bulbColors = [
        makeGlow('#ffd84d', 1),
        makeGlow('#ff4d5e', 1),
        makeGlow('#5ce6ff', 1),
        makeGlow('#fffdf0', 1),
      ];

      const addLitTree = (x: number, baseY: number, z: number, scale = 1.0) => {
        const g = new THREE.Group();
        g.position.set(x, baseY, z);
        g.scale.setScalar(scale);

        addMesh(new THREE.CylinderGeometry(0.11, 0.15, 0.36, 8), trunk, 0, 0.18, 0, g);
        addMesh(new THREE.ConeGeometry(0.56, 0.64, 8), pineA, 0, 0.56, 0, g);
        addMesh(new THREE.ConeGeometry(0.45, 0.56, 8), pineB, 0, 0.94, 0, g);
        addMesh(new THREE.ConeGeometry(0.32, 0.46, 8), pineA, 0, 1.28, 0, g);
        addMesh(new THREE.ConeGeometry(0.19, 0.24, 8), snow, 0, 1.48, 0, g);
        const star = addMesh(new THREE.OctahedronGeometry(0.13, 0), bulbColors[0], 0, 1.7, 0, g);
        pulseLights.push(star);

        // Ring of glowing pulsing fairy-light bulbs around each tier!
        const tiers: Array<[number, number, number]> = [
          [0.48, 0.44, 6],
          [0.37, 0.82, 5],
          [0.24, 1.18, 4],
        ];
        let bi = 0;
        for (const [rad, ty, cnt] of tiers) {
          for (let i = 0; i < cnt; i++) {
            const a = (i / cnt) * Math.PI * 2 + ty;
            const bulb = addMesh(
              new THREE.SphereGeometry(0.062, 8, 6),
              bulbColors[bi % bulbColors.length],
              Math.cos(a) * rad,
              ty,
              Math.sin(a) * rad,
              g,
            );
            bulb.userData = { phase: bi * 0.85 };
            pulseLights.push(bulb);
            bi++;
          }
        }
        group.add(g);
      };

      for (const side of [-1, 1] as const) {
        addWingPedestal(side);
        addLitTree(side * WING_X, WING_TOP_Y + 0.14, 0, 1.0);
      }

      for (const [cx, cz] of [[-5.06, -5.06], [5.06, 5.06]] as Array<[number, number]>) {
        addLitTree(cx, 0.0, cz, 0.78);
      }

      for (const [idx, [cx, cz]] of ([[5.06, -5.06], [-5.06, 5.06]] as Array<[number, number]>).entries()) {
        const gMat = idx === 0 ? redGift : greenGift;
        addMesh(new THREE.BoxGeometry(0.48, 0.38, 0.48), gMat, cx, 0.19, cz, group, true);
        addMesh(new THREE.BoxGeometry(0.52, 0.09, 0.12), gold, cx, 0.22, cz);
        addMesh(new THREE.BoxGeometry(0.12, 0.09, 0.52), gold, cx, 0.22, cz);
      }
      break;
    }
  }

  return {
    group,
    flames,
    bobTargets,
    spinTargets,
    pulseLights,
    windRibbons,
    weatherMode,
    dispose: () => {
      for (const g of geoms) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
