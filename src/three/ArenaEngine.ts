import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Color, PieceSymbol, Square } from 'chess.js';
import {
  buildPiece3D,
  createSkinMaterials,
  type ArenaSkin,
  type ArenaSkinPalette,
} from './pieceFactory';
import {
  createCircuitTexture,
  createCrackDecalTexture,
  createCrosshairTexture,
  createGlowDiscTexture,
  createGoldLabelTexture,
  createToonGradientMap,
  createWoodTexture,
} from './proceduralTextures';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export interface ArenaBoardPiece {
  square: Square;
  type: PieceSymbol;
  color: Color;
}

export interface ArenaMoveVisual {
  from: Square;
  to: Square;
  isCapture: boolean;
  capturedType?: PieceSymbol;
  capturedColor?: Color;
  inCheck: boolean;
  isCheckmate: boolean;
  checkedSquare?: Square | null;
}

interface ActiveHop {
  mesh: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  elapsed: number;
  duration: number;
}

interface ActiveParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  elapsed: number;
  life: number;
  fadeStart: number;
  scale0: number;
  gravity: number;
}

interface ActiveSlash {
  mesh: THREE.Mesh;
  elapsed: number;
  life: number;
}

interface ArenaCallbacks {
  onSquareClick: (sq: Square) => void;
}

function sqToWorld(sq: Square): THREE.Vector3 {
  const fileIdx = sq.charCodeAt(0) - 97; // 0..7 (a..h)
  const rankIdx = Number(sq[1]) - 1; // 0..7 (1..8)
  const x = fileIdx - 3.5;
  const z = 3.5 - rankIdx;
  return new THREE.Vector3(x, 0, z);
}

function createStarGeometry(outerR = 0.2, innerR = 0.088, depth = 0.055): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  g.center();
  return g;
}

function createSweatDropGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(0.085, 0.04),
    new THREE.Vector2(0.095, 0.1),
    new THREE.Vector2(0.06, 0.19),
    new THREE.Vector2(0.012, 0.29),
    new THREE.Vector2(0.002, 0.3),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

/**
 * Pure Three.js 3D Chess Arena engine:
 * - Warm studio tabletop lighting with procedural wood grain & raised gold rim coordinates
 * - Supports 3 skins: Studio (glossy lacquer PBR), Anime (3-band cel + ink outline), Cartoon (googly eyes!)
 * - Dynamic parabolic piece hops, katana slash ribbons, 5-point star bursts, sweat drops,
 *   off-board knocked-over captured pieces, toppled checkmate King, and smooth orbit/zoom/cinematic camera!
 */
export class ArenaEngine {
  private container: HTMLElement;
  private callbacks: ArenaCallbacks;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private rafId = 0;
  private lastTime = 0;
  private disposed = false;

  private skin: ArenaSkin = 'studio';
  private toonGrad: THREE.DataTexture;
  private skinPal: ArenaSkinPalette;
  private glowTex: THREE.CanvasTexture;
  private starGeom: THREE.ExtrudeGeometry;
  private sweatGeom: THREE.LatheGeometry;
  private circuitTex: THREE.CanvasTexture;
  private crackTex: THREE.CanvasTexture;
  private crosshairTex: THREE.CanvasTexture;

  private boardGroup = new THREE.Group();
  private pieceGroup = new THREE.Group();
  private fallenGroup = new THREE.Group();
  private indicatorGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  private squareMeshes = new Map<Square, THREE.Mesh>();
  private pieceMeshes = new Map<Square, THREE.Group>();
  private legalMeshes: THREE.Mesh[] = [];
  private activeHops: ActiveHop[] = [];
  private particles: ActiveParticle[] = [];
  private slashes: ActiveSlash[] = [];
  private fallenWhiteCount = 0;
  private fallenBlackCount = 0;
  private toppledKingMesh: THREE.Group | null = null;
  private toppleProgress = 0;

  // Dynamic camera orbit state (smooth damped spherical coordinates)
  private camYaw = 0;
  private targetYaw = 0;
  private camPitch = 0.78;
  private targetPitch = 0.78;
  private camDist = 14.2;
  private targetDist = 14.2;
  private camLook = new THREE.Vector3(0, 0.18, 0.25);
  private targetLook = new THREE.Vector3(0, 0.18, 0.25);
  private shakeTime = 0;
  private shakeMag = 0;
  private hitstopTimer = 0;
  private flipped = false;

