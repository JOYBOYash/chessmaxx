import * as THREE from 'three';
import type { Color, PieceSymbol } from 'chess.js';
import type { PieceSetId } from '../config/skins';
import {
  createCircusStripeTexture,
  createCraftGrainTexture,
  createFactionBaseTexture,
  createWoodTexture,
} from './proceduralTextures';

export interface SetMaterials {
  whiteBody: THREE.Material;
  whiteShade: THREE.Material;
  whiteAccent: THREE.Material;
  blackBody: THREE.Material;
  blackShade: THREE.Material;
  blackAccent: THREE.Material;
  whiteBaseTop: THREE.Material;
  blackBaseTop: THREE.Material;
  whiteBaseSide: THREE.Material;
  blackBaseSide: THREE.Material;
  whiteStripe?: THREE.Material;
  blackStripe?: THREE.Material;
  whiteOutline?: THREE.Material;
  blackOutline?: THREE.Material;
  edgeInk: THREE.LineBasicMaterial;
  eyeSclera: THREE.Material;
  eyePupil: THREE.Material;
  ginger: THREE.Material;
  santaRed: THREE.Material;
  pineGreen: THREE.Material;
  cream: THREE.Material;
  gold: THREE.Material;
  dispose: () => void;
}

/**
 * 7 completely distinct, textured, crisp-silhouetted flat stylized piece sets!
 * Zero overlapping palettes or close shades between any two sets:
 *   - classic   : Cream & Light Sage-Green vs Deep Forest Slate & Mint-Leaf (Staunton)
 *   - anime     : Frost Pearl + Cyan core vs Graphite + Coral-Amber core (helical spirals)
 *   - manga     : Pure Chalk White vs Jet Ink Black (@iShimaru cyber-mecha)
 *   - cartoon   : Soft Mint + Tangerine vs Cocoa-Plum + Sunny Lemon (animal cast)
 *   - hohoho    : Frost Cream + Candy Red vs Pine Green + Gold (holiday variety)
 *   - driftwood : Real Wood-Grain Blonde Maple vs Espresso Walnut (turned geometric + carved grooves)
 *   - circus    : Ivory & Coral-Red Stripes vs Midnight Teal & Turquoise Stripes (Ferris Wheel!)
 */
