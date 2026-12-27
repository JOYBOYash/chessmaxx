import * as THREE from 'three';
import type { Color, PieceSymbol } from 'chess.js';

export type ArenaSkin = 'studio' | 'anime' | 'cartoon' | 'manga';

export interface ArenaSkinPalette {
  whiteBody: THREE.Material;
  blackBody: THREE.Material;
  whiteTrim: THREE.Material;
  blackTrim: THREE.Material;
  outline?: THREE.Material;
  blackOutline?: THREE.Material;
  eyeSclera: THREE.Material;
  eyePupil: THREE.Material;
  browMat: THREE.Material;
  feltWhite: THREE.Material;
  feltBlack: THREE.Material;
  dispose: () => void;
}

export function createSkinMaterials(
  skin: ArenaSkin,
  toonGradient: THREE.DataTexture,
): ArenaSkinPalette {
  const disposables: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  let whiteBody: THREE.Material;
  let blackBody: THREE.Material;
  let whiteTrim: THREE.Material;
  let blackTrim: THREE.Material;
  let outline: THREE.Material | undefined;
  let blackOutline: THREE.Material | undefined;

  if (skin === 'manga') {
    // High-contrast pure B&W Manga ink cel-shading (@TheRook77 inspired!)
    whiteBody = track(
      new THREE.MeshToonMaterial({
        color: '#ffffff',
        gradientMap: toonGradient,
      }),
    );
    blackBody = track(
      new THREE.MeshToonMaterial({
        color: '#22262e',
        gradientMap: toonGradient,
      }),
    );
    whiteTrim = track(
      new THREE.MeshToonMaterial({
        color: '#181a20',
        gradientMap: toonGradient,
      }),
    );
    blackTrim = track(
      new THREE.MeshToonMaterial({
        color: '#e5e9f0',
        gradientMap: toonGradient,
      }),
    );
    outline = track(
      new THREE.MeshBasicMaterial({
        color: '#06070a',
        side: THREE.BackSide,
      }),
    );
    // Crisp silver-white halo contour on Black pieces so they pop even on black squares!
    blackOutline = track(
      new THREE.MeshBasicMaterial({
        color: '#e8edf5',
        side: THREE.BackSide,
      }),
    );
  } else if (skin === 'anime') {
    whiteBody = track(
      new THREE.MeshToonMaterial({
        color: '#f5fbff',
        gradientMap: toonGradient,
      }),
    );
    blackBody = track(
      new THREE.MeshToonMaterial({
        color: '#253147',
        gradientMap: toonGradient,
      }),
    );
    whiteTrim = track(
      new THREE.MeshToonMaterial({
        color: '#38bdf8',
        gradientMap: toonGradient,
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 0.28,
      }),
    );
    blackTrim = track(
      new THREE.MeshToonMaterial({
        color: '#f43f5e',
        gradientMap: toonGradient,
        emissive: new THREE.Color('#be123c'),
        emissiveIntensity: 0.32,
      }),
    );
    outline = track(
      new THREE.MeshBasicMaterial({
        color: '#0b101b',
        side: THREE.BackSide,
      }),
    );
  } else if (skin === 'cartoon') {
    whiteBody = track(
      new THREE.MeshPhysicalMaterial({
        color: '#efe2c8',
        roughness: 0.18,
        metalness: 0.03,
        clearcoat: 0.92,
        clearcoatRoughness: 0.08,
      }),
    );
    blackBody = track(
      new THREE.MeshPhysicalMaterial({
        color: '#5b1e25',
        roughness: 0.16,
        metalness: 0.04,
        clearcoat: 1,
        clearcoatRoughness: 0.07,
      }),
    );
    whiteTrim = track(
      new THREE.MeshStandardMaterial({
        color: '#f7c845',
        roughness: 0.22,
        metalness: 0.72,
      }),
    );
    blackTrim = track(
      new THREE.MeshStandardMaterial({
        color: '#f0b83a',
        roughness: 0.24,
        metalness: 0.76,
      }),
    );
  } else {
    // Classic Studio (HintChess-inspired luxury lacquered champagne-ivory vs deep burgundy-mahogany)
    whiteBody = track(
      new THREE.MeshPhysicalMaterial({
        color: '#eadbc2',
        roughness: 0.21,
        metalness: 0.04,
        clearcoat: 0.88,
        clearcoatRoughness: 0.09,
      }),
    );
    blackBody = track(
      new THREE.MeshPhysicalMaterial({
        color: '#4f171d',
        roughness: 0.15,
        metalness: 0.06,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
      }),
    );
    whiteTrim = track(
      new THREE.MeshStandardMaterial({
        color: '#e5b84f',
        roughness: 0.24,
        metalness: 0.84,
      }),
    );
    blackTrim = track(
      new THREE.MeshStandardMaterial({
        color: '#dfaf4c',
        roughness: 0.24,
        metalness: 0.86,
      }),
    );
  }

  const eyeSclera = track(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.12,
      metalness: 0,
    }),
  );
  const eyePupil = track(
    new THREE.MeshStandardMaterial({
      color: '#11161e',
      roughness: 0.1,
      metalness: 0.05,
    }),
  );
  const browMat = track(
    new THREE.MeshBasicMaterial({ color: '#1b1414' }),
  );
  const feltWhite = track(
    new THREE.MeshStandardMaterial({ color: '#1d5e3a', roughness: 0.95 }),
  );
  const feltBlack = track(
    new THREE.MeshStandardMaterial({ color: '#7a1924', roughness: 0.95 }),
  );

  return {
    whiteBody,
    blackBody,
    whiteTrim,
    blackTrim,
    outline,
    blackOutline,
    eyeSclera,
    eyePupil,
    browMat,
    feltWhite,
    feltBlack,
    dispose: () => {
      disposables.forEach((m) => m.dispose());
    },
  };
}