  // Pointer orbit vs click detection
  private raycaster = new THREE.Raycaster();
  private pointerDown = false;
  private pointerMoved = false;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private selectedSq: Square | null = null;
  private lastFromSq: Square | null = null;
  private lastToSq: Square | null = null;
  private checkedSq: Square | null = null;
  private legalTargets: Array<{ sq: Square; isCapture: boolean }> = [];
  private currentBoardSnapshot: ArenaBoardPiece[] = [];

  private highlightMatSelect: THREE.MeshBasicMaterial;
  private highlightMatLast: THREE.MeshBasicMaterial;
  private highlightMatCheck: THREE.MeshBasicMaterial;
  private dotMat: THREE.MeshBasicMaterial;
  private ringMat: THREE.MeshBasicMaterial;
  private highlightPlanes: THREE.Mesh[] = [];
  private tableMat!: THREE.MeshStandardMaterial;
  private frameMat!: THREE.MeshPhysicalMaterial;
  private trimMat!: THREE.MeshStandardMaterial;
  private lightSqMat!: THREE.MeshPhysicalMaterial;
  private darkSqMat!: THREE.MeshPhysicalMaterial;
  private tableTexStudio!: THREE.CanvasTexture;
  private frameTexStudio!: THREE.CanvasTexture;
  private lightTexStudio!: THREE.CanvasTexture;
  private darkTexStudio!: THREE.CanvasTexture;
  private labelMats: THREE.MeshBasicMaterial[] = [];

  constructor(container: HTMLElement, initialSkin: ArenaSkin, callbacks: ArenaCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.skin = initialSkin;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.getBgColor(initialSkin));
    this.scene.fog = new THREE.Fog(this.getBgColor(initialSkin), 18, 36);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    container.appendChild(this.renderer.domElement);

    // Zero-download studio reflections via RoomEnvironment
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;

    this.toonGrad = createToonGradientMap();
    this.glowTex = createGlowDiscTexture();
    this.skinPal = createSkinMaterials(this.skin, this.toonGrad);
    this.starGeom = createStarGeometry(0.18, 0.08, 0.05);
    this.sweatGeom = createSweatDropGeometry();
    this.circuitTex = createCircuitTexture(512);
    this.crackTex = createCrackDecalTexture(256);
    this.crosshairTex = createCrosshairTexture(256);

