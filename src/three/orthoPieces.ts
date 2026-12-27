import * as THREE from 'three';
import type { Color, PieceSymbol } from 'chess.js';
import type { PieceSetId } from '../config/skins';
import { createFactionBaseTexture } from './proceduralTextures';

export interface SetMaterials {
  whiteBody: THREE.Material;
  whiteShade: THREE.Material;
  blackBody: THREE.Material;
  blackShade: THREE.Material;
  whiteTrim: THREE.Material;
  blackTrim: THREE.Material;
  whiteGlow: THREE.Material;
  blackGlow: THREE.Material;
  whiteBaseTop: THREE.Material;
  blackBaseTop: THREE.Material;
  whiteBaseSide: THREE.Material;
  blackBaseSide: THREE.Material;
  whiteOutline?: THREE.Material;
  blackOutline?: THREE.Material;
  metalSteel: THREE.Material;
  eyeSclera: THREE.Material;
  eyePupil: THREE.Material;
  accentGreen: THREE.Material;
  accentRed: THREE.Material;
  accentFur: THREE.Material;
  dispose: () => void;
}

/**
 * Clean studio-grade satin/ceramic & toon material suites for all 6 piece sets.
 * Uses smooth reflections and crisp color blocking with zero drifted outline artifacts.
 * Manga alone adds tightly centered comic outlines for stark monochrome contrast.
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

  let wBodyHex = '#f5f0e6';
  let wShadeHex = '#2f72e0';
  let bBodyHex = '#3c4559';
  let bShadeHex = '#b82e43';
  let wTrimHex = '#f2be42';
  let bTrimHex = '#e6ad3a';
  let wGlowHex = '#62ebff';
  let bGlowHex = '#ff5978';
  let wBaseOuter = '#3488f2';
  let wBaseInner = '#16458a';
  let wBaseSideHex = '#0f3063';
  let bBaseOuter = '#e0384b';
  let bBaseInner = '#751523';
  let bBaseSideHex = '#4f0c16';
  let useMangaOutline = false;
  let wOutlineHex = '#050608';
  let bOutlineHex = '#f8fafc';
  let roughness = 0.28;
  let metalness = 0.06;

  if (setId === 'anime') {
    wBodyHex = '#f8fcff';
    wShadeHex = '#29b8f5';
    bBodyHex = '#364166';
    bShadeHex = '#d13674';
    wTrimHex = '#88efff';
    bTrimHex = '#ff70a3';
    wGlowHex = '#52f7ff';
    bGlowHex = '#ff5994';
    wBaseOuter = '#2cc9f5';
    wBaseInner = '#1250a6';
    wBaseSideHex = '#092e66';
    bBaseOuter = '#ff4b82';
    bBaseInner = '#7d1035';
    bBaseSideHex = '#4f0720';
    roughness = 0.34;
  } else if (setId === 'manga') {
    wBodyHex = '#ffffff';
    wShadeHex = '#c5cdd9';
    bBodyHex = '#1f242e';
    bShadeHex = '#464e61';
    wTrimHex = '#181b22';
    bTrimHex = '#f8fafc';
    wGlowHex = '#e2e8f0';
    bGlowHex = '#ffffff';
    wBaseOuter = '#f8fafc';
    wBaseInner = '#b5bec9';
    wBaseSideHex = '#495263';
    bBaseOuter = '#0e1017';
    bBaseInner = '#2f3545';
    bBaseSideHex = '#4b5469';
    useMangaOutline = true;
    roughness = 0.42;
  } else if (setId === 'cartoon') {
    wBodyHex = '#fff3db';
    wShadeHex = '#ff9447';
    bBodyHex = '#752639';
    bShadeHex = '#471321';
    wTrimHex = '#ffd644';
    bTrimHex = '#f7c239';
    wGlowHex = '#52f78e';
    bGlowHex = '#ff7085';
    wBaseOuter = '#ffcf2e';
    wBaseInner = '#db8c00';
    wBaseSideHex = '#945c00';
    bBaseOuter = '#f54257';
    bBaseInner = '#941827';
    bBaseSideHex = '#610a16';
    roughness = 0.2;
  } else if (setId === 'hohoho') {
    wBodyHex = '#fff5e8';
    wShadeHex = '#e02f3f';
    bBodyHex = '#234a3a';
    bShadeHex = '#156e46';
    wTrimHex = '#f5c654';
    bTrimHex = '#edb840';
    wGlowHex = '#ffe885';
    bGlowHex = '#ff5454';
    wBaseOuter = '#e63344';
    wBaseInner = '#941524';
    wBaseSideHex = '#610915';
    bBaseOuter = '#259155';
    bBaseInner = '#114f2d';
    bBaseSideHex = '#082e19';
    roughness = 0.25;
  } else if (setId === 'driftwood') {
    wBodyHex = '#e8d4b0';
    wShadeHex = '#96724c';
    bBodyHex = '#523b29';
    bShadeHex = '#2e1f15';
    wTrimHex = '#6bd1c3';
    bTrimHex = '#42aba0';
    wGlowHex = '#80f5e5';
    bGlowHex = '#52d9c9';
    wBaseOuter = '#c7a779';
    wBaseInner = '#7a613e';
    wBaseSideHex = '#4f3c24';
    bBaseOuter = '#402c1f';
    bBaseInner = '#21150e';
    bBaseSideHex = '#120b07';
    roughness = 0.65;
    metalness = 0.02;
  }

  const wBaseTex = keepT(createFactionBaseTexture(wBaseOuter, wBaseInner, setId === 'manga' ? '#15181f' : '#ddf4ff'));
  const bBaseTex = keepT(createFactionBaseTexture(bBaseOuter, bBaseInner, setId === 'manga' ? '#ffffff' : '#ffdfe4'));

  const isToon = setId === 'anime' || setId === 'manga';
  const makeBody = (hex: string) =>
    keepM(
      isToon
        ? new THREE.MeshToonMaterial({ color: hex, gradientMap: toonGrad })
        : new THREE.MeshStandardMaterial({ color: hex, roughness, metalness }),
    );

  const whiteBody = makeBody(wBodyHex);
  const whiteShade = makeBody(wShadeHex);
  const blackBody = makeBody(bBodyHex);
  const blackShade = makeBody(bShadeHex);
  const whiteTrim = keepM(
    new THREE.MeshStandardMaterial({ color: wTrimHex, roughness: 0.24, metalness: setId === 'manga' ? 0.05 : 0.72 }),
  );
  const blackTrim = keepM(
    new THREE.MeshStandardMaterial({ color: bTrimHex, roughness: 0.24, metalness: setId === 'manga' ? 0.05 : 0.72 }),
  );
  const whiteGlow = keepM(
    new THREE.MeshStandardMaterial({
      color: wGlowHex,
      emissive: new THREE.Color(wGlowHex),
      emissiveIntensity: 0.7,
      roughness: 0.16,
    }),
  );
  const blackGlow = keepM(
    new THREE.MeshStandardMaterial({
      color: bGlowHex,
      emissive: new THREE.Color(bGlowHex),
      emissiveIntensity: 0.7,
      roughness: 0.16,
    }),
  );
  const whiteBaseTop = keepM(new THREE.MeshStandardMaterial({ map: wBaseTex, roughness: 0.34, metalness: 0.12 }));
  const blackBaseTop = keepM(new THREE.MeshStandardMaterial({ map: bBaseTex, roughness: 0.34, metalness: 0.12 }));
  const whiteBaseSide = keepM(new THREE.MeshStandardMaterial({ color: wBaseSideHex, roughness: 0.5 }));
  const blackBaseSide = keepM(new THREE.MeshStandardMaterial({ color: bBaseSideHex, roughness: 0.5 }));
  const whiteOutline = useMangaOutline
    ? keepM(new THREE.MeshBasicMaterial({ color: wOutlineHex, side: THREE.BackSide }))
    : undefined;
  const blackOutline = useMangaOutline
    ? keepM(new THREE.MeshBasicMaterial({ color: bOutlineHex, side: THREE.BackSide }))
    : undefined;

  const metalSteel = keepM(new THREE.MeshStandardMaterial({ color: '#d4dce6', roughness: 0.22, metalness: 0.76 }));
  const eyeSclera = keepM(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12 }));
  const eyePupil = keepM(new THREE.MeshStandardMaterial({ color: '#101218', roughness: 0.1 }));
  const accentGreen = keepM(new THREE.MeshStandardMaterial({ color: '#278a52', roughness: 0.36 }));
  const accentRed = keepM(new THREE.MeshStandardMaterial({ color: '#e63546', roughness: 0.32 }));
  const accentFur = keepM(new THREE.MeshStandardMaterial({ color: '#faf6ef', roughness: 0.5 }));

  return {
    whiteBody,
    whiteShade,
    blackBody,
    blackShade,
    whiteTrim,
    blackTrim,
    whiteGlow,
    blackGlow,
    whiteBaseTop,
    blackBaseTop,
    whiteBaseSide,
    blackBaseSide,
    whiteOutline,
    blackOutline,
    metalSteel,
    eyeSclera,
    eyePupil,
    accentGreen,
    accentRed,
    accentFur,
    dispose: () => {
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

/**
 * Clean mesh helper with centroid-anchored optional Manga BackSide outline
 * (so outlines NEVER drift upward or slice crookedly through necks/crowns!)
 */