function addMesh(
  parent: THREE.Group,
  geom: THREE.BufferGeometry,
  mat: THREE.Material,
  outlineMat?: THREE.Material,
  outlineScale = 1.055,
): THREE.Mesh {
  const m = new THREE.Mesh(geom, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  if (outlineMat) {
    const o = new THREE.Mesh(geom, outlineMat);
    o.scale.setScalar(outlineScale);
    parent.add(o);
  }
  return m;
}

function lathePts(pairs: Array<[number, number]>): THREE.Vector2[] {
  return pairs.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
}

function addCartoonEyes(
  parent: THREE.Group,
  pal: ArenaSkinPalette,
  y: number,
  z: number,
  spread: number,
  radius: number,
  isWhite: boolean,
) {
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0, y, z);

  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 14, 12),
      pal.eyeSclera,
    );
    sclera.scale.set(0.95, 1.08, 0.56);
    sclera.position.set(side * spread, 0, 0);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.52, 12, 10),
      pal.eyePupil,
    );
    pupil.scale.set(0.95, 1, 0.5);
    // Slight cheeky inward gaze matching HintChess's hilarious googly charm
    pupil.position.set(side * spread * 0.9 + (isWhite ? 0.008 : -0.008), -radius * 0.08, radius * 0.44);
    eyeGroup.add(pupil);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.16, 8, 8),
      pal.eyeSclera,
    );
    glint.position.set(side * spread * 0.9 + radius * 0.14, radius * 0.18, radius * 0.66);
    eyeGroup.add(glint);
  }

  parent.add(eyeGroup);
}

/**
 * Builds a high-polish sculpted 3D chess piece oriented facing +Z for White, -Z for Black.
 * All meshes sit flush on y = 0 with a felt pad base.
 */