    this.highlightMatSelect = new THREE.MeshBasicMaterial({
      color: '#ffe047',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.highlightMatLast = new THREE.MeshBasicMaterial({
      color: '#58cc02',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.highlightMatCheck = new THREE.MeshBasicMaterial({
      color: '#ff2e44',
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
    });
    this.dotMat = new THREE.MeshBasicMaterial({
      color: '#183a14',
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.ringMat = new THREE.MeshBasicMaterial({
      color: '#ff3b4f',
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });

    this.setupLighting();
    this.buildTableAndBoard();
    this.applyBoardTheme(initialSkin);

    this.scene.add(this.boardGroup);
    this.scene.add(this.indicatorGroup);
    this.scene.add(this.pieceGroup);
    this.scene.add(this.fallenGroup);
    this.scene.add(this.fxGroup);

    this.bindEvents();
    this.updateCameraTransform();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private getBgColor(skin: ArenaSkin): string {
    if (skin === 'manga') return '#07080b';
    if (skin === 'anime') return '#0f1628';
    if (skin === 'cartoon') return '#2f5e4f';
    return '#1d120c';
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight('#fff4e0', '#382012', 0.65);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff0d2', 1.48);
    key.position.set(6.5, 13.5, 8.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 32;
    const d = 7.2;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    key.shadow.radius = 2.6;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#8ac4ff', 0.62);
    rim.position.set(-7, 6.5, -8.5);
    this.scene.add(rim);

    const warmBounce = new THREE.PointLight('#ffbd72', 0.85, 22);
    warmBounce.position.set(-4.5, 3.2, 5.5);
    this.scene.add(warmBounce);
  }

  private buildTableAndBoard() {
    // Rich warm wooden studio tabletop surrounding the board
    this.tableTexStudio = createWoodTexture({
      baseHex: '#9b592d',
      grainHex: '#b46e3c',
      darkHex: '#592e14',
      rings: 24,
      size: 512,
      seed: 3,
    });
    this.tableTexStudio.repeat.set(3, 2.2);
    this.tableMat = new THREE.MeshStandardMaterial({
      map: this.tableTexStudio,
      roughness: 0.44,
      metalness: 0.04,
    });
    const tableMesh = new THREE.Mesh(new THREE.PlaneGeometry(64, 52), this.tableMat);
    tableMesh.rotation.x = -Math.PI / 2;
    tableMesh.position.y = -0.34;
    tableMesh.receiveShadow = true;
    this.boardGroup.add(tableMesh);

    // Beveled dark mahogany outer frame
    this.frameTexStudio = createWoodTexture({
      baseHex: '#632919',
      grainHex: '#803a24',
      darkHex: '#331209',
      rings: 16,
      size: 512,
      seed: 8,
    });
    this.frameMat = new THREE.MeshPhysicalMaterial({
      map: this.frameTexStudio,
      roughness: 0.24,
      metalness: 0.05,
      clearcoat: 0.8,
      clearcoatRoughness: 0.14,
    });
    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.36, 9.4), this.frameMat);
    frameMesh.position.y = -0.195;
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    this.boardGroup.add(frameMesh);

    // Hairline gold border trim strictly BETWEEN frame (-0.015) and squares (0.000)
    this.trimMat = new THREE.MeshStandardMaterial({
      color: '#efc461',
      roughness: 0.25,
      metalness: 0.88,
    });
    const trimMesh = new THREE.Mesh(new THREE.BoxGeometry(8.22, 0.02, 8.22), this.trimMat);
    trimMesh.position.y = -0.019;
    this.boardGroup.add(trimMesh);

    // 64 wooden squares (top face cleanly at y = 0.000!)
    this.lightTexStudio = createWoodTexture({
      baseHex: '#eed9b7',
      grainHex: '#dfc397',
      darkHex: '#bf9b69',
      rings: 12,
      size: 256,
      seed: 12,
    });
    this.darkTexStudio = createWoodTexture({
      baseHex: '#6d261e',
      grainHex: '#88342a',
      darkHex: '#3a110c',
      rings: 12,
      size: 256,
      seed: 22,
    });
    this.lightSqMat = new THREE.MeshPhysicalMaterial({
      map: this.lightTexStudio,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.52,
      clearcoatRoughness: 0.16,
    });
    this.darkSqMat = new THREE.MeshPhysicalMaterial({
      map: this.darkTexStudio,
      roughness: 0.22,
      metalness: 0.03,
      clearcoat: 0.68,
      clearcoatRoughness: 0.12,
    });

    const sqGeom = new THREE.BoxGeometry(1, 0.06, 1);
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = `${FILES[f]}${RANKS[r]}` as Square;
        const isLight = (f + r) % 2 === 0;
        const mesh = new THREE.Mesh(sqGeom, isLight ? this.lightSqMat : this.darkSqMat);
        const pos = sqToWorld(sq);
        mesh.position.set(pos.x, -0.03, pos.z);
        mesh.receiveShadow = true;
        mesh.userData = { square: sq };
        this.boardGroup.add(mesh);
        this.squareMeshes.set(sq, mesh);
      }
    }

    // Raised metallic coordinates (a-h along near edge, 1-8 along left edge)
    const coordPlane = new THREE.PlaneGeometry(0.46, 0.46);
    for (let f = 0; f < 8; f++) {
      const tex = createGoldLabelTexture(FILES[f]);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
      const label = new THREE.Mesh(coordPlane, mat);
      label.rotation.x = -Math.PI / 2;
      label.position.set(f - 3.5, -0.008, 4.4);
      this.boardGroup.add(label);
      this.labelMats.push(mat);
    }
    for (let r = 0; r < 8; r++) {
      const tex = createGoldLabelTexture(String(8 - r));
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
      const label = new THREE.Mesh(coordPlane, mat);
      label.rotation.x = -Math.PI / 2;
      label.position.set(-4.4, -0.008, r - 3.5);
      this.boardGroup.add(label);
      this.labelMats.push(mat);
    }

    // Engraved gold brand plaque along the far wooden rim
    const brandTex = createGoldLabelTexture('chessmaxx', {
      width: 512,
      height: 128,
      fontSize: 64,
    });
    const brandMat = new THREE.MeshBasicMaterial({
      map: brandTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    });
    const brandMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), brandMat);
    brandMesh.rotation.x = -Math.PI / 2;
    brandMesh.position.set(0, -0.008, -4.4);
    this.boardGroup.add(brandMesh);
    this.labelMats.push(brandMat);
  }

  private applyBoardTheme(skin: ArenaSkin) {
    if (skin === 'manga') {
      this.tableMat.map = this.circuitTex;
      this.tableMat.color.set('#ffffff');
      this.tableMat.roughness = 0.82;
      this.frameMat.map = null;
      this.frameMat.color.set('#14171f');
      this.trimMat.color.set('#f1f5f9');
      this.lightSqMat.map = null;
      this.lightSqMat.color.set('#f4f6fa');
      this.darkSqMat.map = null;
      this.darkSqMat.color.set('#171920');
    } else if (skin === 'anime') {
      this.tableMat.map = null;
      this.tableMat.color.set('#0f172a');
      this.tableMat.roughness = 0.65;
      this.frameMat.map = null;
      this.frameMat.color.set('#18243d');
      this.trimMat.color.set('#38bdf8');
      this.lightSqMat.map = null;
      this.lightSqMat.color.set('#c8daf0');
      this.darkSqMat.map = null;
      this.darkSqMat.color.set('#263a5c');
    } else if (skin === 'cartoon') {
      this.tableMat.map = null;
      this.tableMat.color.set('#31695b');
      this.tableMat.roughness = 0.68;
      this.frameMat.map = null;
      this.frameMat.color.set('#f5f0e1');
      this.trimMat.color.set('#c9ae72');
      this.lightSqMat.map = null;
      this.lightSqMat.color.set('#f6e7bd');
      this.darkSqMat.map = null;
      this.darkSqMat.color.set('#c9ae72');
    } else {
      this.tableMat.map = this.tableTexStudio;
      this.tableMat.color.set('#ffffff');
      this.tableMat.roughness = 0.44;
      this.frameMat.map = this.frameTexStudio;
      this.frameMat.color.set('#ffffff');
      this.trimMat.color.set('#efc461');
      this.lightSqMat.map = this.lightTexStudio;
      this.lightSqMat.color.set('#ffffff');
      this.darkSqMat.map = this.darkTexStudio;
      this.darkSqMat.color.set('#ffffff');
    }
    this.tableMat.needsUpdate = true;
    this.frameMat.needsUpdate = true;
    this.trimMat.needsUpdate = true;
    this.lightSqMat.needsUpdate = true;
    this.darkSqMat.needsUpdate = true;

    const labelTint =
      skin === 'manga'
        ? '#f8fafc'
        : skin === 'anime'
          ? '#7dd3fc'
          : skin === 'cartoon'
            ? '#7c6434'
            : '#ffffff';
    for (const mat of this.labelMats) {
      mat.color.set(labelTint);
    }
  }

  public setSkin(nextSkin: ArenaSkin) {
    if (this.skin === nextSkin) return;
    this.skin = nextSkin;
    const bg = this.getBgColor(nextSkin);
    this.scene.background = new THREE.Color(bg);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.set(bg);
    }

    this.applyBoardTheme(nextSkin);
    this.skinPal.dispose();
    this.skinPal = createSkinMaterials(nextSkin, this.toonGrad);
    this.rebuildPieces(this.currentBoardSnapshot);
  }