export function createUniversalSetMaterials(
  setId: PieceSetId,
  toonGrad: THREE.DataTexture,
): SetMaterials {
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const keepM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const keepT = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const makeTexToon = (hex: string, tex?: THREE.Texture, emHex?: string, emInt = 0) =>
    keepM(
      new THREE.MeshToonMaterial({
        color: tex ? '#ffffff' : hex,
        map: tex,
        gradientMap: toonGrad,
        emissive: emHex ? new THREE.Color(emHex) : new THREE.Color(0x000000),
        emissiveIntensity: emHex ? emInt : 0,
      }),
    );

  // Default: Classic (Light Green & Cream!)
  let wBody = '#f6f1de';
  let wGrain = '#d9d0b4';
  let wShade = '#67b556';
  let wAcc = '#3d8530';
  let bBody = '#273c33';
  let bGrain = '#16241e';
  let bShade = '#80d169';
  let bAcc = '#4ca638';
  let wBaseO = '#58a846';
  let wBaseI = '#38752d';
  let wBaseS = '#26521e';
  let bBaseO = '#2d473b';
  let bBaseI = '#182921';
  let bBaseS = '#0f1c16';
  let useOutline = false;
  let wOut = '#16241b';
  let bOut = '#d8f2d0';
  let edgeHex = '#233322';
  let wEm: string | undefined;
  let bEm: string | undefined;
  let wStripe: THREE.Material | undefined;
  let bStripe: THREE.Material | undefined;
  let wTex: THREE.Texture | undefined;
  let bTex: THREE.Texture | undefined;

  if (setId === 'anime') {
    wBody = '#e8f7ff';
    wGrain = '#bae6fd';
    wShade = '#0891b2';
    wAcc = '#06b6d4';
    bBody = '#2b3142';
    bGrain = '#1a1e29';
    bShade = '#ea580c';
    bAcc = '#ff7b54';
    wBaseO = '#06b6d4';
    wBaseI = '#164e63';
    wBaseS = '#083344';
    bBaseO = '#ff7b54';
    bBaseI = '#7c2d12';
    bBaseS = '#431407';
    edgeHex = '#0e2836';
    wEm = '#0891b2';
    bEm = '#c2410c';
    wTex = keepT(createCraftGrainTexture(wBody, wGrain, 11));
    bTex = keepT(createCraftGrainTexture(bBody, bGrain, 19));
  } else if (setId === 'manga') {
    wBody = '#ffffff';
    wGrain = '#d1d5db';
    wShade = '#c8cfd9';
    wAcc = '#111318';
    bBody = '#14171f';
    bGrain = '#2f3645';
    bShade = '#373e4d';
    bAcc = '#ffffff';
    wBaseO = '#ffffff';
    wBaseI = '#9aa3b2';
    wBaseS = '#2b313d';
    bBaseO = '#14171f';
    bBaseI = '#2d3340';
    bBaseS = '#4b5563';
    useOutline = true;
    wOut = '#050608';
    bOut = '#f8fafc';
    edgeHex = '#090b0f';
    wTex = keepT(createCraftGrainTexture(wBody, wGrain, 2));
    bTex = keepT(createCraftGrainTexture(bBody, bGrain, 4));
  } else if (setId === 'cartoon') {
    // Brand-new distinct playful Mint + Tangerine vs Deep Cocoa-Plum + Sunny Lemon!
    wBody = '#a8f0df';
    wGrain = '#6dd6bf';
    wShade = '#ff7f50';
    wAcc = '#e85d38';
    bBody = '#3d2c52';
    bGrain = '#241833';
    bShade = '#ffd43b';
    bAcc = '#fab005';
    wBaseO = '#ff7f50';
    wBaseI = '#b84221';
    wBaseS = '#7a2610';
    bBaseO = '#845ef7';
    bBaseI = '#4c2c96';
    bBaseS = '#2c185e';
    useOutline = true;
    wOut = '#1b2629';
    bOut = '#ffe066';
    edgeHex = '#1e1626';
    wTex = keepT(createCraftGrainTexture(wBody, wGrain, 7));
    bTex = keepT(createCraftGrainTexture(bBody, bGrain, 13));
  } else if (setId === 'hohoho') {
    wBody = '#fff7ea';
    wGrain = '#e6d3b5';
    wShade = '#d62828';
    wAcc = '#eab308';
    bBody = '#14532d';
    bGrain = '#0b361c';
    bShade = '#8b1e24';
    bAcc = '#facc15';
    wBaseO = '#d62828';
    wBaseI = '#7f1d1d';
    wBaseS = '#450a0a';
    bBaseO = '#15803d';
    bBaseI = '#052e16';
    bBaseS = '#021c0d';
    edgeHex = '#2e1a16';
    wTex = keepT(createCraftGrainTexture(wBody, wGrain, 21));
    bTex = keepT(createCraftGrainTexture(bBody, bGrain, 23));
  } else if (setId === 'driftwood') {
    // REAL procedural wood-grain blonde maple vs rich espresso walnut + carved groove contrast!
    wBody = '#edd8b2';
    wGrain = '#b58d56';
    wShade = '#8c6538';
    wAcc = '#5c4020';
    bBody = '#59331d';
    bGrain = '#241208';
    bShade = '#c49664';
    bAcc = '#1f0e06';
    wBaseO = '#d9bc8c';
    wBaseI = '#a6824e';
    wBaseS = '#6e522c';
    bBaseO = '#452514';
    bBaseI = '#241209';
    bBaseS = '#140904';
    edgeHex = '#2b190d';
    wTex = keepT(createWoodTexture({ baseHex: wBody, grainHex: '#cfa972', darkHex: wGrain, rings: 22, seed: 3 }));
    bTex = keepT(createWoodTexture({ baseHex: bBody, grainHex: '#7a482b', darkHex: bGrain, rings: 22, seed: 9 }));
  } else if (setId === 'circus') {
    // Carnival big-top! Ivory + Coral-Red stripes vs Midnight Teal + Turquoise stripes!
    wBody = '#fff7e8';
    wGrain = '#e63946';
    wShade = '#e63946';
    wAcc = '#f4a261';
    bBody = '#1d3557';
    bGrain = '#2ec4b6';
    bShade = '#2ec4b6';
    bAcc = '#e76f51';
    wBaseO = '#f4a261';
    wBaseI = '#c94c38';
    wBaseS = '#7d261b';
    bBaseO = '#e76f51';
    bBaseI = '#1d3557';
    bBaseS = '#0f1c30';
    edgeHex = '#1a1f2e';
    wStripe = makeTexToon('#ffffff', keepT(createCircusStripeTexture('#fff7e8', '#e63946', 8)));
    bStripe = makeTexToon('#ffffff', keepT(createCircusStripeTexture('#1d3557', '#2ec4b6', 8)));
    wTex = keepT(createCraftGrainTexture(wBody, '#eadbc2', 31));
    bTex = keepT(createCraftGrainTexture(bBody, '#122238', 37));
  } else {
    // Classic: subtle brushed cream stone & forest sage grain
    wTex = keepT(createCraftGrainTexture(wBody, wGrain, 15));
    bTex = keepT(createCraftGrainTexture(bBody, bGrain, 29));
  }

  const wBaseTex = keepT(createFactionBaseTexture(wBaseO, wBaseI, setId === 'manga' ? '#111318' : '#ffffff'));
  const bBaseTex = keepT(createFactionBaseTexture(bBaseO, bBaseI, setId === 'manga' ? '#ffffff' : '#fef3c7'));

  return {
    whiteBody: makeTexToon(wBody, wTex),
    whiteShade: makeTexToon(wShade),
    whiteAccent: makeTexToon(wAcc, undefined, wEm, 0.22),
    blackBody: makeTexToon(bBody, bTex),
    blackShade: makeTexToon(bShade),
    blackAccent: makeTexToon(bAcc, undefined, bEm, 0.22),
    whiteBaseTop: makeTexToon('#ffffff', wBaseTex),
    blackBaseTop: makeTexToon('#ffffff', bBaseTex),
    whiteBaseSide: makeTexToon(wBaseS),
    blackBaseSide: makeTexToon(bBaseS),
    whiteStripe: wStripe,
    blackStripe: bStripe,
    whiteOutline: useOutline ? keepM(new THREE.MeshBasicMaterial({ color: wOut, side: THREE.BackSide })) : undefined,
    blackOutline: useOutline ? keepM(new THREE.MeshBasicMaterial({ color: bOut, side: THREE.BackSide })) : undefined,
    edgeInk: keepM(new THREE.LineBasicMaterial({ color: edgeHex, transparent: true, opacity: setId === 'driftwood' ? 0.42 : 0.26 })),
    eyeSclera: keepM(new THREE.MeshBasicMaterial({ color: '#ffffff' })),
    eyePupil: keepM(new THREE.MeshBasicMaterial({ color: '#111318' })),
    ginger: makeTexToon('#b5743f', keepT(createCraftGrainTexture('#b5743f', '#824d23', 41))),
    santaRed: makeTexToon('#d62828'),
    pineGreen: makeTexToon('#166534'),
    cream: makeTexToon('#fff8ee'),
    gold: makeTexToon('#facc15'),
    dispose: () => {
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

function addPart(
  parent: THREE.Object3D,
  geom: THREE.BufferGeometry,
  mat: THREE.Material,
  castShadow: boolean,
  outline?: THREE.Material,
  outPad = 1.032,
  edgeInk?: THREE.LineBasicMaterial,
): THREE.Mesh {
  const m = new THREE.Mesh(geom, mat);
  m.castShadow = castShadow;
  m.receiveShadow = castShadow;
  parent.add(m);
  if (outline) {
    geom.computeBoundingBox();
    const c = new THREE.Vector3();
    geom.boundingBox?.getCenter(c);
    const o = new THREE.Mesh(geom, outline);
    o.position.copy(c).multiplyScalar(1 - outPad);
    o.scale.setScalar(outPad);
    m.add(o);
  }
  if (edgeInk) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geom, 32), edgeInk);
    m.add(e);
  }
  return m;
}

function lathe(pts: Array<[number, number]>): THREE.Vector2[] {
  return pts.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
}

function addEyes(parent: THREE.Object3D, mats: SetMaterials, y: number, z: number, spread: number, r = 0.048) {
  for (const side of [-1, 1]) {
    const sc = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mats.eyeSclera);
    sc.scale.set(1, 1.04, 0.45);
    sc.position.set(side * spread, y, z);
    parent.add(sc);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(r * 0.56, 8, 6), mats.eyePupil);
    pu.scale.set(1, 1, 0.4);
    pu.position.set(side * spread, y - r * 0.06, z + r * 0.34);
    parent.add(pu);
  }
}

function addPlinth(
  root: THREE.Group,
  setId: PieceSetId,
  baseTop: THREE.Material,
  baseSide: THREE.Material,
  accent: THREE.Material,
  out?: THREE.Material,
): number {
  if (setId === 'manga') {
    const bot = addPart(root, new THREE.BoxGeometry(0.8, 0.06, 0.8), baseSide, true, out, 1.028);
    bot.position.y = 0.03;
    const seam = addPart(root, new THREE.BoxGeometry(0.72, 0.02, 0.72), accent, false);
    seam.position.y = 0.068;
    const top = addPart(root, new THREE.BoxGeometry(0.68, 0.05, 0.68), baseTop, false, out, 1.028);
    top.position.y = 0.1;
    return 0.125;
  }
  const drum = addPart(root, new THREE.CylinderGeometry(0.4, 0.43, 0.075, 22), baseSide, true, out, 1.025);
  drum.position.y = 0.0375;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.385, 0.018, 22), baseTop);
  cap.position.y = 0.082;
  cap.receiveShadow = true;
  root.add(cap);
  return 0.09;
}

