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
  whiteOutline: THREE.Material;
  blackOutline: THREE.Material;
  metalSteel: THREE.Material;
  eyeSclera: THREE.Material;
  eyePupil: THREE.Material;
  accentGreen: THREE.Material;
  accentRed: THREE.Material;
  accentFur: THREE.Material;
  dispose: () => void;
}

/**
 * Stylized cel-shaded + inked material suites for all 6 collectible sets.
 * Echoes the hand-illustrated figurine finish of tactical RPG miniatures:
 * bold readability, dark contour outlines, crisp faction plinth discs, and glowing cores!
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

  let wBodyHex = '#f1ece2';
  let wShadeHex = '#2f6fd6';
  let bBodyHex = '#444e63';
  let bShadeHex = '#9e2638';
  let wTrimHex = '#ebb949';
  let bTrimHex = '#e6b44a';
  let wGlowHex = '#61e7ff';
  let bGlowHex = '#ff5475';
  let wBaseOuter = '#2b7be0';
  let wBaseInner = '#163f80';
  let wBaseSideHex = '#102e5e';
  let bBaseOuter = '#d63344';
  let bBaseInner = '#6b1520';
  let bBaseSideHex = '#4a0c14';
  let wOutlineHex = '#14171f';
  let bOutlineHex = '#12151f';

  if (setId === 'anime') {
    wBodyHex = '#f8fbff';
    wShadeHex = '#32b8f5';
    bBodyHex = '#3a4569';
    bShadeHex = '#b32d63';
    wTrimHex = '#82ebff';
    bTrimHex = '#ff6699';
    wGlowHex = '#4df4ff';
    bGlowHex = '#ff548e';
    wBaseOuter = '#29c7f2';
    wBaseInner = '#124c9e';
    wBaseSideHex = '#0a2d63';
    bBaseOuter = '#ff477e';
    bBaseInner = '#751032';
    bBaseSideHex = '#4a081e';
    wOutlineHex = '#0e1329';
    bOutlineHex = '#0c0f1f';
  } else if (setId === 'manga') {
    wBodyHex = '#ffffff';
    wShadeHex = '#cfd6e2';
    bBodyHex = '#171920';
    bShadeHex = '#323745';
    wTrimHex = '#181b22';
    bTrimHex = '#f1f5f9';
    wGlowHex = '#e2e8f0';
    bGlowHex = '#ffffff';
    wBaseOuter = '#f4f6fa';
    wBaseInner = '#aeb7c4';
    wBaseSideHex = '#474f5e';
    bBaseOuter = '#0d0f14';
    bBaseInner = '#2b303d';
    bBaseSideHex = '#454c5e';
    wOutlineHex = '#06070a';
    bOutlineHex = '#f1f5f9'; // Crisp white halo so Black pieces explode off dark squares!
  } else if (setId === 'cartoon') {
    wBodyHex = '#fff1d6';
    wShadeHex = '#ff8c42';
    bBodyHex = '#692232';
    bShadeHex = '#3d111c';
    wTrimHex = '#ffd23f';
    bTrimHex = '#f7c136';
    wGlowHex = '#4ef289';
    bGlowHex = '#ff6b81';
    wBaseOuter = '#ffc928';
    wBaseInner = '#d98a00';
    wBaseSideHex = '#8f5900';
    bBaseOuter = '#f03e52';
    bBaseInner = '#8f1826';
    bBaseSideHex = '#5e0b16';
    wOutlineHex = '#1b1a16';
    bOutlineHex = '#16090c';
  } else if (setId === 'hohoho') {
    wBodyHex = '#fff4e6';
    wShadeHex = '#d92638';
    bBodyHex = '#1c3b2f';
    bShadeHex = '#125c3a';
    wTrimHex = '#f2c14e';
    bTrimHex = '#e8b83d';
    wGlowHex = '#ffe680';
    bGlowHex = '#ff4d4d';
    wBaseOuter = '#e02f3f';
    wBaseInner = '#8f1422';
    wBaseSideHex = '#5e0a14';
    bBaseOuter = '#22874f';
    bBaseInner = '#104a29';
    bBaseSideHex = '#082b17';
    wOutlineHex = '#1a1212';
    bOutlineHex = '#0d1a14';
  } else if (setId === 'driftwood') {
    wBodyHex = '#e3cfa9';
    wShadeHex = '#8f6c48';
    bBodyHex = '#4a3525';
    bShadeHex = '#291c13';
    wTrimHex = '#67c7ba';
    bTrimHex = '#3b9c92';
    wGlowHex = '#7cf0e0';
    bGlowHex = '#4ad1c2';
    wBaseOuter = '#bfa072';
    wBaseInner = '#755d3b';
    wBaseSideHex = '#4d3b23';
    bBaseOuter = '#3b291d';
    bBaseInner = '#1f140d';
    bBaseSideHex = '#120b07';
    wOutlineHex = '#241c13';
    bOutlineHex = '#120d09';
  }

  const wBaseTex = keepT(createFactionBaseTexture(wBaseOuter, wBaseInner, setId === 'manga' ? '#15181f' : '#d6f0ff'));
  const bBaseTex = keepT(createFactionBaseTexture(bBaseOuter, bBaseInner, setId === 'manga' ? '#ffffff' : '#ffd8de'));

  const whiteBody = keepM(new THREE.MeshToonMaterial({ color: wBodyHex, gradientMap: toonGrad }));
  const whiteShade = keepM(new THREE.MeshToonMaterial({ color: wShadeHex, gradientMap: toonGrad }));
  const blackBody = keepM(new THREE.MeshToonMaterial({ color: bBodyHex, gradientMap: toonGrad }));
  const blackShade = keepM(new THREE.MeshToonMaterial({ color: bShadeHex, gradientMap: toonGrad }));
  const whiteTrim = keepM(new THREE.MeshStandardMaterial({ color: wTrimHex, roughness: 0.25, metalness: setId === 'manga' ? 0.1 : 0.78 }));
  const blackTrim = keepM(new THREE.MeshStandardMaterial({ color: bTrimHex, roughness: 0.25, metalness: setId === 'manga' ? 0.1 : 0.78 }));
  const whiteGlow = keepM(
    new THREE.MeshStandardMaterial({
      color: wGlowHex,
      emissive: new THREE.Color(wGlowHex),
      emissiveIntensity: 0.75,
      roughness: 0.15,
    }),
  );
  const blackGlow = keepM(
    new THREE.MeshStandardMaterial({
      color: bGlowHex,
      emissive: new THREE.Color(bGlowHex),
      emissiveIntensity: 0.75,
      roughness: 0.15,
    }),
  );
  const whiteBaseTop = keepM(new THREE.MeshStandardMaterial({ map: wBaseTex, roughness: 0.35, metalness: 0.18 }));
  const blackBaseTop = keepM(new THREE.MeshStandardMaterial({ map: bBaseTex, roughness: 0.35, metalness: 0.18 }));
  const whiteBaseSide = keepM(new THREE.MeshStandardMaterial({ color: wBaseSideHex, roughness: 0.52 }));
  const blackBaseSide = keepM(new THREE.MeshStandardMaterial({ color: bBaseSideHex, roughness: 0.52 }));
  const whiteOutline = keepM(new THREE.MeshBasicMaterial({ color: wOutlineHex, side: THREE.BackSide }));
  const blackOutline = keepM(new THREE.MeshBasicMaterial({ color: bOutlineHex, side: THREE.BackSide }));

  const metalSteel = keepM(new THREE.MeshStandardMaterial({ color: '#c4cdd9', roughness: 0.28, metalness: 0.78 }));
  const eyeSclera = keepM(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12 }));
  const eyePupil = keepM(new THREE.MeshStandardMaterial({ color: '#101218', roughness: 0.1 }));
  const accentGreen = keepM(new THREE.MeshToonMaterial({ color: '#247d4b', gradientMap: toonGrad }));
  const accentRed = keepM(new THREE.MeshToonMaterial({ color: '#e02f3f', gradientMap: toonGrad }));
  const accentFur = keepM(new THREE.MeshToonMaterial({ color: '#f7f3eb', gradientMap: toonGrad }));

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

function addPart(
  parent: THREE.Group | THREE.Object3D,
  geom: THREE.BufferGeometry,
  mat: THREE.Material,
  outline?: THREE.Material,
  outScale = 1.042,
): THREE.Mesh {
  const m = new THREE.Mesh(geom, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  if (outline) {
    const o = new THREE.Mesh(geom, outline);
    o.scale.setScalar(Math.min(1.06, outScale));
    parent.add(o);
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
    sc.scale.set(0.95, 1.08, 0.56);
    sc.position.set(side * spread, y, z);
    parent.add(sc);

    const pu = new THREE.Mesh(new THREE.SphereGeometry(r * 0.54, 10, 8), mats.eyePupil);
    pu.scale.set(0.95, 1, 0.5);
    pu.position.set(side * spread + (isW ? 0.006 : -0.006), y - r * 0.08, z + r * 0.44);
    parent.add(pu);

    const gl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 6, 6), mats.eyeSclera);
    gl.position.set(side * spread + r * 0.14, y + r * 0.18, z + r * 0.65);
    parent.add(gl);
  }
}

function makeShield(
  parent: THREE.Group,
  mat: THREE.Material,
  trim: THREE.Material,
  out: THREE.Material,
  x: number,
  y: number,
  z: number,
  scale = 1,
) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-0.14, 0.22);
  s.lineTo(0.14, 0.22);
  s.lineTo(0.14, -0.02);
  s.quadraticCurveTo(0.12, -0.18, 0, -0.25);
  s.quadraticCurveTo(-0.12, -0.18, -0.14, -0.02);
  s.closePath();

  const geom = new THREE.ExtrudeGeometry(s, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  addPart(g, geom, mat, out, 1.09);

  // Crisp gold shield boss emblem
  const boss = addPart(g, new THREE.OctahedronGeometry(0.06, 0), trim, out, 1.1);
  boss.scale.set(0.9, 1.1, 0.45);
  boss.position.set(0, 0.03, 0.07);

  g.position.set(x, y, z);
  g.rotation.y = -0.35;
  g.scale.setScalar(scale);
  parent.add(g);
}

function makeCape(
  parent: THREE.Group,
  mat: THREE.Material,
  out: THREE.Material,
  yTop: number,
  widthTop: number,
  widthBot: number,
  length: number,
  tilt = 0.34,
) {
  const s = new THREE.Shape();
  s.moveTo(-widthTop / 2, 0);
  s.lineTo(widthTop / 2, 0);
  s.lineTo(widthBot / 2, -length);
  s.quadraticCurveTo(0, -length - 0.1, -widthBot / 2, -length);
  s.closePath();
  const geom = new THREE.ExtrudeGeometry(s, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  const cape = addPart(parent, geom, mat, out, 1.06);
  cape.position.set(0, yTop, -0.17);
  cape.rotation.x = tilt;
}

/**
 * Builds heroic cel-shaded stylized 3D tabletop figurines standing firmly on
 * beveled circular tactical faction base discs (inspired by Battle 2: The Icelands).
 * Floating crystals / relics carry `userData.bob = true` for subtle idle levitation!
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
  const isClassicOrIceland = setId === 'classic' || setId === 'anime' || setId === 'manga';

  // Iconic double-tier beveled circular faction base plinth with tactical ring!
  const sideCyl = addPart(root, new THREE.CylinderGeometry(0.41, 0.45, 0.085, 28), baseSide, out, 1.045);
  sideCyl.position.y = 0.0425;
  const topCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.025, 28), baseTop);
  topCyl.position.y = 0.095;
  topCyl.receiveShadow = true;
  root.add(topCyl);

  const rimRing = addPart(root, new THREE.TorusGeometry(0.39, 0.022, 8, 28), trim, out, 1.05);
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 0.092;

  const y0 = 0.1;

  switch (type) {
    case 'p': {
      // Stylized Armored Vanguard / Sentinel with shield, spear, visor helm & fluttering cape!
      addPart(
        root,
        new THREE.LatheGeometry(
          lathe([[0.01, y0], [0.22, y0], [0.19, y0 + 0.16], [0.16, y0 + 0.38], [0.21, y0 + 0.56], [0.13, y0 + 0.64], [0.01, y0 + 0.64]]),
          10,
        ),
        body,
        out,
      );
      // Faction skirt belt + chest tabard
      const belt = addPart(root, new THREE.CylinderGeometry(0.185, 0.205, 0.13, 10), shade, out, 1.06);
      belt.position.y = y0 + 0.31;
      const sash = addPart(root, new THREE.BoxGeometry(0.12, 0.34, 0.31), shade, out, 1.06);
      sash.position.y = y0 + 0.42;
      // Shoulder pauldrons
      for (const s of [-1, 1]) {
        const pd = addPart(root, new THREE.SphereGeometry(0.095, 10, 8), trim, out, 1.09);
        pd.scale.set(1.15, 0.78, 1);
        pd.position.set(s * 0.21, y0 + 0.56, 0);
      }
      // Faceted knight helm + glowing eye visor
      const helm = addPart(root, new THREE.DodecahedronGeometry(0.165, 0), body, out, 1.08);
      helm.position.y = y0 + 0.79;
      if (setId === 'cartoon') {
        addEyes(root, mats, y0 + 0.8, 0.14, 0.058, 0.052, isW);
      } else {
        const visor = addPart(root, new THREE.BoxGeometry(0.2, 0.058, 0.11), glow, out, 1.08);
        visor.position.set(0, y0 + 0.79, 0.125);
      }

      // Crest / festive hat
      if (setId === 'hohoho') {
        const brim = addPart(root, new THREE.TorusGeometry(0.14, 0.04, 8, 16), mats.accentFur, out);
        brim.rotation.x = Math.PI / 2;
        brim.position.y = y0 + 0.9;
        const hat = addPart(root, new THREE.ConeGeometry(0.14, 0.28, 10), isW ? mats.accentRed : mats.accentGreen, out);
        hat.position.set(0, y0 + 1.03, -0.02);
        hat.rotation.x = -0.2;
        const pom = addPart(root, new THREE.SphereGeometry(0.052, 8, 8), mats.accentFur, out);
        pom.position.set(0, y0 + 1.15, -0.08);
      } else {
        const crest = addPart(root, new THREE.ConeGeometry(0.06, 0.22, 4), shade, out, 1.1);
        crest.position.set(0, y0 + 0.97, -0.02);
        crest.rotation.x = -0.28;
      }

      // Heater shield on left flank + upright spear on right flank!
      makeShield(root, shade, trim, out, -0.24, y0 + 0.44, 0.13, 0.82);
      const shaft = addPart(root, new THREE.CylinderGeometry(0.022, 0.022, 1.06, 8), trim, out, 1.18);
      shaft.position.set(0.28, y0 + 0.56, 0.06);
      shaft.rotation.z = -0.1;
      const tip = addPart(root, new THREE.ConeGeometry(0.065, 0.24, 4), glow, out, 1.12);
      tip.position.set(0.33, y0 + 1.13, 0.06);
      tip.rotation.z = -0.1;

      makeCape(root, shade, out, y0 + 0.62, 0.24, 0.32, 0.44, 0.3);
      break;
    }

    case 'r': {
      // Arcane Siege Bastion / Obelisk Tower with corner buttresses & floating beacon crystal!
      const towerMat = setId === 'hohoho' ? (isW ? mats.accentRed : mats.accentGreen) : body;
      addPart(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.3, y0], [0.32, y0 + 0.08], [0.25, y0 + 0.2],
            [0.21, y0 + 0.72], [0.29, y0 + 0.82], [0.31, y0 + 0.96],
            [0.23, y0 + 0.96], [0.23, y0 + 0.86], [0.01, y0 + 0.86],
          ]),
          8,
        ),
        towerMat,
        out,
        1.055,
      );

      // 4 sculpted corner buttress pillars wrapping the bastion!
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const fin = addPart(root, new THREE.BoxGeometry(0.11, 0.68, 0.14), shade, out, 1.07);
        fin.position.set(Math.sin(a) * 0.22, y0 + 0.42, Math.cos(a) * 0.22);
        fin.rotation.y = a;
        // Slit glow window between buttresses
        const wa = (i / 4) * Math.PI * 2;
        const win = addPart(root, new THREE.BoxGeometry(0.06, 0.28, 0.04), glow, out, 1.05);
        win.position.set(Math.sin(wa) * 0.225, y0 + 0.5, Math.cos(wa) * 0.225);
        win.rotation.y = wa;
      }

      // Parapet trim ring + 6 crisp merlons
      const band = addPart(root, new THREE.TorusGeometry(0.255, 0.036, 8, 8), trim, out, 1.07);
      band.rotation.x = Math.PI / 2;
      band.position.y = y0 + 0.82;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const m = addPart(root, new THREE.BoxGeometry(0.15, 0.19, 0.1), towerMat, out, 1.075);
        m.position.set(Math.sin(a) * 0.25, y0 + 1.04, Math.cos(a) * 0.25);
        m.rotation.y = a;
      }

      // Levitating glowing energy crystal hovering above the citadel core!
      const crystal = new THREE.Group();
      crystal.userData = { bob: true, baseY: y0 + 1.18, phase: isW ? 0 : 1.7 };
      const cMesh = addPart(crystal, new THREE.OctahedronGeometry(0.14, 0), glow, out, 1.1);
      cMesh.scale.set(0.88, 1.48, 0.88);
      const ring = addPart(crystal, new THREE.TorusGeometry(0.2, 0.022, 6, 16), trim, out, 1.08);
      ring.rotation.x = Math.PI / 2 + 0.22;
      crystal.position.y = y0 + 1.18;
      root.add(crystal);

      if (setId === 'cartoon') addEyes(root, mats, y0 + 0.55, 0.22, 0.082, 0.058, isW);
      break;
    }

    case 'n': {
      // Heroic Armored Warhorse Charger with chamfron plate, barding & sweeping plume mane!
      addPart(root, new THREE.CylinderGeometry(0.22, 0.3, 0.22, 10), shade, out, 1.06);
      const collar = addPart(root, new THREE.TorusGeometry(0.23, 0.04, 8, 16), trim, out, 1.08);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = y0 + 0.2;

      const s = new THREE.Shape();
      s.moveTo(-0.22, 0);
      s.quadraticCurveTo(-0.26, 0.35, -0.1, 0.62);
      s.quadraticCurveTo(-0.07, 0.86, 0.1, 0.94);
      s.lineTo(0.32, 0.78);
      s.quadraticCurveTo(0.42, 0.64, 0.38, 0.5);
      s.quadraticCurveTo(0.29, 0.44, 0.18, 0.52);
      s.quadraticCurveTo(0.13, 0.32, 0.17, 0);
      s.closePath();
      const headGeom = new THREE.ExtrudeGeometry(s, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.055,
        bevelSize: 0.045,
        bevelSegments: 2,
      });
      headGeom.translate(0, y0 + 0.18, -0.12);
      headGeom.rotateY(-Math.PI / 2);
      addPart(root, headGeom, body, out, 1.06);

      // Sweeping segmented faction mane crest!
      for (let i = 0; i < 4; i++) {
        const tuft = addPart(root, new THREE.ConeGeometry(0.085, 0.28 - i * 0.02, 5), shade, out, 1.09);
        tuft.position.set(0, y0 + 0.96 - i * 0.18, -0.18 - i * 0.04);
        tuft.rotation.x = -1.2 + i * 0.12;
      }

      // Armored forehead chamfron plate + glowing crest gem
      const chamfron = addPart(root, new THREE.BoxGeometry(0.16, 0.34, 0.06), trim, out, 1.09);
      chamfron.position.set(0, y0 + 0.86, 0.21);
      chamfron.rotation.x = -0.62;
      const browGem = addPart(root, new THREE.OctahedronGeometry(0.065, 0), glow, out, 1.12);
      browGem.position.set(0, y0 + 0.98, 0.14);

      // Shoulder barding shield plates on BOTH sides!
      for (const side of [-1, 1]) {
        const barding = addPart(root, new THREE.BoxGeometry(0.06, 0.24, 0.26), shade, out, 1.09);
        barding.position.set(side * 0.2, y0 + 0.42, 0);
        barding.rotation.z = side * 0.16;

        const ear = addPart(
          root,
          new THREE.ConeGeometry(setId === 'hohoho' ? 0.036 : 0.06, setId === 'hohoho' ? 0.36 : 0.22, 6),
          setId === 'hohoho' ? trim : body,
          out,
          1.1,
        );
        ear.position.set(side * 0.12, y0 + (setId === 'hohoho' ? 1.24 : 1.15), -0.05);
        ear.rotation.x = -0.22;
        ear.rotation.z = side * -0.34;
        if (setId === 'hohoho') {
          const tine = addPart(root, new THREE.ConeGeometry(0.025, 0.18, 5), trim, out, 1.12);
          tine.position.set(side * 0.22, y0 + 1.26, -0.02);
          tine.rotation.z = side * -0.9;
        }
      }

      if (setId === 'hohoho') {
        const nose = addPart(root, new THREE.SphereGeometry(0.082, 12, 10), mats.accentRed, out, 1.08);
        nose.position.set(0, y0 + 0.72, 0.38);
      }
      if (setId === 'cartoon') {
        addEyes(root, mats, y0 + 0.9, 0.25, 0.105, 0.064, isW);
      }
      break;
    }

    case 'b': {
      // Arcane High Cleric / Spire Mage with fluted robes, golden stole & levitating relic halo!
      const robeMat = setId === 'hohoho' && !isW ? mats.accentGreen : body;
      addPart(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.27, y0], [0.29, y0 + 0.08], [0.22, y0 + 0.24],
            [0.14, y0 + 0.68], [0.23, y0 + 0.8], [0.18, y0 + 0.86],
            [0.24, y0 + 1.04], [0.16, y0 + 1.24], [0.02, y0 + 1.32],
          ]),
          10,
        ),
        robeMat,
        out,
        1.06,
      );

      // Ornate front stole sash + shoulder mantle
      const stole = addPart(root, new THREE.BoxGeometry(0.11, 0.74, 0.3), shade, out, 1.06);
      stole.position.y = y0 + 0.44;
      const collar = addPart(root, new THREE.TorusGeometry(0.22, 0.04, 8, 12), trim, out, 1.08);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = y0 + 0.8;

      // Floating double golden crescent halo & levitating radiant diamond relic!
      const relic = new THREE.Group();
      relic.userData = { bob: true, baseY: y0 + 1.4, phase: isW ? 0.8 : 2.5 };
      const gem = addPart(relic, new THREE.OctahedronGeometry(0.115, 0), glow, out, 1.12);
      gem.scale.set(0.85, 1.38, 0.85);
      const haloRing = addPart(relic, new THREE.TorusGeometry(0.2, 0.026, 6, 16), trim, out, 1.09);
      haloRing.rotation.x = 0.25;
      relic.position.y = y0 + 1.4;
      root.add(relic);

      // Tall mage staff perched gracefully beside shoulder
      const staff = addPart(root, new THREE.CylinderGeometry(0.022, 0.024, 1.26, 8), trim, out, 1.15);
      staff.position.set(0.27, y0 + 0.65, 0.05);
      const orb = addPart(root, new THREE.OctahedronGeometry(0.075, 0), glow, out, 1.12);
      orb.position.set(0.27, y0 + 1.32, 0.05);

      makeCape(root, shade, out, y0 + 0.82, 0.28, 0.4, 0.74, 0.26);
      if (setId === 'cartoon') addEyes(root, mats, y0 + 1.06, 0.2, 0.072, 0.058, isW);
      break;
    }

    case 'q': {
      // Sovereign Arch-Mage / Imperial Empress with winged mantle, starburst crown & royal scepter!
      addPart(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.31, y0], [0.33, y0 + 0.09], [0.24, y0 + 0.26],
            [0.16, y0 + 0.74], [0.27, y0 + 0.94], [0.2, y0 + 1.02],
            [0.29, y0 + 1.22], [0.18, y0 + 1.28], [0.01, y0 + 1.2],
          ]),
          12,
        ),
        body,
        out,
        1.055,
      );
      const apron = addPart(root, new THREE.BoxGeometry(0.16, 0.8, 0.36), shade, out, 1.055);
      apron.position.y = y0 + 0.46;
      const collar = addPart(root, new THREE.TorusGeometry(0.24, 0.044, 8, 18), trim, out, 1.08);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = y0 + 0.95;

      // Sweeping flared wing-mantle collar blades!
      for (const side of [-1, 1]) {
        const wing = addPart(root, new THREE.ConeGeometry(0.13, 0.56, 4), shade, out, 1.08);
        wing.position.set(side * 0.26, y0 + 1.08, -0.06);
        wing.rotation.z = side * -0.58;
        wing.rotation.x = -0.18;
      }

      // Majestic 6-point flared starburst crown!
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spire = addPart(root, new THREE.ConeGeometry(0.062, 0.28, 4), trim, out, 1.09);
        spire.position.set(Math.sin(a) * 0.25, y0 + 1.32, Math.cos(a) * 0.25);
        spire.rotation.z = -Math.sin(a) * 0.26;
        spire.rotation.x = Math.cos(a) * 0.26;
      }

      // Levitating glowing sovereign orb
      const crownOrb = new THREE.Group();
      crownOrb.userData = { bob: true, baseY: y0 + 1.44, phase: isW ? 1.2 : 3.1 };
      const cGem = addPart(crownOrb, new THREE.OctahedronGeometry(0.12, 1), glow, out, 1.1);
      cGem.scale.setScalar(1);
      crownOrb.position.y = y0 + 1.44;
      root.add(crownOrb);

      // Angled royal scepter
      const scepter = addPart(root, new THREE.CylinderGeometry(0.024, 0.026, 1.36, 8), trim, out, 1.15);
      scepter.position.set(0.31, y0 + 0.72, 0.06);
      scepter.rotation.z = -0.1;
      const tip = addPart(root, new THREE.OctahedronGeometry(0.09, 0), glow, out, 1.12);
      tip.position.set(0.38, y0 + 1.42, 0.06);

      makeCape(root, shade, out, y0 + 0.94, 0.34, 0.5, 0.92, 0.3);
      if (setId === 'cartoon') addEyes(root, mats, y0 + 1.12, 0.23, 0.08, 0.062, isW);
      break;
    }

    case 'k': {
      // Grand Paladin Commander / Citadel Sovereign (directly echoing the hero knight in Battle 2!)
      addPart(
        root,
        new THREE.LatheGeometry(
          lathe([
            [0.01, y0], [0.33, y0], [0.35, y0 + 0.1], [0.26, y0 + 0.28],
            [0.19, y0 + 0.82], [0.3, y0 + 1.0], [0.24, y0 + 1.08],
            [0.32, y0 + 1.32], [0.21, y0 + 1.4], [0.01, y0 + 1.42],
          ]),
          12,
        ),
        body,
        out,
        1.055,
      );

      // Royal cuirass tunic + gold belt
      const cuirass = addPart(root, new THREE.BoxGeometry(0.3, 0.48, 0.34), shade, out, 1.06);
      cuirass.position.y = y0 + 0.66;
      const belt = addPart(root, new THREE.TorusGeometry(0.26, 0.048, 8, 18), trim, out, 1.08);
      belt.rotation.x = Math.PI / 2;
      belt.position.y = y0 + 1.02;

      // Broad heroic angled knight pauldrons!
      for (const side of [-1, 1]) {
        const pd = addPart(root, new THREE.BoxGeometry(0.23, 0.16, 0.26), isClassicOrIceland ? trim : shade, out, 1.08);
        pd.position.set(side * 0.29, y0 + 1.02, 0);
        pd.rotation.z = side * -0.32;
      }

      // Towering beveled royal cross + inner energy core
      const crossV = addPart(root, new THREE.BoxGeometry(0.11, 0.38, 0.1), trim, out, 1.1);
      crossV.position.y = y0 + 1.56;
      const crossH = addPart(root, new THREE.BoxGeometry(0.32, 0.11, 0.1), trim, out, 1.1);
      crossH.position.y = y0 + 1.6;
      const heart = addPart(root, new THREE.OctahedronGeometry(0.075, 0), glow, out, 1.12);
      heart.position.set(0, y0 + 1.6, 0.06);

      // Grand Paladin Greatsword on right + Royal Heater Shield on left!
      makeShield(root, trim, shade, out, -0.31, y0 + 0.56, 0.14, 1.08);
      const blade = addPart(root, new THREE.BoxGeometry(0.085, 1.05, 0.03), mats.metalSteel, out, 1.12);
      blade.position.set(0.34, y0 + 0.88, 0.1);
      blade.rotation.z = -0.14;
      const guard = addPart(root, new THREE.BoxGeometry(0.26, 0.065, 0.07), trim, out, 1.1);
      guard.position.set(0.29, y0 + 0.44, 0.1);
      guard.rotation.z = -0.14;
      const hilt = addPart(root, new THREE.CylinderGeometry(0.026, 0.026, 0.22, 8), shade, out, 1.15);
      hilt.position.set(0.26, y0 + 0.32, 0.1);
      hilt.rotation.z = -0.14;

      makeCape(root, shade, out, y0 + 1.04, 0.42, 0.58, 1.02, 0.34);
      if (setId === 'cartoon') addEyes(root, mats, y0 + 1.2, 0.24, 0.086, 0.065, isW);
      break;
    }
  }

  root.rotation.y = isW ? Math.PI : 0;
  return root;
}