  public setFlipped(flipped: boolean) {
    if (this.flipped === flipped) return;
    this.flipped = flipped;
    this.targetYaw = flipped ? Math.PI : 0;
  }

  public resetCamera() {
    this.targetYaw = this.flipped ? Math.PI : 0;
    this.targetPitch = 0.78;
    this.targetDist = 14.2;
    this.targetLook.set(0, 0.18, 0.25);
  }

  public syncBoard(pieces: ArenaBoardPiece[], moveVisual?: ArenaMoveVisual) {
    this.currentBoardSnapshot = pieces;
    if (!moveVisual) {
      this.toppledKingMesh = null;
      this.toppleProgress = 0;
      this.clearFallen();
      this.rebuildPieces(pieces);
      return;
    }

    // Handle knocked-over captured piece tumbling off to the wood tabletop!
    if (moveVisual.isCapture && moveVisual.capturedType && moveVisual.capturedColor) {
      this.spawnCapturedFX(moveVisual.to, moveVisual.capturedType, moveVisual.capturedColor);
      const victimMesh = this.pieceMeshes.get(moveVisual.to);
      if (victimMesh) {
        this.pieceGroup.remove(victimMesh);
        this.pieceMeshes.delete(moveVisual.to);
      }
    }

    // Animate moving piece in a crisp parabolic arc
    const mover = this.pieceMeshes.get(moveVisual.from);
    const destPos = sqToWorld(moveVisual.to);
    if (mover) {
      this.pieceMeshes.delete(moveVisual.from);
      this.pieceMeshes.set(moveVisual.to, mover);
      this.activeHops.push({
        mesh: mover,
        start: mover.position.clone(),
        end: destPos,
        elapsed: 0,
        duration: 0.28,
      });

      // Handle castling/promotion sync cleanly after moving piece is registered
      const expected = pieces.find((p) => p.square === moveVisual.to);
      if (expected && expected.type !== mover.userData.type) {
        this.pieceGroup.remove(mover);
        const promoted = buildPiece3D(expected.type, expected.color, this.skin, this.skinPal);
        promoted.position.copy(destPos);
        this.pieceGroup.add(promoted);
        this.pieceMeshes.set(moveVisual.to, promoted);
        this.activeHops = this.activeHops.filter((h) => h.mesh !== mover);
      }
    } else {
      this.rebuildPieces(pieces);
    }

    // Ensure castled rook or en-passant captures match chess.js state
    const expectedSet = new Set(pieces.map((p) => p.square));
    for (const [sq, mesh] of Array.from(this.pieceMeshes.entries())) {
      if (!expectedSet.has(sq)) {
        this.pieceGroup.remove(mesh);
        this.pieceMeshes.delete(sq);
      }
    }
    for (const p of pieces) {
      if (!this.pieceMeshes.has(p.square)) {
        const m = buildPiece3D(p.type, p.color, this.skin, this.skinPal);
        m.position.copy(sqToWorld(p.square));
        this.pieceGroup.add(m);
        this.pieceMeshes.set(p.square, m);
      }
    }

    this.lastFromSq = moveVisual.from;
    this.lastToSq = moveVisual.to;
    this.checkedSq = moveVisual.inCheck ? moveVisual.checkedSquare ?? null : null;

    if (moveVisual.inCheck && moveVisual.checkedSquare) {
      this.spawnCheckFX(moveVisual.checkedSquare);
    }

    if (moveVisual.isCheckmate && moveVisual.checkedSquare) {
      const kingMesh = this.pieceMeshes.get(moveVisual.checkedSquare);
      if (kingMesh) {
        this.toppledKingMesh = kingMesh;
        this.toppleProgress = 0;
      }
      this.spawnCheckmateFX(moveVisual.checkedSquare);
    }

    this.refreshIndicators();
  }