function addHelicalRibs(
  parent: THREE.Object3D,
  y0: number,
  height: number,
  rBot: number,
  rMid: number,
  rTop: number,
  turns: number,
  ribCount: number,
  ribRadius: number,
  bodyMat: THREE.Material,
  coreMat: THREE.Material,
) {
  // Inset core both vertically and radially so caps/chords never Z-fight with rings or spiral ribs!
  const yCore0 = y0 + 0.055;
  const yCore1 = y0 + height - 0.055;
  const coreH = Math.max(0.08, yCore1 - yCore0);
  addPart(
    parent,
    new THREE.LatheGeometry(
      lathe([
        [0.01, yCore0],
        [Math.max(0.04, rBot * 0.62), yCore0],
        [Math.max(0.04, rMid * 0.54), yCore0 + coreH * 0.52],
        [Math.max(0.04, rTop * 0.56), yCore1],
        [0.01, yCore1],
      ]),
      24,
    ),
    coreMat,
    false,
  );
  // Slight vertical offset from plinth cap & upper piece collars to prevent coplanar flickering
  const bRing = addPart(parent, new THREE.CylinderGeometry(rBot, rBot * 1.04, 0.064, 22), bodyMat, true);
  bRing.position.y = y0 + 0.04;
  const tRing = addPart(parent, new THREE.CylinderGeometry(rTop, rTop, 0.062, 22), bodyMat, false);
  tRing.position.y = y0 + height - 0.036;

  for (let i = 0; i < ribCount; i++) {
    const startAng = (i / ribCount) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const r = ((1 - t) * (1 - t) * rBot + 2 * (1 - t) * t * rMid + t * t * rTop) * 1.02;
      const a = startAng + t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y0 + 0.036 + t * (height - 0.072), Math.sin(a) * r));
    }
    addPart(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, ribRadius * 1.06, 8, false), bodyMat, i < 3);
  }
}

function addHelicalOnionDome(
  parent: THREE.Object3D,
  yBase: number,
  height: number,
  maxR: number,
  ribCount: number,
  bodyMat: THREE.Material,
  coreMat: THREE.Material,
) {
  // Recessed smooth inner dome so curved ribs wrap cleanly outside with zero Z-fighting
  const inner = addPart(parent, new THREE.SphereGeometry(maxR * 0.52, 18, 14), coreMat, false);
  inner.scale.set(1, height / (maxR * 1.45), 1);
  inner.position.y = yBase + height * 0.48;

  for (let i = 0; i < ribCount; i++) {
    const startAng = (i / ribCount) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const r = Math.sin(t * Math.PI) * maxR * 1.04 + (1 - t) * maxR * 0.34;
      const a = startAng + t * 1.1;
      pts.push(new THREE.Vector3(Math.cos(a) * r, yBase + 0.012 + t * (height - 0.024), Math.sin(a) * r));
    }
    addPart(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.036, 8, false), bodyMat, false);
  }
}

function buildStauntonKnight(
  root: THREE.Group,
  body: THREE.Material,
  shade: THREE.Material,
  accent: THREE.Material,
  out: THREE.Material | undefined,
  y0: number,
  style: 'staunton' | 'faceted' | 'minimal' | 'cyber' | 'cartoon' | 'reindeer',
  mats: SetMaterials,
) {
  const g = new THREE.Group();
  const s = new THREE.Shape();

  if (style === 'minimal') {
    s.moveTo(-0.22, 0);
    s.lineTo(-0.22, 0.86);
    s.quadraticCurveTo(-0.18, 0.96, 0.04, 0.96);
    s.lineTo(0.28, 0.92);
    s.lineTo(0.28, 0.56);
    s.lineTo(0.06, 0.56);
    s.lineTo(0.06, 0.38);
    s.lineTo(0.22, 0.24);
    s.lineTo(0.22, 0);
  } else if (style === 'faceted' || style === 'cyber') {
    s.moveTo(-0.24, 0);
    s.lineTo(-0.2, 0.58);
    s.lineTo(0.06, 0.92);
    s.lineTo(0.38, 0.62);
    s.lineTo(0.28, 0.44);
    s.lineTo(0.12, 0.5);
    s.lineTo(0.2, 0);
  } else {
    s.moveTo(-0.22, 0);
    s.bezierCurveTo(-0.28, 0.36, -0.14, 0.74, 0.05, 0.92);
    s.bezierCurveTo(0.14, 0.95, 0.23, 0.88, 0.34, 0.72);
    s.bezierCurveTo(0.42, 0.58, 0.38, 0.46, 0.25, 0.45);
    s.bezierCurveTo(0.16, 0.44, 0.14, 0.24, 0.19, 0);
  }
  s.closePath();

  const geom = new THREE.ExtrudeGeometry(s, {
    depth: style === 'minimal' ? 0.26 : 0.22,
    bevelEnabled: style !== 'faceted' && style !== 'cyber',
    bevelThickness: style === 'minimal' ? 0.02 : 0.036,
    bevelSize: style === 'minimal' ? 0.015 : 0.03,
    bevelSegments: style === 'minimal' ? 1 : 2,
    curveSegments: 14,
  });
  geom.translate(0, y0 + 0.14, style === 'minimal' ? -0.13 : -0.11);
  addPart(g, geom, body, true, out, 1.032, style === 'minimal' ? mats.edgeInk : undefined);

  if (style === 'cyber') {
    const ms = new THREE.Shape();
    ms.moveTo(-0.08, 0.88);
    ms.lineTo(-0.34, 0.74);
    ms.lineTo(-0.38, 0.18);
    ms.lineTo(-0.18, 0.26);
    ms.lineTo(-0.14, 0.66);
    ms.closePath();
    const mg = new THREE.ExtrudeGeometry(ms, { depth: 0.08, bevelEnabled: false });
    mg.translate(0, y0 + 0.14, -0.04);
    addPart(g, mg, accent, false, out);
  } else if (style !== 'minimal' && style !== 'faceted') {
    const mane = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, y0 + 1.02, 0),
      new THREE.Vector3(-0.2, y0 + 0.88, 0),
      new THREE.Vector3(-0.26, y0 + 0.6, 0),
      new THREE.Vector3(-0.22, y0 + 0.32, 0),
    ]);
    addPart(g, new THREE.TubeGeometry(mane, 12, 0.056, 8, false), shade, false, out);
  }

  if (style === 'reindeer') {
    for (const side of [-1, 1]) {
      const main = addPart(g, new THREE.CylinderGeometry(0.026, 0.036, 0.44, 6), mats.gold, false);
      main.position.set(-0.06, y0 + 1.24, side * 0.14);
      main.rotation.x = side * 0.48;
      main.rotation.z = 0.22;
      const b1 = addPart(g, new THREE.CylinderGeometry(0.02, 0.025, 0.22, 6), mats.gold, false);
      b1.position.set(0.06, y0 + 1.32, side * 0.22);
      b1.rotation.z = -0.7;
      b1.rotation.x = side * 0.3;
    }
    const nose = addPart(g, new THREE.SphereGeometry(0.082, 10, 8), mats.santaRed, false);
    nose.position.set(0.39, y0 + 0.68, 0);
  } else if (style !== 'minimal' && style !== 'faceted') {
    for (const side of [-1, 1]) {
      const ear = addPart(g, new THREE.ConeGeometry(0.048, 0.18, 6), body, false);
      ear.position.set(-0.06, y0 + 1.1, side * 0.09);
      ear.rotation.z = 0.2;
      ear.rotation.x = side * 0.24;
    }
  }

  if (style === 'cartoon' || style === 'reindeer') {
    for (const side of [-1, 1]) {
      const sc = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), mats.eyeSclera);
      sc.position.set(0.14, y0 + 0.82, side * 0.13);
      g.add(sc);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), mats.eyePupil);
      pu.position.set(0.165, y0 + 0.82, side * 0.155);
      g.add(pu);
    }
  }

  // Always face HIS RIGHT (local -X -> world +X for White, -X for Black)
  g.rotation.y = Math.PI;
  root.add(g);
}