function addClean(
  parent: THREE.Group | THREE.Object3D,
  geom: THREE.BufferGeometry,
  mat: THREE.Material,
  castShadow: boolean,
  outline?: THREE.Material,
  outPad = 1.032,
): THREE.Mesh {
  const m = new THREE.Mesh(geom, mat);
  m.castShadow = castShadow;
  m.receiveShadow = castShadow;
  parent.add(m);
  if (outline) {
    geom.computeBoundingBox();
    const center = new THREE.Vector3();
    geom.boundingBox?.getCenter(center);
    const o = new THREE.Mesh(geom, outline);
    o.position.copy(center).multiplyScalar(1 - outPad);
    o.scale.setScalar(outPad);
    m.add(o);
  }
  return m;
}

function lathe(pts: Array<[number, number]>): THREE.Vector2[] {
  return pts.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
}

function addEyes(
  parent: THREE.Group,
  mats: SetMaterials,
  y: number,
  z: number,
  spread: number,
  r: number,
  isW: boolean,
) {
  for (const side of [-1, 1]) {
    const sc = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mats.eyeSclera);
    sc.scale.set(0.95, 1.06, 0.54);
    sc.position.set(side * spread, y, z);
    parent.add(sc);

    const pu = new THREE.Mesh(new THREE.SphereGeometry(r * 0.54, 10, 8), mats.eyePupil);
    pu.scale.set(0.95, 1, 0.5);
    pu.position.set(side * spread + (isW ? 0.004 : -0.004), y - r * 0.05, z + r * 0.44);
    parent.add(pu);
  }
}