  public setHighlights(
    selected: Square | null,
    legal: Array<{ sq: Square; isCapture: boolean }>,
    lastFrom: Square | null,
    lastTo: Square | null,
    checked: Square | null,
  ) {
    this.selectedSq = selected;
    this.legalTargets = legal;
    this.lastFromSq = lastFrom;
    this.lastToSq = lastTo;
    this.checkedSq = checked;
    this.refreshIndicators();
  }

  private clearFallen() {
    while (this.fallenGroup.children.length > 0) {
      this.fallenGroup.remove(this.fallenGroup.children[0]);
    }
    this.fallenWhiteCount = 0;
    this.fallenBlackCount = 0;
  }

  private rebuildPieces(pieces: ArenaBoardPiece[]) {
    this.activeHops = [];
    while (this.pieceGroup.children.length > 0) {
      this.pieceGroup.remove(this.pieceGroup.children[0]);
    }
    this.pieceMeshes.clear();

    for (const p of pieces) {
      const mesh = buildPiece3D(p.type, p.color, this.skin, this.skinPal);
      const pos = sqToWorld(p.square);
      mesh.position.copy(pos);
      this.pieceGroup.add(mesh);
      this.pieceMeshes.set(p.square, mesh);
    }
  }

  private refreshIndicators() {
    for (const m of this.highlightPlanes) {
      this.indicatorGroup.remove(m);
      m.geometry.dispose();
    }
    this.highlightPlanes = [];
    for (const m of this.legalMeshes) {
      this.indicatorGroup.remove(m);
      m.geometry.dispose();
    }
    this.legalMeshes = [];

    const addPlane = (sq: Square, mat: THREE.MeshBasicMaterial, yOffset = 0.006) => {
      const p = sqToWorld(sq);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), mat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(p.x, yOffset, p.z);
      this.indicatorGroup.add(plane);
      this.highlightPlanes.push(plane);
    };

    if (this.lastFromSq) addPlane(this.lastFromSq, this.highlightMatLast, 0.005);
    if (this.lastToSq) addPlane(this.lastToSq, this.highlightMatLast, 0.005);
    if (this.selectedSq) addPlane(this.selectedSq, this.highlightMatSelect, 0.007);
    if (this.checkedSq) addPlane(this.checkedSq, this.highlightMatCheck, 0.008);

