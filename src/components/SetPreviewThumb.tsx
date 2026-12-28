import React, { useEffect, useState } from 'react';
import * as THREE from 'three';
import type { PieceSetId, ThemeId } from '../config/skins';
import { buildOrthoPiece3D, createUniversalSetMaterials } from '../three/orthoPieces';
import { ORTHO_THEME_PALETTES } from '../three/orthoThemes';
import { createPaintedTileTexture, createToonGradientMap } from '../three/proceduralTextures';

const THUMB_W = 384;
const THUMB_H = 160;

const thumbCache = new Map<string, string>();
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedToon: THREE.DataTexture | null = null;

function getSharedRenderer(): THREE.WebGLRenderer | null {
  if (typeof window === 'undefined') return null;
  if (sharedRenderer) return sharedRenderer;
  try {
    const r = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
    });
    r.setPixelRatio(1);
    r.setSize(THUMB_W, THUMB_H, false);
    r.shadowMap.enabled = false;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.02;
    sharedRenderer = r;
    return r;
  } catch {
    return null;
  }
}

/**
 * Renders a real 3D snapshot of 4 pieces (White King, Black Queen, White Knight, Black Rook)
 * standing side-by-side on 4 checkerboard squares from the exact board engine.
 * Cached as PNG data URLs per (setId, themeId) for instant zero-lag reuse.
 */
function renderSetStripDataUrl(setId: PieceSetId, themeId: ThemeId): string | null {
  const key = `${setId}::${themeId}`;
  const cached = thumbCache.get(key);
  if (cached) return cached;

  const renderer = getSharedRenderer();
  if (!renderer) return null;

  if (!sharedToon) sharedToon = createToonGradientMap();
  const palette = ORTHO_THEME_PALETTES[themeId];
  const scene = new THREE.Scene();
  scene.background = null;

  const hemi = new THREE.HemisphereLight('#ffffff', palette.hemiGround, 1.42);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight('#fff8eb', 1.12);
  keyLight.position.set(4, 9, 7);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(palette.rimColor, 0.45);
  rimLight.position.set(-5, 4, -5);
  scene.add(rimLight);

  const lightTex = createPaintedTileTexture(palette.sqLight, true, 11);
  const darkTex = createPaintedTileTexture(palette.sqDark, false, 29);
  const lightMat = new THREE.MeshToonMaterial({ map: lightTex, gradientMap: sharedToon });
  const darkMat = new THREE.MeshToonMaterial({ map: darkTex, gradientMap: sharedToon });
  const baseMat = new THREE.MeshToonMaterial({ color: palette.slabSide, gradientMap: sharedToon });
  const tileGeom = new THREE.BoxGeometry(1.0, 0.16, 1.0);
  const baseGeom = new THREE.BoxGeometry(4.14, 0.12, 1.14);

  const setMats = createUniversalSetMaterials(setId, sharedToon);
  const specs: Array<{ type: 'k' | 'q' | 'n' | 'r'; color: 'w' | 'b'; x: number }> = [
    { type: 'k', color: 'w', x: -1.5 },
    { type: 'q', color: 'b', x: -0.5 },
    { type: 'n', color: 'w', x: 0.5 },
    { type: 'r', color: 'b', x: 1.5 },
  ];

  const group = new THREE.Group();
  const stripBase = new THREE.Mesh(baseGeom, baseMat);
  stripBase.position.set(0, -0.22, 0);
  group.add(stripBase);

  for (let i = 0; i < specs.length; i++) {
    const sp = specs[i];
    const tile = new THREE.Mesh(tileGeom, i % 2 === 0 ? lightMat : darkMat);
    tile.position.set(sp.x, -0.08, 0);
    group.add(tile);

    const piece = buildOrthoPiece3D(sp.type, sp.color, setId, setMats);
    piece.position.set(sp.x, 0, 0);
    piece.rotation.y = sp.type === 'n' ? 0 : 0.18;
    group.add(piece);
  }
  scene.add(group);

  // Auto-frame the 4-square strip and all piece silhouettes cleanly without clipping
  const box = new THREE.Box3().setFromObject(group);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const aspect = THUMB_W / THUMB_H;
  const viewH = Math.max(size.y * 1.16, (size.x * 1.08) / aspect);
  const camera = new THREE.OrthographicCamera(
    (-viewH * aspect) / 2,
    (viewH * aspect) / 2,
    viewH / 2,
    -viewH / 2,
    0.1,
    30,
  );
  camera.position.set(center.x + 0.18, center.y + 2.35, center.z + 6.4);
  camera.lookAt(center.x, center.y - 0.04, center.z);

  renderer.render(scene, camera);
  const dataUrl = renderer.domElement.toDataURL('image/png');
  thumbCache.set(key, dataUrl);

  // Free all per-render GPU geometries, materials, and textures without double-disposing shared buffers
  const disposedGeoms = new Set<THREE.BufferGeometry>();
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      if (obj.geometry && !disposedGeoms.has(obj.geometry)) {
        obj.geometry.dispose();
        disposedGeoms.add(obj.geometry);
      }
    }
  });
  setMats.dispose();
  lightTex.dispose();
  darkTex.dispose();
  lightMat.dispose();
  darkMat.dispose();
  baseMat.dispose();
  if (!disposedGeoms.has(tileGeom)) tileGeom.dispose();
  if (!disposedGeoms.has(baseGeom)) baseGeom.dispose();

  return dataUrl;
}

interface SetPreviewThumbProps {
  setId: PieceSetId;
  themeId: ThemeId;
}

export const SetPreviewThumb: React.FC<SetPreviewThumbProps> = ({ setId, themeId }) => {
  const [src, setSrc] = useState<string | null>(() => thumbCache.get(`${setId}::${themeId}`) ?? null);

  useEffect(() => {
    const url = renderSetStripDataUrl(setId, themeId);
    if (url) setSrc(url);
  }, [setId, themeId]);

  if (!src) {
    return <div className="set-thumb-fallback" aria-hidden="true" />;
  }

  return (
    <img
      src={src}
      alt=""
      className="set-thumb-3d-img"
      draggable={false}
    />
  );
};