/**
 * Builds ALL 7 distinct, textured, silhouette-crisp 3D chess piece sets!
 */
export function buildOrthoPiece3D(
  type: PieceSymbol,
  color: Color,
  setId: PieceSetId,
  mats: SetMaterials,
): THREE.Group {
  const root = new THREE.Group();
  root.userData = { type, color };
  const isW = color === 'w';
  const body = isW ? mats.whiteBody : mats.blackBody;
  const shade = isW ? mats.whiteShade : mats.blackShade;
  const accent = isW ? mats.whiteAccent : mats.blackAccent;
  const stripe = (isW ? mats.whiteStripe : mats.blackStripe) ?? shade;
  const baseTop = isW ? mats.whiteBaseTop : mats.blackBaseTop;
  const baseSide = isW ? mats.whiteBaseSide : mats.blackBaseSide;
  const out = isW ? mats.whiteOutline : mats.blackOutline;
  const edge = mats.edgeInk;

  const y0 = addPlinth(root, setId, baseTop, baseSide, accent, out);

  // ════════════════════════════════════════════════════════════════════
  // 1. CIRCUS — Carnival Big-Top & Spinning Ferris Wheel Knight!
  // ════════════════════════════════════════════════════════════════════
  if (setId === 'circus') {
    switch (type) {
      case 'p': {
        // Cute Carnival Jester / Clown Pawn (ruffled collar, red clown nose, striped party hat + pom-pom!)
        const tunic = addPart(
          root,
          new THREE.LatheGeometry(
            lathe([
              [0.01, y0], [0.26, y0], [0.27, y0 + 0.08], [0.22, y0 + 0.24],
              [0.16, y0 + 0.44], [0.01, y0 + 0.44],
            ]),
            18,
          ),
          stripe,
          true,
          undefined,
          1.03,
          edge,
        );
        void tunic;
        const ruff = addPart(root, new THREE.TorusGeometry(0.19, 0.055, 8, 16), body, false);
        ruff.rotation.x = Math.PI / 2;
        ruff.position.y = y0 + 0.45;
        const head = addPart(root, new THREE.SphereGeometry(0.17, 16, 12), mats.cream, true);
        head.position.y = y0 + 0.62;
        const nose = addPart(root, new THREE.SphereGeometry(0.052, 8, 6), shade, false);
        nose.position.set(0, y0 + 0.61, 0.165);
        addEyes(root, mats, y0 + 0.65, 0.145, 0.058, 0.03);
        const hat = addPart(root, new THREE.ConeGeometry(0.165, 0.34, 14), stripe, true, undefined, 1.03, edge);
        hat.position.set(0, y0 + 0.88, -0.02);
        hat.rotation.x = -0.18;
        const pom = addPart(root, new THREE.SphereGeometry(0.058, 10, 8), accent, false);
        pom.position.set(0, y0 + 1.05, -0.06);
        break;
      }
      case 'r': {
        // Striped Carousel / Cannon Column Tower
        const cyl = addPart(root, new THREE.CylinderGeometry(0.24, 0.29, 0.78, 18), stripe, true, undefined, 1.03, edge);
        cyl.position.y = y0 + 0.39;
        for (const ry of [0.24, 0.62]) {
          const ring = addPart(root, new THREE.TorusGeometry(0.265, 0.036, 8, 18), accent, false);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = y0 + ry;
        }
        const cap = addPart(root, new THREE.CylinderGeometry(0.31, 0.27, 0.2, 16), shade, true, undefined, 1.03, edge);
        cap.position.y = y0 + 0.88;
        break;
      }
      case 'n': {
        // Iconic London/Carnival Spoked FERRIS WHEEL (gently spins in render loop!)
        for (const s of [-1, 1]) {
          const leg = addPart(root, new THREE.CylinderGeometry(0.035, 0.055, 0.56, 8), accent, true);
          leg.position.set(s * 0.16, y0 + 0.26, 0);
          leg.rotation.z = s * 0.32;
        }
        const wheel = new THREE.Group();
        wheel.position.set(0, y0 + 0.72, 0);
        const rim = addPart(wheel, new THREE.TorusGeometry(0.36, 0.038, 8, 22), shade, true);
        void rim;
        const hub = addPart(wheel, new THREE.SphereGeometry(0.09, 10, 8), accent, false);
        void hub;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const spoke = addPart(wheel, new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6), body, false);
          spoke.rotation.z = a;
          const pod = addPart(wheel, new THREE.BoxGeometry(0.09, 0.09, 0.09), i % 2 === 0 ? body : accent, false);
          pod.position.set(Math.cos(a) * 0.39, Math.sin(a) * 0.39, 0);
        }
        root.add(wheel);
        break;
      }
      case 'b': {
        // Striped Big-Top Circus Tent + Fluttering Pennant Flag!
        const base = addPart(root, new THREE.CylinderGeometry(0.34, 0.36, 0.24, 16), body, true, undefined, 1.03, edge);
        base.position.y = y0 + 0.12;
        const tent = addPart(root, new THREE.ConeGeometry(0.39, 0.9, 16), stripe, true, undefined, 1.03, edge);
        tent.position.y = y0 + 0.68;
        const pole = addPart(root, new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), accent, false);
        pole.position.y = y0 + 1.24;
        const flag = addPart(root, new THREE.BoxGeometry(0.24, 0.12, 0.025), accent, false);
        flag.position.set(0.12, y0 + 1.32, 0);
        break;
      }
      case 'q': {
        // Grand Carousel Spire / Eiffel-Inspired Arch Tower Queen!
        const base = addPart(root, new THREE.CylinderGeometry(0.18, 0.33, 0.76, 12), body, true, undefined, 1.03, edge);
        base.position.y = y0 + 0.38;
        const deck = addPart(root, new THREE.CylinderGeometry(0.32, 0.26, 0.14, 14), stripe, true, undefined, 1.03, edge);
        deck.position.y = y0 + 0.8;
        const spire = addPart(root, new THREE.ConeGeometry(0.2, 0.56, 8), accent, true, undefined, 1.03, edge);
        spire.position.y = y0 + 1.15;
        const orb = addPart(root, new THREE.SphereGeometry(0.075, 10, 8), shade, false);
        orb.position.y = y0 + 1.46;
        break;
      }
      case 'k': {
        // Ringmaster Striped Top-Hat Sovereign!
        const torso = addPart(root, new THREE.CylinderGeometry(0.22, 0.3, 0.72, 16), body, true, undefined, 1.03, edge);
        torso.position.y = y0 + 0.36;
        const bow = addPart(root, new THREE.BoxGeometry(0.26, 0.09, 0.12), shade, false);
        bow.position.set(0, y0 + 0.68, 0.22);
        const brim = addPart(root, new THREE.CylinderGeometry(0.37, 0.37, 0.065, 20), accent, true, undefined, 1.03, edge);
        brim.position.y = y0 + 0.82;
        const hat = addPart(root, new THREE.CylinderGeometry(0.24, 0.22, 0.58, 18), stripe, true, undefined, 1.03, edge);
        hat.position.y = y0 + 1.14;
        const band = addPart(root, new THREE.CylinderGeometry(0.235, 0.235, 0.09, 18), accent, false);
        band.position.y = y0 + 0.9;
        const star = addPart(root, new THREE.OctahedronGeometry(0.11, 0), accent, false);
        star.position.y = y0 + 1.5;
        break;
      }
    }
    root.rotation.y = isW ? Math.PI : 0;
    return root;
  }

  // ════════════════════════════════════════════════════════════════════
  // 2. DRIFTWOOD — Textured Turned Wood Geometric Set + Carved Groove Bands!
  // ════════════════════════════════════════════════════════════════════
  if (setId === 'driftwood') {
    switch (type) {
      case 'p': {
        const p = addPart(root, new THREE.ConeGeometry(0.29, 0.74, 22), body, true, undefined, 1.03, edge);
        p.position.y = y0 + 0.37;
        const ring = addPart(root, new THREE.TorusGeometry(0.24, 0.025, 8, 22), shade, false);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y0 + 0.14;
        break;
      }
      case 'r': {
        addPart(
          root,
          new THREE.LatheGeometry(
            lathe([[0.01, y0], [0.3, y0], [0.27, y0 + 0.14], [0.19, y0 + 0.52], [0.29, y0 + 0.84], [0.29, y0 + 0.92], [0.01, y0 + 0.92]]),
            22,
          ),
          body,
          true,
          undefined,
          1.03,
          edge,
        );
        const groove = addPart(root, new THREE.TorusGeometry(0.2, 0.026, 8, 20), shade, false);
        groove.rotation.x = Math.PI / 2;
        groove.position.y = y0 + 0.52;
        break;
      }
      case 'n': {
        const ped = addPart(root, new THREE.CylinderGeometry(0.26, 0.29, 0.16, 20), body, true, undefined, 1.03, edge);
        ped.position.y = y0 + 0.08;
        const groove = addPart(root, new THREE.TorusGeometry(0.27, 0.024, 8, 20), shade, false);
        groove.rotation.x = Math.PI / 2;
        groove.position.y = y0 + 0.15;
        buildStauntonKnight(root, body, shade, accent, undefined, y0, 'minimal', mats);
        break;
      }
      case 'b': {
        const b = addPart(root, new THREE.ConeGeometry(0.29, 1.2, 22), body, true, undefined, 1.03, edge);
        b.position.y = y0 + 0.6;
        for (const [ry, rr] of [[0.2, 0.24], [0.68, 0.14]] as Array<[number, number]>) {
          const groove = addPart(root, new THREE.TorusGeometry(rr, 0.024, 8, 20), shade, false);
          groove.rotation.x = Math.PI / 2;
          groove.position.y = y0 + ry;
        }
        break;
      }
      case 'q': {
        addPart(
          root,
          new THREE.LatheGeometry(
            lathe([
              [0.01, y0], [0.33, y0], [0.22, y0 + 0.45], [0.18, y0 + 0.84],
              [0.31, y0 + 1.06], [0.29, y0 + 1.24], [0.21, y0 + 1.24], [0.18, y0 + 1.12], [0.01, y0 + 1.12],
            ]),
            24,
          ),
          body,
          true,
          undefined,
          1.03,
          edge,
        );
        const band = addPart(root, new THREE.TorusGeometry(0.22, 0.03, 8, 22), shade, false);
        band.rotation.x = Math.PI / 2;
        band.position.y = y0 + 0.94;
        break;
      }
      case 'k': {
        addPart(
          root,
          new THREE.LatheGeometry(
            lathe([
              [0.01, y0], [0.34, y0], [0.22, y0 + 0.5], [0.18, y0 + 0.92],
              [0.3, y0 + 1.16], [0.22, y0 + 1.32], [0.01, y0 + 1.34],
            ]),
            24,
          ),
          body,
          true,
          undefined,
          1.03,
          edge,
        );
        const band = addPart(root, new THREE.TorusGeometry(0.24, 0.032, 8, 22), shade, false);
        band.rotation.x = Math.PI / 2;
        band.position.y = y0 + 1.04;
        const cv = addPart(root, new THREE.BoxGeometry(0.085, 0.28, 0.08), shade, false, undefined, 1.03, edge);
        cv.position.y = y0 + 1.46;
        const ch = addPart(root, new THREE.BoxGeometry(0.24, 0.085, 0.08), shade, false, undefined, 1.03, edge);
        ch.position.y = y0 + 1.49;
        break;
      }
    }
    root.rotation.y = isW ? Math.PI : 0;
    return root;
  }

  // ════════════════════════════════════════════════════════════════════
  // 3. ANIME — Spiral-Ribbon Helical Set
  // ════════════════════════════════════════════════════════════════════
  if (setId === 'anime') {
    switch (type) {
      case 'p': {
        addHelicalRibs(root, y0, 0.56, 0.26, 0.14, 0.16, 0.45, 6, 0.036, body, accent);
        const ball = addPart(root, new THREE.SphereGeometry(0.19, 18, 14), body, true);
        ball.position.y = y0 + 0.72;
        break;
      }
      case 'r': {
        addHelicalRibs(root, y0, 0.84, 0.3, 0.21, 0.27, 0.45, 7, 0.04, body, accent);
        const cap = addPart(root, new THREE.CylinderGeometry(0.28, 0.28, 0.12, 22), body, true, undefined, 1.03, edge);
        cap.position.y = y0 + 0.908;
        break;
      }
      case 'n': {
        addHelicalRibs(root, y0, 0.28, 0.28, 0.25, 0.24, 0.35, 6, 0.036, body, accent);
        buildStauntonKnight(root, body, shade, accent, undefined, y0 + 0.148, 'faceted', mats);
        break;
      }
      case 'b': {
        addHelicalRibs(root, y0, 0.68, 0.28, 0.16, 0.19, 0.45, 7, 0.036, body, accent);
        addHelicalOnionDome(root, y0 + 0.68, 0.44, 0.21, 7, body, accent);
        const dot = addPart(root, new THREE.SphereGeometry(0.06, 10, 8), accent, false);
        dot.position.y = y0 + 1.18;
        break;
      }
      case 'q': {
        addHelicalRibs(root, y0, 1.24, 0.32, 0.16, 0.3, 0.55, 8, 0.038, body, accent);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const sp = addPart(root, new THREE.ConeGeometry(0.045, 0.14, 5), accent, false);
          sp.position.set(Math.cos(a) * 0.29, y0 + 1.28, Math.sin(a) * 0.29);
        }
        break;
      }
      case 'k': {
        addHelicalRibs(root, y0, 0.96, 0.33, 0.17, 0.25, 0.5, 8, 0.04, body, accent);
        addHelicalOnionDome(root, y0 + 0.96, 0.5, 0.27, 8, body, accent);
        const spire = addPart(root, new THREE.ConeGeometry(0.055, 0.24, 8), accent, false);
        spire.position.y = y0 + 1.56;
        break;
      }
    }
    root.rotation.y = isW ? Math.PI : 0;
    return root;
  }

  // ════════════════════════════════════════════════════════════════════
  // 4. MANGA — Stark B&W @iShimaru Cyber-Mecha
  // ════════════════════════════════════════════════════════════════════
  if (setId === 'manga') {
    switch (type) {
      case 'p': {
        const torso = addPart(root, new THREE.CylinderGeometry(0.14, 0.23, 0.54, 8), shade, true, out);
        torso.position.y = y0 + 0.27;
        const helm = addPart(root, new THREE.SphereGeometry(0.19, 14, 12), body, true, out);
        helm.scale.set(1.05, 0.9, 1.12);
        helm.position.set(0, y0 + 0.66, 0.02);
        const sh = addPart(root, new THREE.CylinderGeometry(0.21, 0.21, 0.055, 14), body, false, out);
        sh.rotation.x = Math.PI / 2;
        sh.position.set(-0.24, y0 + 0.42, 0.14);
        const blade = addPart(root, new THREE.ConeGeometry(0.09, 0.62, 4), body, false, out);
        blade.position.set(0.26, y0 + 0.58, 0.12);
        blade.rotation.z = -0.3;
        break;
      }
      case 'r': {
        const base = addPart(root, new THREE.CylinderGeometry(0.21, 0.29, 0.68, 8), shade, true, out);
        base.position.y = y0 + 0.34;
        const crown = addPart(root, new THREE.CylinderGeometry(0.27, 0.24, 0.26, 8), body, true, out);
        crown.position.y = y0 + 0.88;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          const m = addPart(root, new THREE.BoxGeometry(0.18, 0.18, 0.12), shade, false, out);
          m.position.set(Math.sin(a) * 0.22, y0 + 1.07, Math.cos(a) * 0.22);
          m.rotation.y = a;
        }
        break;
      }
      case 'n': {
        const ped = addPart(root, new THREE.CylinderGeometry(0.2, 0.28, 0.2, 8), shade, true, out);
        ped.position.y = y0 + 0.1;
        buildStauntonKnight(root, body, shade, accent, out, y0, 'cyber', mats);
        break;
      }
      case 'b': {
        const core = addPart(root, new THREE.CylinderGeometry(0.12, 0.24, 0.62, 8), shade, true, out);
        core.position.y = y0 + 0.31;
        const collar = addPart(root, new THREE.TorusGeometry(0.25, 0.06, 6, 12), body, false, out);
        collar.rotation.x = Math.PI / 2 - 0.52;
        collar.position.set(0, y0 + 0.62, -0.02);
        const mitre = addPart(root, new THREE.ConeGeometry(0.19, 0.52, 6), shade, true, out);
        mitre.position.y = y0 + 0.96;
        break;
      }
      case 'q': {
        const gown = addPart(root, new THREE.CylinderGeometry(0.11, 0.29, 0.9, 10), body, true, out);
        gown.position.y = y0 + 0.45;
        const haloRing = addPart(root, new THREE.TorusGeometry(0.35, 0.04, 6, 18), accent, false, out);
        haloRing.rotation.x = Math.PI / 2;
        haloRing.position.y = y0 + 0.28;
        const head = addPart(root, new THREE.SphereGeometry(0.15, 14, 12), shade, true, out);
        head.position.y = y0 + 1.04;
        for (const a of [-0.6, 0, 0.6]) {
          const sp = addPart(root, new THREE.ConeGeometry(0.048, 0.22, 4), body, false, out);
          sp.position.set(Math.sin(a) * 0.14, y0 + 1.24, 0);
          sp.rotation.z = -a * 0.5;
        }
        const pearl = addPart(root, new THREE.SphereGeometry(0.075, 10, 8), accent, false);
        pearl.position.y = y0 + 1.4;
        break;
      }
      case 'k': {
        const torso = addPart(root, new THREE.BoxGeometry(0.42, 0.88, 0.34), body, true, out);
        torso.position.y = y0 + 0.44;
        for (const s of [-1, 1]) {
          const pd = addPart(root, new THREE.BoxGeometry(0.22, 0.2, 0.32), shade, true, out);
          pd.position.set(s * 0.26, y0 + 0.88, 0);
          pd.rotation.z = s * -0.25;
        }
        const crown = addPart(root, new THREE.BoxGeometry(0.34, 0.22, 0.3), shade, true, out);
        crown.position.y = y0 + 1.12;
        const crossV = addPart(root, new THREE.BoxGeometry(0.11, 0.38, 0.11), accent, false, out);
        crossV.position.y = y0 + 1.44;
        const crossH = addPart(root, new THREE.BoxGeometry(0.34, 0.11, 0.11), accent, false, out);
        crossH.position.y = y0 + 1.48;
        const sword = addPart(root, new THREE.BoxGeometry(0.075, 1.0, 0.04), accent, false, out);
        sword.position.set(0.34, y0 + 0.78, 0.14);
        break;
      }
    }
    root.rotation.y = isW ? Math.PI : 0;
    return root;
  }

  // ════════════════════════════════════════════════════════════════════
  // 5. HOHOHO — Full Festive Holiday Variety
  // ════════════════════════════════════════════════════════════════════
  if (setId === 'hohoho') {
    switch (type) {
      case 'p': {
        const bodyG = addPart(root, new THREE.BoxGeometry(0.26, 0.38, 0.12), mats.ginger, true, undefined, 1.03, edge);
        bodyG.position.y = y0 + 0.36;
        const headG = addPart(root, new THREE.CylinderGeometry(0.18, 0.18, 0.12, 16), mats.ginger, true);
        headG.rotation.x = Math.PI / 2;
        headG.position.y = y0 + 0.68;
        const arms = addPart(root, new THREE.CapsuleGeometry(0.06, 0.44, 4, 8), mats.ginger, false);
        arms.rotation.z = Math.PI / 2;
        arms.position.y = y0 + 0.44;
        for (const s of [-0.08, 0.08]) {
          const leg = addPart(root, new THREE.CapsuleGeometry(0.055, 0.14, 4, 8), mats.ginger, false);
          leg.position.set(s, y0 + 0.12, 0);
        }
        for (const by of [0.3, 0.42]) {
          const btn = addPart(root, new THREE.SphereGeometry(0.036, 8, 6), isW ? mats.santaRed : mats.pineGreen, false);
          btn.position.set(0, y0 + by, 0.075);
        }
        addEyes(root, mats, y0 + 0.7, 0.075, 0.06, 0.032);
        break;
      }
      case 'r': {
        const boots = addPart(root, new THREE.CylinderGeometry(0.18, 0.22, 0.22, 14), mats.eyePupil, true);
        boots.position.y = y0 + 0.11;
        const coat = addPart(root, new THREE.CylinderGeometry(0.2, 0.22, 0.46, 14), isW ? mats.santaRed : mats.pineGreen, true);
        coat.position.y = y0 + 0.45;
        const belt = addPart(root, new THREE.CylinderGeometry(0.225, 0.225, 0.06, 14), mats.gold, false);
        belt.position.y = y0 + 0.36;
        const face = addPart(root, new THREE.SphereGeometry(0.165, 14, 12), mats.cream, true);
        face.position.y = y0 + 0.8;
        addEyes(root, mats, y0 + 0.82, 0.145, 0.055, 0.032);
        const shako = addPart(root, new THREE.CylinderGeometry(0.2, 0.21, 0.32, 14), mats.eyePupil, true);
        shako.position.y = y0 + 1.06;
        const badge = addPart(root, new THREE.SphereGeometry(0.05, 8, 6), mats.gold, false);
        badge.position.set(0, y0 + 1.06, 0.195);
        break;
      }
      case 'n': {
        const ped = addPart(root, new THREE.CylinderGeometry(0.22, 0.27, 0.2, 14), mats.ginger, true);
        ped.position.y = y0 + 0.1;
        buildStauntonKnight(root, mats.ginger, mats.eyePupil, mats.gold, undefined, y0, 'reindeer', mats);
        break;
      }
      case 'b': {
        const trunk = addPart(root, new THREE.CylinderGeometry(0.11, 0.14, 0.22, 10), mats.ginger, true);
        trunk.position.y = y0 + 0.11;
        for (const [r, h, ty] of [[0.34, 0.44, 0.36], [0.27, 0.4, 0.68], [0.19, 0.36, 0.96]] as Array<[number, number, number]>) {
          const cone = addPart(root, new THREE.ConeGeometry(r, h, 14), mats.pineGreen, true);
          cone.position.y = y0 + ty;
        }
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const b = addPart(root, new THREE.SphereGeometry(0.052, 8, 6), i % 2 === 0 ? mats.santaRed : mats.gold, false);
          b.position.set(Math.cos(a) * 0.23, y0 + 0.38 + (i % 3) * 0.22, Math.sin(a) * 0.23);
        }
        const star = addPart(root, new THREE.OctahedronGeometry(0.125, 0), mats.gold, false);
        star.position.y = y0 + 1.24;
        break;
      }
      case 'q': {
        const robe = addPart(root, new THREE.ConeGeometry(0.32, 0.96, 18), mats.cream, true);
        robe.position.y = y0 + 0.48;
        const head = addPart(root, new THREE.SphereGeometry(0.175, 16, 12), mats.cream, true);
        head.position.y = y0 + 1.06;
        for (const s of [-1, 1]) {
          const wing = addPart(root, new THREE.ConeGeometry(0.16, 0.64, 6), isW ? mats.gold : mats.cream, false);
          wing.scale.set(0.45, 1, 1.35);
          wing.position.set(s * 0.28, y0 + 0.88, -0.14);
          wing.rotation.z = s * -0.82;
          wing.rotation.x = -0.2;
        }
        const halo = addPart(root, new THREE.TorusGeometry(0.2, 0.032, 8, 18), mats.gold, false);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = y0 + 1.36;
        break;
      }
      case 'k': {
        const belly = addPart(root, new THREE.SphereGeometry(0.32, 16, 14), mats.santaRed, true);
        belly.scale.set(1.02, 1.2, 0.96);
        belly.position.y = y0 + 0.44;
        const belt = addPart(root, new THREE.TorusGeometry(0.31, 0.045, 8, 18), mats.eyePupil, false);
        belt.rotation.x = Math.PI / 2;
        belt.position.y = y0 + 0.44;
        const buckle = addPart(root, new THREE.BoxGeometry(0.14, 0.12, 0.08), mats.gold, false);
        buckle.position.set(0, y0 + 0.44, 0.31);
        const head = addPart(root, new THREE.SphereGeometry(0.19, 16, 12), mats.cream, true);
        head.position.y = y0 + 0.98;
        const beard = addPart(root, new THREE.SphereGeometry(0.19, 14, 12), mats.cream, false);
        beard.scale.set(1.08, 1.15, 0.72);
        beard.position.set(0, y0 + 0.84, 0.13);
        const brim = addPart(root, new THREE.TorusGeometry(0.19, 0.055, 8, 16), mats.cream, false);
        brim.rotation.x = Math.PI / 2;
        brim.position.y = y0 + 1.12;
        const hat = addPart(root, new THREE.ConeGeometry(0.19, 0.44, 14), mats.santaRed, true);
        hat.position.set(0, y0 + 1.32, -0.04);
        hat.rotation.x = -0.25;
        const pom = addPart(root, new THREE.SphereGeometry(0.068, 10, 8), mats.cream, false);
        pom.position.set(0, y0 + 1.5, -0.14);
        addEyes(root, mats, y0 + 1.0, 0.17, 0.065, 0.036);
        break;
      }
    }
    root.rotation.y = isW ? Math.PI : 0;
    return root;
  }

  // ════════════════════════════════════════════════════════════════════
  // 6. CARTOON — Animal Cast in NEW Mint/Tangerine vs Cocoa-Plum/Lemon!
  // ════════════════════════════════════════════════════════════════════
  if (setId === 'cartoon') {
    switch (type) {
      case 'p': {
        const ped = addPart(root, new THREE.CylinderGeometry(0.21, 0.26, 0.34, 16), body, true, out);
        ped.position.y = y0 + 0.17;
        const head = addPart(root, new THREE.SphereGeometry(0.22, 16, 14), body, true, out);
        head.position.y = y0 + 0.52;
        for (const s of [-1, 1]) {
          const ear = addPart(root, new THREE.CapsuleGeometry(0.058, 0.28, 6, 10), body, false, out);
          ear.position.set(s * 0.095, y0 + 0.84, -0.02);
          ear.rotation.z = s * -0.18;
        }
        const tail = addPart(root, new THREE.SphereGeometry(0.085, 10, 8), shade, false, out);
        tail.position.set(0, y0 + 0.19, -0.24);
        addEyes(root, mats, y0 + 0.54, 0.19, 0.078, 0.054);
        break;
      }
      case 'r': {
        const tow = addPart(root, new THREE.CylinderGeometry(0.18, 0.28, 0.62, 16), body, true, out);
        tow.position.y = y0 + 0.31;
        const head = addPart(root, new THREE.SphereGeometry(0.23, 16, 14), body, true, out);
        head.position.y = y0 + 0.78;
        for (const s of [-1, 1]) {
          const ear = addPart(root, new THREE.ConeGeometry(0.085, 0.2, 6), shade, false, out);
          ear.position.set(s * 0.14, y0 + 0.99, 0);
          ear.rotation.z = s * -0.22;
        }
        addEyes(root, mats, y0 + 0.8, 0.2, 0.082, 0.056);
        break;
      }
      case 'n': {
        const ped = addPart(root, new THREE.CylinderGeometry(0.22, 0.28, 0.2, 16), body, true, out);
        ped.position.y = y0 + 0.1;
        buildStauntonKnight(root, body, shade, accent, out, y0, 'cartoon', mats);
        break;
      }
      case 'b': {
        const robe = addPart(root, new THREE.ConeGeometry(0.24, 0.72, 16), body, true, out);
        robe.position.y = y0 + 0.36;
        const head = addPart(root, new THREE.SphereGeometry(0.21, 16, 14), body, true, out);
        head.position.y = y0 + 0.86;
        const beak = addPart(root, new THREE.ConeGeometry(0.09, 0.26, 8), shade, false, out);
        beak.rotation.x = Math.PI / 2;
        beak.position.set(0, y0 + 0.85, 0.24);
        addEyes(root, mats, y0 + 0.9, 0.18, 0.078, 0.052);
        break;
      }
      case 'q': {
        const dress = addPart(root, new THREE.CylinderGeometry(0.15, 0.28, 0.82, 18), body, true, out);
        dress.position.y = y0 + 0.41;
        const fan = addPart(root, new THREE.CircleGeometry(0.32, 14, 0, Math.PI), shade, false);
        fan.position.set(0, y0 + 0.42, -0.22);
        const head = addPart(root, new THREE.SphereGeometry(0.21, 16, 14), body, true, out);
        head.position.y = y0 + 1.0;
        const crown = addPart(root, new THREE.CylinderGeometry(0.22, 0.16, 0.16, 10), accent, false, out);
        crown.position.y = y0 + 1.18;
        addEyes(root, mats, y0 + 1.01, 0.185, 0.078, 0.054);
        break;
      }
      case 'k': {
        const robe = addPart(root, new THREE.CylinderGeometry(0.14, 0.27, 0.92, 16), body, true, out);
        robe.position.y = y0 + 0.46;
        const head = addPart(root, new THREE.SphereGeometry(0.21, 16, 14), body, true, out);
        head.position.y = y0 + 1.08;
        for (const s of [-1, 1]) {
          const ant = addPart(root, new THREE.CylinderGeometry(0.032, 0.042, 0.46, 8), shade, false, out);
          ant.position.set(s * 0.22, y0 + 1.38, 0);
          ant.rotation.z = s * -0.58;
        }
        const cross = addPart(root, new THREE.BoxGeometry(0.06, 0.22, 0.06), accent, false);
        cross.position.y = y0 + 1.38;
        addEyes(root, mats, y0 + 1.09, 0.185, 0.076, 0.054);
        break;
      }
    }
    root.rotation.y = isW ? Math.PI : 0;
    return root;
  }

  // ════════════════════════════════════════════════════════════════════
  // 7. CLASSIC — Light-Green & Cream Clean Layered Staunton Set!
  // ════════════════════════════════════════════════════════════════════
  switch (type) {
    case 'p': {
      addPart(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.29, y0], [0.3, y0 + 0.07], [0.21, y0 + 0.18],
            [0.13, y0 + 0.48], [0.18, y0 + 0.56], [0.1, y0 + 0.62], [0.01, y0 + 0.62],
          ]),
          22,
        ),
        body,
        true,
        undefined,
        1.03,
        edge,
      );
      const col = addPart(root, new THREE.TorusGeometry(0.16, 0.032, 8, 20), shade, false);
      col.rotation.x = Math.PI / 2;
      col.position.y = y0 + 0.56;
      const orb = addPart(root, new THREE.SphereGeometry(0.185, 18, 14), body, true);
      orb.position.y = y0 + 0.78;
      break;
    }

    case 'r': {
      addPart(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.32, y0], [0.33, y0 + 0.08], [0.25, y0 + 0.2],
            [0.21, y0 + 0.7], [0.31, y0 + 0.8], [0.32, y0 + 0.94],
            [0.22, y0 + 0.94], [0.22, y0 + 0.84], [0.01, y0 + 0.84],
          ]),
          24,
        ),
        body,
        true,
        undefined,
        1.03,
        edge,
      );
      const band = addPart(root, new THREE.TorusGeometry(0.255, 0.034, 8, 22), shade, false);
      band.rotation.x = Math.PI / 2;
      band.position.y = y0 + 0.78;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const m = addPart(root, new THREE.BoxGeometry(0.145, 0.16, 0.1), shade, false, undefined, 1.03, edge);
        m.position.set(Math.sin(a) * 0.255, y0 + 1.01, Math.cos(a) * 0.255);
        m.rotation.y = a;
      }
      break;
    }

    case 'n': {
      const ped = addPart(root, new THREE.CylinderGeometry(0.24, 0.31, 0.18, 20), shade, true);
      ped.position.y = y0 + 0.09;
      buildStauntonKnight(root, body, shade, accent, undefined, y0, 'staunton', mats);
      break;
    }

    case 'b': {
      addPart(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.31, y0], [0.32, y0 + 0.08], [0.22, y0 + 0.22],
            [0.135, y0 + 0.62], [0.22, y0 + 0.72], [0.16, y0 + 0.78],
            [0.24, y0 + 0.96], [0.16, y0 + 1.18], [0.05, y0 + 1.28], [0.01, y0 + 1.28],
          ]),
          22,
        ),
        body,
        true,
        undefined,
        1.03,
        edge,
      );
      const col = addPart(root, new THREE.TorusGeometry(0.2, 0.036, 8, 20), shade, false);
      col.rotation.x = Math.PI / 2;
      col.position.y = y0 + 0.73;
      const notch = addPart(root, new THREE.BoxGeometry(0.26, 0.048, 0.18), accent, false);
      notch.position.set(0.06, y0 + 1.04, 0.12);
      notch.rotation.z = 0.65;
      const fin = addPart(root, new THREE.SphereGeometry(0.075, 12, 10), shade, false);
      fin.position.y = y0 + 1.34;
      break;
    }

    case 'q': {
      addPart(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.34, y0], [0.35, y0 + 0.09], [0.24, y0 + 0.25],
            [0.155, y0 + 0.76], [0.26, y0 + 0.88], [0.2, y0 + 0.96],
            [0.32, y0 + 1.22], [0.2, y0 + 1.26], [0.01, y0 + 1.18],
          ]),
          24,
        ),
        body,
        true,
        undefined,
        1.03,
        edge,
      );
      const col = addPart(root, new THREE.TorusGeometry(0.24, 0.04, 8, 22), shade, false);
      col.rotation.x = Math.PI / 2;
      col.position.y = y0 + 0.88;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const p = addPart(root, new THREE.SphereGeometry(0.058, 10, 8), shade, false);
        p.position.set(Math.sin(a) * 0.28, y0 + 1.28, Math.cos(a) * 0.28);
      }
      const orb = addPart(root, new THREE.SphereGeometry(0.088, 12, 10), accent, false);
      orb.position.y = y0 + 1.34;
      break;
    }

    case 'k': {
      addPart(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.35, y0], [0.36, y0 + 0.1], [0.25, y0 + 0.28],
            [0.175, y0 + 0.82], [0.285, y0 + 0.96], [0.22, y0 + 1.04],
            [0.32, y0 + 1.32], [0.21, y0 + 1.4], [0.01, y0 + 1.42],
          ]),
          24,
        ),
        body,
        true,
        undefined,
        1.03,
        edge,
      );
      const col = addPart(root, new THREE.TorusGeometry(0.26, 0.042, 8, 22), shade, false);
      col.rotation.x = Math.PI / 2;
      col.position.y = y0 + 0.97;
      const cv = addPart(root, new THREE.BoxGeometry(0.095, 0.34, 0.09), shade, false, undefined, 1.03, edge);
      cv.position.y = y0 + 1.56;
      const ch = addPart(root, new THREE.BoxGeometry(0.28, 0.095, 0.09), shade, false, undefined, 1.03, edge);
      ch.position.y = y0 + 1.59;
      break;
    }
  }

  root.rotation.y = isW ? Math.PI : 0;
  return root;
}