/**
 * Ultra-clean, low-draw-call, polished miniature figurines on beveled circular faction discs!
 * Balanced 20-24 segment silhouettes keep every curve silky smooth at blazing 60fps.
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
  const trim = isW ? mats.whiteTrim : mats.blackTrim;
  const glow = isW ? mats.whiteGlow : mats.blackGlow;
  const baseTop = isW ? mats.whiteBaseTop : mats.blackBaseTop;
  const baseSide = isW ? mats.whiteBaseSide : mats.blackBaseSide;
  const out = isW ? mats.whiteOutline : mats.blackOutline;

  // Clean double-tier circular faction base plinth (single crisp ring)
  const sideCyl = addClean(root, new THREE.CylinderGeometry(0.41, 0.44, 0.075, 24), baseSide, true);
  sideCyl.position.y = 0.0375;
  const topCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.02, 24), baseTop);
  topCyl.position.y = 0.085;
  topCyl.receiveShadow = true;
  root.add(topCyl);

  const y0 = 0.095;

  switch (type) {
    case 'p': {
      addClean(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.27, y0], [0.28, y0 + 0.06], [0.21, y0 + 0.16],
            [0.145, y0 + 0.46], [0.19, y0 + 0.57], [0.11, y0 + 0.62], [0.01, y0 + 0.62],
          ]),
          22,
        ),
        body,
        true,
        out,
      );
      const collar = addClean(root, new THREE.TorusGeometry(0.165, 0.032, 8, 22), shade, false);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = y0 + 0.58;

      const head = addClean(root, new THREE.SphereGeometry(0.185, 20, 16), body, true, out);
      head.position.y = y0 + 0.79;

      if (setId === 'cartoon') {
        addEyes(root, mats, y0 + 0.8, 0.16, 0.06, 0.052, isW);
      } else {
        const visor = addClean(root, new THREE.CapsuleGeometry(0.03, 0.12, 4, 10), glow, false);
        visor.rotation.z = Math.PI / 2;
        visor.position.set(0, y0 + 0.79, 0.155);
      }

      if (setId === 'hohoho') {
        const hat = addClean(root, new THREE.ConeGeometry(0.14, 0.25, 16), isW ? mats.accentRed : mats.accentGreen, false);
        hat.position.set(0, y0 + 1.03, -0.02);
        hat.rotation.x = -0.18;
        const pom = addClean(root, new THREE.SphereGeometry(0.046, 10, 8), mats.accentFur, false);
        pom.position.set(0, y0 + 1.14, -0.06);
      }

      // Clean minimalist round shield + short lance
      const sh = addClean(root, new THREE.CylinderGeometry(0.145, 0.145, 0.04, 18), shade, false);
      sh.rotation.x = Math.PI / 2;
      sh.rotation.z = 0.28;
      sh.position.set(-0.24, y0 + 0.44, 0.11);
      const spear = addClean(root, new THREE.CylinderGeometry(0.018, 0.02, 0.88, 10), trim, false);
      spear.position.set(0.26, y0 + 0.48, 0.04);
      const tip = addClean(root, new THREE.ConeGeometry(0.052, 0.17, 12), glow, false);
      tip.position.set(0.26, y0 + 0.96, 0.04);
      break;
    }

    case 'r': {
      const towerMat = setId === 'hohoho' ? (isW ? mats.accentRed : mats.accentGreen) : body;
      addClean(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.31, y0], [0.32, y0 + 0.08], [0.24, y0 + 0.22],
            [0.21, y0 + 0.72], [0.295, y0 + 0.82], [0.305, y0 + 0.95],
            [0.22, y0 + 0.95], [0.22, y0 + 0.86], [0.01, y0 + 0.86],
          ]),
          24,
        ),
        towerMat,
        true,
        out,
      );
      const band = addClean(root, new THREE.TorusGeometry(0.255, 0.032, 8, 22), trim, false);
      band.rotation.x = Math.PI / 2;
      band.position.y = y0 + 0.81;

      const win = addClean(root, new THREE.CapsuleGeometry(0.05, 0.16, 4, 10), glow, false);
      win.position.set(0, y0 + 0.5, 0.205);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const m = addClean(root, new THREE.CylinderGeometry(0.064, 0.066, 0.16, 12), towerMat, false);
        m.position.set(Math.sin(a) * 0.255, y0 + 1.02, Math.cos(a) * 0.255);
      }

      const beacon = new THREE.Group();
      beacon.userData = { bob: true, baseY: y0 + 1.15, phase: isW ? 0 : 1.7 };
      addClean(beacon, new THREE.SphereGeometry(0.11, 14, 12), glow, false);
      beacon.position.y = y0 + 1.15;
      root.add(beacon);

      if (setId === 'cartoon') addEyes(root, mats, y0 + 0.54, 0.22, 0.082, 0.056, isW);
      break;
    }

    case 'n': {
      // Sculpted classic chess Knight ALWAYS facing HIS RIGHT so his curved profile reads clearly!
      addClean(
        root,
        new THREE.LatheGeometry(
          lathe([[0.01, y0], [0.3, y0], [0.31, y0 + 0.08], [0.23, y0 + 0.24], [0.01, y0 + 0.25]]),
          22,
        ),
        shade,
        true,
        out,
      );
      const collar = addClean(root, new THREE.TorusGeometry(0.235, 0.032, 8, 22), trim, false);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = y0 + 0.22;

      const knightProfile = new THREE.Group();
      const s = new THREE.Shape();
      s.moveTo(-0.22, 0);
      s.bezierCurveTo(-0.28, 0.34, -0.14, 0.72, 0.05, 0.92);
      s.bezierCurveTo(0.13, 0.96, 0.21, 0.88, 0.3, 0.76);
      s.bezierCurveTo(0.41, 0.63, 0.4, 0.47, 0.28, 0.45);
      s.bezierCurveTo(0.18, 0.44, 0.14, 0.26, 0.18, 0);
      s.closePath();

      const headGeom = new THREE.ExtrudeGeometry(s, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.058,
        bevelSize: 0.045,
        bevelSegments: 4,
        curveSegments: 18,
      });
      headGeom.translate(0, y0 + 0.2, -0.11);
      addClean(knightProfile, headGeom, body, true, out);

      // Swept smooth crest mane along the back of the neck
      const maneCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.02, y0 + 1.07, 0),
        new THREE.Vector3(-0.2, y0 + 0.93, 0),
        new THREE.Vector3(-0.28, y0 + 0.66, 0),
        new THREE.Vector3(-0.24, y0 + 0.36, 0),
      ]);
      addClean(knightProfile, new THREE.TubeGeometry(maneCurve, 14, 0.058, 10, false), shade, false);

      // Ears / antlers
      for (const side of [-1, 1]) {
        const ear = addClean(
          knightProfile,
          new THREE.ConeGeometry(setId === 'hohoho' ? 0.032 : 0.052, setId === 'hohoho' ? 0.32 : 0.18, 10),
          setId === 'hohoho' ? trim : body,
          false,
        );
        ear.position.set(-0.06, y0 + (setId === 'hohoho' ? 1.24 : 1.15), side * 0.1);
        ear.rotation.z = 0.2;
        ear.rotation.x = side * 0.26;
      }

      if (setId === 'hohoho') {
        const nose = addClean(knightProfile, new THREE.SphereGeometry(0.075, 12, 10), mats.accentRed, false);
        nose.position.set(0.38, y0 + 0.72, 0);
      } else {
        const eye = addClean(knightProfile, new THREE.SphereGeometry(0.044, 10, 8), glow, false);
        eye.position.set(0.18, y0 + 0.88, 0.14);
        const eyeL = addClean(knightProfile, new THREE.SphereGeometry(0.044, 10, 8), glow, false);
        eyeL.position.set(0.18, y0 + 0.88, -0.14);
      }

      if (setId === 'cartoon') {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mats.eyeSclera);
        eye.position.set(0.2, y0 + 0.88, 0.145);
        knightProfile.add(eye);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mats.eyePupil);
        pupil.position.set(0.24, y0 + 0.88, 0.175);
        knightProfile.add(pupil);
      }

      // Face Knight cleanly to HIS RIGHT (local -X -> world +X for White, -X for Black!)
      knightProfile.rotation.y = Math.PI;
      root.add(knightProfile);
      break;
    }

    case 'b': {
      const robeMat = setId === 'hohoho' && !isW ? mats.accentGreen : body;
      addClean(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.29, y0], [0.3, y0 + 0.08], [0.22, y0 + 0.24],
            [0.14, y0 + 0.68], [0.21, y0 + 0.78], [0.175, y0 + 0.84],
            [0.24, y0 + 1.02], [0.17, y0 + 1.2], [0.055, y0 + 1.3], [0.01, y0 + 1.32],
          ]),
          24,
        ),
        robeMat,
        true,
        out,
      );
      const collar = addClean(root, new THREE.TorusGeometry(0.21, 0.032, 8, 22), trim, false);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = y0 + 0.79;

      const relic = new THREE.Group();
      relic.userData = { bob: true, baseY: y0 + 1.4, phase: isW ? 0.8 : 2.5 };
      addClean(relic, new THREE.SphereGeometry(0.09, 14, 12), glow, false);
      const halo = addClean(relic, new THREE.TorusGeometry(0.175, 0.022, 8, 22), trim, false);
      halo.rotation.x = 0.28;
      relic.position.y = y0 + 1.4;
      root.add(relic);

      if (setId === 'cartoon') addEyes(root, mats, y0 + 1.05, 0.2, 0.072, 0.054, isW);
      break;
    }

    case 'q': {
      addClean(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.32, y0], [0.33, y0 + 0.09], [0.24, y0 + 0.26],
            [0.155, y0 + 0.76], [0.26, y0 + 0.94], [0.2, y0 + 1.02],
            [0.3, y0 + 1.24], [0.195, y0 + 1.28], [0.01, y0 + 1.22],
          ]),
          24,
        ),
        body,
        true,
        out,
      );
      const collar = addClean(root, new THREE.TorusGeometry(0.245, 0.038, 8, 24), shade, false);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = y0 + 0.95;

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const tip = addClean(root, new THREE.SphereGeometry(0.064, 12, 10), trim, false);
        tip.position.set(Math.sin(a) * 0.26, y0 + 1.31, Math.cos(a) * 0.26);
      }

      const crownOrb = new THREE.Group();
      crownOrb.userData = { bob: true, baseY: y0 + 1.43, phase: isW ? 1.2 : 3.1 };
      addClean(crownOrb, new THREE.SphereGeometry(0.11, 14, 12), glow, false);
      crownOrb.position.y = y0 + 1.43;
      root.add(crownOrb);

      if (setId === 'cartoon') addEyes(root, mats, y0 + 1.11, 0.23, 0.08, 0.06, isW);
      break;
    }

    case 'k': {
      addClean(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.34, y0], [0.35, y0 + 0.1], [0.255, y0 + 0.28],
            [0.175, y0 + 0.82], [0.295, y0 + 1.0], [0.235, y0 + 1.08],
            [0.32, y0 + 1.32], [0.21, y0 + 1.4], [0.01, y0 + 1.42],
          ]),
          24,
        ),
        body,
        true,
        out,
      );
      const belt = addClean(root, new THREE.TorusGeometry(0.26, 0.042, 8, 24), trim, false);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = y0 + 1.01;

      for (const side of [-1, 1]) {
        const pd = addClean(root, new THREE.SphereGeometry(0.13, 14, 12), shade, false);
        pd.scale.set(1.2, 0.72, 1.05);
        pd.position.set(side * 0.265, y0 + 1.02, 0);
      }

      const crossV = addClean(root, new THREE.CapsuleGeometry(0.05, 0.26, 6, 12), trim, false);
      crossV.position.y = y0 + 1.56;
      const crossH = addClean(root, new THREE.CapsuleGeometry(0.046, 0.2, 6, 12), trim, false);
      crossH.rotation.z = Math.PI / 2;
      crossH.position.y = y0 + 1.59;
      const gem = addClean(root, new THREE.SphereGeometry(0.06, 12, 10), glow, false);
      gem.position.set(0, y0 + 1.59, 0.052);

      // Clean royal round shield & greatsword
      const sh = addClean(root, new THREE.CylinderGeometry(0.175, 0.175, 0.042, 18), shade, false);
      sh.rotation.x = Math.PI / 2;
      sh.rotation.z = 0.28;
      sh.position.set(-0.31, y0 + 0.56, 0.12);
      const blade = addClean(root, new THREE.BoxGeometry(0.072, 0.94, 0.024), mats.metalSteel, false);
      blade.position.set(0.34, y0 + 0.84, 0.08);
      blade.rotation.z = -0.1;
      const guard = addClean(root, new THREE.CapsuleGeometry(0.03, 0.18, 4, 10), trim, false);
      guard.rotation.z = Math.PI / 2 - 0.1;
      guard.position.set(0.3, y0 + 0.44, 0.08);

      if (setId === 'cartoon') addEyes(root, mats, y0 + 1.18, 0.25, 0.084, 0.062, isW);
      break;
    }
  }

  root.rotation.y = isW ? Math.PI : 0;
  return root;
}
