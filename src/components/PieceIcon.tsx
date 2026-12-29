import React, { useEffect, useState } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import * as THREE from 'three';
import type { PieceSetId } from '../config/skins';
import { usePieceSet } from '../context/PieceSetContext';
import { buildOrthoPiece3D, createUniversalSetMaterials } from '../three/orthoPieces';
import { createToonGradientMap } from '../three/proceduralTextures';

const STATIC_HD_ICONS: Partial<Record<string, string>> = {
  'k:w': '/icons/king-w.png',
  'k:b': '/icons/king-b.png',
  'q:w': '/icons/queen-w.png',
};

const ICON_SIZE = 160;
const renderCache = new Map<string, string>();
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
    r.setSize(ICON_SIZE, ICON_SIZE, false);
    r.shadowMap.enabled = false;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    sharedRenderer = r;
    return r;
  } catch {
    return null;
  }
}

function render3DPieceIcon(type: PieceSymbol, color: Color, setId: PieceSetId): string | null {
  const key = `${type}:${color}:${setId}`;
  const cached = renderCache.get(key);
  if (cached) return cached;

  const renderer = getSharedRenderer();
  if (!renderer) return null;

  if (!sharedToon) sharedToon = createToonGradientMap();
  const scene = new THREE.Scene();
  scene.background = null;

  const hemi = new THREE.HemisphereLight('#fffdf8', '#425266', 1.55);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight('#fff8ec', 1.2);
  keyLight.position.set(3.5, 6.5, 5.5);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight('#c4e5ff', 0.65);
  rimLight.position.set(-4.5, 3.0, -3.5);
  scene.add(rimLight);

  const mats = createUniversalSetMaterials(setId, sharedToon);
  const mesh = buildOrthoPiece3D(type, color, setId, mats);
  // Show knight clearly facing right in profile!
  if (type === 'n') mesh.rotation.y = Math.PI * 0.06;
  else mesh.rotation.y = 0.24;
  scene.add(mesh);

  const box = new THREE.Box3().setFromObject(mesh);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const maxDim = Math.max(size.x, size.y, size.z) * 1.18;
  const camera = new THREE.OrthographicCamera(
    -maxDim / 2,
    maxDim / 2,
    maxDim / 2,
    -maxDim / 2,
    0.1,
    25,
  );
  camera.position.set(center.x + 0.12, center.y + 0.62, center.z + 5.2);
  camera.lookAt(center.x, center.y, center.z);

  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  renderCache.set(key, url);

  const disposed = new Set<THREE.BufferGeometry>();
  mesh.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      if (obj.geometry && !disposed.has(obj.geometry)) {
        obj.geometry.dispose();
        disposed.add(obj.geometry);
      }
    }
  });
  mats.dispose();
  return url;
}

interface PieceIconProps {
  type: PieceSymbol;
  color: Color;
  pieceSet?: PieceSetId;
  /** Prefer crisp vinyl-clay static HD cutouts (King/Queen) regardless of active set. */
  useClassicStudio?: boolean;
  className?: string;
}

/**
 * High-definition chess piece emblem for UI chrome (chips, side pickers, set pills, brawl cards).
 * Uses studio-lit vinyl cutouts for classic King/Queen and cached real 3D WebGL snapshots for all other pieces.
 */
export const PieceIcon: React.FC<PieceIconProps> = ({
  type,
  color,
  pieceSet,
  useClassicStudio = false,
  className = '',
}) => {
  const activeSet = usePieceSet();
  const resolvedSet = pieceSet ?? activeSet;
  const staticUrl =
    useClassicStudio || resolvedSet === 'classic'
      ? STATIC_HD_ICONS[`${type}:${color}`]
      : undefined;

  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(() => {
    if (staticUrl) return staticUrl;
    return renderCache.get(`${type}:${color}:${resolvedSet}`) ?? null;
  });

  useEffect(() => {
    if (staticUrl) {
      setSnapshotUrl(staticUrl);
      return;
    }
    const url = render3DPieceIcon(type, color, resolvedSet);
    if (url) setSnapshotUrl(url);
  }, [type, color, resolvedSet, staticUrl]);

  const src = staticUrl ?? snapshotUrl;
  if (!src) return null;

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`hd-piece-icon${color === 'w' ? ' is-white' : ' is-black'} ${className}`.trim()}
    />
  );
};