    for (const t of this.legalTargets) {
      const p = sqToWorld(t.sq);
      if (t.isCapture) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.45, 32), this.ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(p.x, 0.015, p.z);
        this.indicatorGroup.add(ring);
        this.legalMeshes.push(ring);
      } else {
        const dot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), this.dotMat);
        dot.rotation.x = -Math.PI / 2;
        dot.position.set(p.x, 0.015, p.z);
        this.indicatorGroup.add(dot);
        this.legalMeshes.push(dot);
      }
    }
  }

  private spawnCapturedFX(atSq: Square, capType: PieceSymbol, capColor: Color) {
    const pos = sqToWorld(atSq);
    this.shakeTime = 0.22;
    this.shakeMag = this.skin === 'anime' || this.skin === 'manga' ? 0.24 : 0.14;
    if (this.skin === 'anime' || this.skin === 'manga') {
      this.hitstopTimer = 0.055; // Punchy impact frame!
    }

    // Add knocked-over captured piece resting on the wooden tabletop beside the board!
    const fallen = buildPiece3D(capType, capColor, this.skin, this.skinPal);
    const isW = capColor === 'w';
    const idx = isW ? this.fallenWhiteCount++ : this.fallenBlackCount++;
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const fx = isW ? 5.6 + col * 0.72 : -5.6 - col * 0.72;
    const fz = (isW ? 3.2 : -3.2) + (isW ? -row * 0.72 : row * 0.72);
    fallen.position.set(fx, -0.02, fz);
    fallen.rotation.set(Math.PI / 2 - 0.12, (idx * 1.1) % Math.PI, 0.3);
    fallen.scale.setScalar(0.86);
    this.fallenGroup.add(fallen);

    if (this.skin === 'manga') {
      // Manga shattered fracture decal on the square!
      const crackMat = new THREE.MeshBasicMaterial({
        map: this.crackTex,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
      });
      const crackMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.18), crackMat);
      crackMesh.rotation.x = -Math.PI / 2;
      crackMesh.position.set(pos.x, 0.02, pos.z);
      this.fxGroup.add(crackMesh);
      this.slashes.push({ mesh: crackMesh, elapsed: 0, life: 1.15 });

      // Blazing diagonal white manga speed-line slash
      const slashMat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 1,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const slashMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.14), slashMat);
      slashMesh.position.set(pos.x, 0.92, pos.z);
      slashMesh.rotation.set(0.18, this.camYaw, -0.72);
      this.fxGroup.add(slashMesh);
      this.slashes.push({ mesh: slashMesh, elapsed: 0, life: 0.34 });

      // Sharp monochrome jagged debris chips
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2 + Math.random() * 0.25;
        const speed = 2.4 + Math.random() * 2.8;
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? '#ffffff' : '#1b1f26',
          transparent: true,
          opacity: 1,
        });
        const chip = new THREE.Mesh(new THREE.TetrahedronGeometry(0.1, 0), mat);
        chip.position.set(pos.x, 0.52, pos.z);
        this.fxGroup.add(chip);
        this.particles.push({
          mesh: chip,
          vel: new THREE.Vector3(Math.cos(ang) * speed, 2.8 + Math.random() * 2.4, Math.sin(ang) * speed),
          rotVel: new THREE.Vector3(8, 10, 6),
          elapsed: 0,
          life: 0.8,
          fadeStart: 0.38,
          scale0: 1.05,
          gravity: 8.5,
        });
      }
      return;
    }

    if (this.skin === 'anime') {
      // Dramatic diagonal katana slash energy ribbon
      const slashMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const slashMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.16), slashMat);
      slashMesh.position.set(pos.x, 0.88, pos.z);
      slashMesh.rotation.set(0.2, this.camYaw, -0.68);
      this.fxGroup.add(slashMesh);
      this.slashes.push({ mesh: slashMesh, elapsed: 0, life: 0.32 });

      // Crisp cyan/crimson shards
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const speed = 2.6 + Math.random() * 2.4;
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? '#38bdf8' : '#f43f5e',
          transparent: true,
          opacity: 1,
        });
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), mat);
        m.position.set(pos.x, 0.65, pos.z);
        this.fxGroup.add(m);
        this.particles.push({
          mesh: m,
          vel: new THREE.Vector3(Math.cos(ang) * speed, 2.5 + Math.random() * 2, Math.sin(ang) * speed),
          rotVel: new THREE.Vector3(6, 8, 4),
          elapsed: 0,
          life: 0.65,
          fadeStart: 0.3,
          scale0: 1,
          gravity: 8,
        });
      }
      return;
    }

    // Studio & Cartoon: joyful 5-pointed golden stars bursting outward!
    const count = this.skin === 'cartoon' ? 12 : 8;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.2;
      const speed = 1.6 + Math.random() * 1.8;
      const mat = new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? '#fff29c' : '#ffd02a',
        emissive: '#e09d00',
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.5,
        transparent: true,
        opacity: 1,
      });
      const star = new THREE.Mesh(this.starGeom, mat);
      star.position.set(pos.x, 0.72, pos.z);
      this.fxGroup.add(star);
      this.particles.push({
        mesh: star,
        vel: new THREE.Vector3(Math.cos(ang) * speed, 2.8 + Math.random() * 1.6, Math.sin(ang) * speed),
        rotVel: new THREE.Vector3(Math.random() * 5, 5 + Math.random() * 4, Math.random() * 4),
        elapsed: 0,
        life: 0.88,
        fadeStart: 0.42,
        scale0: 0.9 + Math.random() * 0.35,
        gravity: 6.5,
      });
    }
  }

  private spawnCheckFX(kingSq: Square) {
    const pos = sqToWorld(kingSq);
    this.shakeTime = 0.16;
    this.shakeMag = 0.1;

    if (this.skin === 'manga') {
      // Glowing white concentric crosshair ring pulsing beneath the checked King!
      const ringMat = new THREE.MeshBasicMaterial({
        map: this.crosshairTex,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pos.x, 0.025, pos.z);
      this.fxGroup.add(ring);
      this.slashes.push({ mesh: ring, elapsed: 0, life: 1.1 });
      return;
    }

    // Expressive anime panic sweat drops popping beside the checked King!
    const sweatMat = new THREE.MeshPhysicalMaterial({
      color: '#5ecbff',
      emissive: '#0284c7',
      emissiveIntensity: 0.35,
      roughness: 0.08,
      clearcoat: 1,
      transparent: true,
      opacity: 1,
    });
    for (const side of [-1, 1]) {
      const drop = new THREE.Mesh(this.sweatGeom, sweatMat.clone());
      drop.position.set(pos.x + side * 0.36, 1.48, pos.z);
      drop.rotation.z = side * -0.42;
      this.fxGroup.add(drop);
      this.particles.push({
        mesh: drop,
        vel: new THREE.Vector3(side * 0.95, 1.9, 0.1),
        rotVel: new THREE.Vector3(0, 0, side * -1.4),
        elapsed: 0,
        life: 0.95,
        fadeStart: 0.45,
        scale0: 1.05,
        gravity: 4.5,
      });
    }
  }

  private spawnCheckmateFX(kingSq: Square) {
    const pos = sqToWorld(kingSq);
    // Dramatic cinematic push-in dolly straight toward the mated King!
    this.targetLook.set(pos.x, 0.55, pos.z);
    this.targetDist = 7.4;
    this.targetPitch = 0.62;
    this.shakeTime = 0.4;
    this.shakeMag = 0.22;

    // Dramatic vertical white light pillar beam on Manga checkmate!
    if (this.skin === 'manga') {
      const beamMat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 14, 24, 1, true), beamMat);
      beam.position.set(pos.x, 7, pos.z);
      this.fxGroup.add(beam);
      this.slashes.push({ mesh: beam, elapsed: 0, life: 2.2 });
    }

    // Big golden star fountain over the checkmated King
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const speed = 1.6 + Math.random() * 2.6;
      const mat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? '#ffd84d' : '#fff7c2',
        emissive: '#e0a200',
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 1,
      });
      const star = new THREE.Mesh(this.starGeom, mat);
      star.position.set(pos.x, 1.25, pos.z);
      this.fxGroup.add(star);
      this.particles.push({
        mesh: star,
        vel: new THREE.Vector3(Math.cos(ang) * speed, 3.6 + Math.random() * 2.2, Math.sin(ang) * speed),
        rotVel: new THREE.Vector3(4, 7, 3),
        elapsed: 0,
        life: 1.6,
        fadeStart: 0.9,
        scale0: 1.25,
        gravity: 5.5,
      });
    }
  }

  private updateCameraTransform() {
    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      sx = (Math.random() - 0.5) * this.shakeMag;
      sy = (Math.random() - 0.5) * this.shakeMag;
    }

    const r = this.camDist;
    const x = this.camLook.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * r + sx;
    const y = this.camLook.y + Math.sin(this.camPitch) * r + sy;
    const z = this.camLook.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * r;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(this.camLook);
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const dt = rawDt;

    // Smooth damped camera interpolation
    const damp = 1 - Math.exp(-7.5 * dt);
    this.camYaw += (this.targetYaw - this.camYaw) * damp;
    this.camPitch += (this.targetPitch - this.camPitch) * damp;
    this.camDist += (this.targetDist - this.camDist) * damp;
    this.camLook.lerp(this.targetLook, damp);
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.updateCameraTransform();

    // Update parabolic move arcs with juicy squash-and-stretch landing!
    for (let i = this.activeHops.length - 1; i >= 0; i--) {
      const hop = this.activeHops[i];
      hop.elapsed += dt;
      const t = Math.min(1, hop.elapsed / hop.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      hop.mesh.position.lerpVectors(hop.start, hop.end, ease);
      const dist = hop.start.distanceTo(hop.end);
      const arcH = Math.min(1.65, 0.48 + dist * 0.16);
      hop.mesh.position.y = Math.sin(t * Math.PI) * arcH;

      // Subtle cartoonish stretch mid-air, soft squash on impact
      if (t < 0.85) {
        const st = 1 + Math.sin(t * Math.PI) * 0.08;
        hop.mesh.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
      } else {
        const land = (t - 0.85) / 0.15;
        const sq = 1 - Math.sin(land * Math.PI) * 0.12;
        hop.mesh.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      }

      if (t >= 1) {
        hop.mesh.position.copy(hop.end);
        hop.mesh.scale.set(1, 1, 1);
        this.activeHops.splice(i, 1);
      }
    }

    // Toppled King dramatic fall on checkmate!
    if (this.toppledKingMesh && this.toppleProgress < 1) {
      this.toppleProgress = Math.min(1, this.toppleProgress + dt * 2.2);
      const e = 1 - Math.pow(1 - this.toppleProgress, 3);
      this.toppledKingMesh.rotation.z = e * (Math.PI / 2 - 0.08);
      this.toppledKingMesh.position.y = e * 0.34;
    }

    // Update particles (stars, shards, sweat drops)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.elapsed += dt;
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      if (p.elapsed > p.fadeStart) {
        const f = 1 - (p.elapsed - p.fadeStart) / (p.life - p.fadeStart);
        const mat = p.mesh.material as THREE.MeshStandardMaterial;
        mat.opacity = Math.max(0, f);
        p.mesh.scale.setScalar(Math.max(0.01, p.scale0 * f));
      }
      if (p.elapsed >= p.life) {
        this.fxGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }

    // Update katana slash ribbons
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.elapsed += dt;
      const t = s.elapsed / s.life;
      s.mesh.scale.set(1 + t * 0.5, Math.max(0.05, 1 - t * 0.9), 1);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t);
      if (t >= 1) {
        this.fxGroup.remove(s.mesh);
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
        this.slashes.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  private getSquareAtPointer(e: PointerEvent): Square | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(Array.from(this.squareMeshes.values()), false);
    if (hits.length > 0) {
      return hits[0].object.userData.square as Square;
    }
    // Fallback: allow clicking the 3D piece mesh directly!
    const pieceHits = this.raycaster.intersectObjects(Array.from(this.pieceMeshes.values()), true);
    if (pieceHits.length > 0) {
      let obj: THREE.Object3D | null = pieceHits[0].object;
      while (obj && obj.parent !== this.pieceGroup) obj = obj.parent;
      if (obj) {
        for (const [sq, mesh] of this.pieceMeshes.entries()) {
          if (mesh === obj) return sq;
        }
      }
    }
    return null;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDown = true;
    this.pointerMoved = false;
    this.pointerStartX = e.clientX;
    this.pointerStartY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.pointerDown) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (Math.hypot(e.clientX - this.pointerStartX, e.clientY - this.pointerStartY) > 6) {
      this.pointerMoved = true;
    }
    if (this.pointerMoved) {
      this.targetYaw -= dx * 0.008;
      this.targetPitch = Math.max(0.32, Math.min(1.42, this.targetPitch + dy * 0.007));
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.pointerDown) return;
    this.pointerDown = false;
    if (!this.pointerMoved) {
      const sq = this.getSquareAtPointer(e);
      if (sq) this.callbacks.onSquareClick(sq);
    }
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.targetDist = Math.max(6.4, Math.min(18, this.targetDist + e.deltaY * 0.008));
  };

  private onResize = () => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('resize', this.onResize);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onResize);

    this.skinPal.dispose();
    this.toonGrad.dispose();
    this.glowTex.dispose();
    this.starGeom.dispose();
    this.sweatGeom.dispose();
    this.circuitTex.dispose();
    this.crackTex.dispose();
    this.crosshairTex.dispose();
    this.highlightMatSelect.dispose();
    this.highlightMatLast.dispose();
    this.highlightMatCheck.dispose();
    this.dotMat.dispose();
    this.ringMat.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