export function buildPiece3D(
  type: PieceSymbol,
  color: Color,
  skin: ArenaSkin,
  pal: ArenaSkinPalette,
): THREE.Group {
  const root = new THREE.Group();
  root.userData = { type, color };
  const isW = color === 'w';
  const body = isW ? pal.whiteBody : pal.blackBody;
  const trim = isW ? pal.whiteTrim : pal.blackTrim;
  const felt = isW ? pal.feltWhite : pal.feltBlack;
  const out = isW ? pal.outline : (pal.blackOutline ?? pal.outline);

  // Felt underside base pad
  const feltPad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.025, 28), felt);
  feltPad.position.y = 0.0125;
  feltPad.receiveShadow = true;
  root.add(feltPad);

  // Shared sculpted body profiles with rich Staunton-meets-Squircle bevels
  switch (type) {
    case 'p': {
      const profile = lathePts([
        [0.01, 0.02],
        [0.34, 0.02],
        [0.36, 0.07],
        [0.32, 0.14],
        [0.24, 0.22],
        [0.16, 0.44],
        [0.12, 0.62],
        [0.21, 0.68],
        [0.19, 0.72],
        [0.12, 0.75],
        [0.11, 0.79],
      ]);
      addMesh(root, new THREE.LatheGeometry(profile, 32), body, out);
      const collar = addMesh(root, new THREE.TorusGeometry(0.18, 0.032, 12, 28), trim, out, 1.07);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.695;
      const head = addMesh(root, new THREE.SphereGeometry(0.205, 28, 22), body, out);
      head.position.y = 0.92;
      if (skin === 'cartoon') {
        addCartoonEyes(root, pal, 0.93, 0.175, 0.068, 0.056, isW);
      }
      break;
    }

    case 'r': {
      const profile = lathePts([
        [0.01, 0.02],
        [0.37, 0.02],
        [0.39, 0.09],
        [0.35, 0.16],
        [0.28, 0.24],
        [0.24, 0.62],
        [0.22, 0.86],
        [0.32, 0.93],
        [0.34, 1.06],
        [0.24, 1.06],
        [0.24, 0.97],
        [0.01, 0.97],
      ]);
      addMesh(root, new THREE.LatheGeometry(profile, 32), body, out);
      // 6 crisp battlements around rim
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const merlon = new THREE.BoxGeometry(0.16, 0.16, 0.11);
        const m = addMesh(root, merlon, body, out, 1.06);
        m.position.set(Math.sin(ang) * 0.285, 1.13, Math.cos(ang) * 0.285);
        m.rotation.y = ang;
      }
      const band = addMesh(root, new THREE.TorusGeometry(0.245, 0.03, 12, 28), trim, out, 1.06);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.86;
      if (skin === 'cartoon') {
        addCartoonEyes(root, pal, 0.68, 0.23, 0.088, 0.064, isW);
      }
      break;
    }

    case 'n': {
      // Sculpted pedestal
      const base = lathePts([
        [0.01, 0.02],
        [0.37, 0.02],
        [0.39, 0.09],
        [0.35, 0.17],
        [0.28, 0.24],
        [0.25, 0.3],
        [0.01, 0.3],
      ]);
      addMesh(root, new THREE.LatheGeometry(base, 32), body, out);
      const collar = addMesh(root, new THREE.TorusGeometry(0.26, 0.03, 12, 28), trim, out, 1.06);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.26;

      // Sculpted extruded horse head profile facing +Z
      const shape = new THREE.Shape();
      shape.moveTo(-0.22, 0.26);
      shape.quadraticCurveTo(-0.24, 0.56, -0.1, 0.78);
      shape.quadraticCurveTo(-0.08, 0.96, 0.08, 1.06);
      shape.lineTo(0.28, 0.92);
      shape.quadraticCurveTo(0.4, 0.8, 0.4, 0.68);
      shape.quadraticCurveTo(0.32, 0.62, 0.18, 0.68);
      shape.quadraticCurveTo(0.12, 0.52, 0.16, 0.26);
      shape.closePath();

      const extrude = new THREE.ExtrudeGeometry(shape, {
        depth: 0.26,
        bevelEnabled: true,
        bevelThickness: 0.065,
        bevelSize: 0.055,
        bevelSegments: 4,
      });
      extrude.translate(0, 0, -0.13);
      extrude.rotateY(-Math.PI / 2);
      addMesh(root, extrude, body, out, 1.045);

      // Twin sculpted ears
      for (const side of [-1, 1]) {
        const ear = addMesh(root, new THREE.ConeGeometry(0.065, 0.2, 10), body, out, 1.07);
        ear.position.set(side * 0.1, 1.13, -0.05);
        ear.rotation.x = -0.25;
        ear.rotation.z = side * -0.2;
      }

      // Sleek gold/energy mane ridge
      const mane = addMesh(root, new THREE.BoxGeometry(0.07, 0.5, 0.14), trim, out, 1.06);
      mane.position.set(0, 0.72, -0.21);
      mane.rotation.x = 0.22;

      if (skin === 'cartoon') {
        // Knight snout front sits around z = 0.335 at y = 0.90 (after bevel)
        addCartoonEyes(root, pal, 0.91, 0.31, 0.098, 0.066, isW);
      }
      break;
    }

    case 'b': {
      const profile = lathePts([
        [0.01, 0.02],
        [0.37, 0.02],
        [0.39, 0.09],
        [0.34, 0.16],
        [0.24, 0.25],
        [0.15, 0.58],
        [0.14, 0.78],
        [0.23, 0.84],
        [0.19, 0.88],
        [0.25, 1.02],
        [0.21, 1.18],
        [0.1, 1.3],
        [0.03, 1.33],
      ]);
      addMesh(root, new THREE.LatheGeometry(profile, 32), body, out);
      const collar = addMesh(root, new THREE.TorusGeometry(0.21, 0.03, 12, 28), trim, out, 1.07);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.845;
      // Diagonal mitre sash trim
      const sash = addMesh(root, new THREE.BoxGeometry(0.05, 0.28, 0.2), trim, out, 1.06);
      sash.position.set(0.11, 1.08, 0.06);
      sash.rotation.z = -0.52;
      const finial = addMesh(root, new THREE.SphereGeometry(0.08, 18, 14), trim, out, 1.09);
      finial.position.y = 1.39;
      if (skin === 'cartoon') {
        addCartoonEyes(root, pal, 1.06, 0.22, 0.072, 0.058, isW);
      }
      break;
    }

    case 'q': {
      const profile = lathePts([
        [0.01, 0.02],
        [0.4, 0.02],
        [0.42, 0.1],
        [0.37, 0.18],
        [0.26, 0.28],
        [0.17, 0.68],
        [0.15, 0.96],
        [0.27, 1.02],
        [0.22, 1.08],
        [0.31, 1.28],
        [0.24, 1.31],
        [0.18, 1.2],
        [0.01, 1.2],
      ]);
      addMesh(root, new THREE.LatheGeometry(profile, 36), body, out);
      const collar = addMesh(root, new THREE.TorusGeometry(0.25, 0.035, 12, 32), trim, out, 1.07);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 1.03;

      // 7 gleaming crown pearls
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        const tip = addMesh(root, new THREE.SphereGeometry(0.062, 14, 12), trim, out, 1.1);
        tip.position.set(Math.sin(ang) * 0.26, 1.36, Math.cos(ang) * 0.26);
      }
      const centerOrb = addMesh(root, new THREE.SphereGeometry(0.11, 20, 16), body, out);
      centerOrb.position.y = 1.32;
      const topGem = addMesh(root, new THREE.SphereGeometry(0.065, 14, 12), trim, out, 1.1);
      topGem.position.y = 1.46;
      if (skin === 'cartoon') {
        addCartoonEyes(root, pal, 1.14, 0.245, 0.082, 0.064, isW);
      }
      break;
    }

    case 'k': {
      const profile = lathePts([
        [0.01, 0.02],
        [0.42, 0.02],
        [0.44, 0.11],
        [0.38, 0.2],
        [0.27, 0.3],
        [0.18, 0.72],
        [0.16, 1.04],
        [0.29, 1.1],
        [0.24, 1.16],
        [0.32, 1.38],
        [0.21, 1.44],
        [0.01, 1.46],
      ]);
      addMesh(root, new THREE.LatheGeometry(profile, 36), body, out);
      const collar = addMesh(root, new THREE.TorusGeometry(0.27, 0.036, 12, 32), trim, out, 1.07);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 1.11;

      // Flared royal cross finial
      const crossV = addMesh(root, new THREE.BoxGeometry(0.09, 0.34, 0.09), trim, out, 1.08);
      crossV.position.y = 1.62;
      const crossH = addMesh(root, new THREE.BoxGeometry(0.28, 0.09, 0.09), trim, out, 1.08);
      crossH.position.y = 1.66;

      if (skin === 'cartoon') {
        addCartoonEyes(root, pal, 1.24, 0.255, 0.086, 0.066, isW);
      }
      break;
    }
  }

  // Face Black pieces forward toward White (-Z), White toward Black (+Z)
  root.rotation.y = isW ? Math.PI : 0;
  return root;
}
