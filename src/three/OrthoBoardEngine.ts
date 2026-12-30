import * as THREE from 'three';
import type { Color, PieceSymbol, Square } from 'chess.js';
import type { PieceSetId, ThemeId } from '../config/skins';
import type { HintMoveOption } from '../utils/moveEvaluator';
import { createUniversalSetMaterials, buildOrthoPiece3D, type SetMaterials } from './orthoPieces';
import { ORTHO_THEME_PALETTES, type OrthoThemeColors } from './orthoThemes';
import { buildThemeProps, type ThemePropsHandle, type WindRibbonEntry } from './themeProps';
import { createThemeAtmosphere, type AtmosphereHandle } from './themeAtmosphere';
import { getDeviceProfile, type DeviceProfile } from './deviceTier';
import {
  createCarvedSlabTopTexture,
  createCliffWallTexture,
  createGoldLabelTexture,
  createPaintedTileTexture,
  createToonGradientMap,
  createWaterPoolTexture,
} from './proceduralTextures';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export type CameraAngleMode = 'iso' | 'front';

// Locked orthographic camera presets (zero manual orbit dragging; clean 180 deg turn flip!)
const ISO_YAW = 0.64;
const ISO_PITCH = 0.66;
const ISO_FRUSTUM = 17.6;

const FRONT_YAW = 0; // Straight-on classic chess angle keeping full 3D diorama!
const FRONT_PITCH = 0.88;
const FRONT_FRUSTUM = 14.8;

const CAM_DIST = 26;

export interface OrthoBoardPiece {
  square: Square;
  type: PieceSymbol;
  color: Color;
}

export interface OrthoMoveAnim {
  from: Square;
  to: Square;
  seq: number;
  isCapture?: boolean;
  capturedColor?: Color;
  wasDragged?: boolean;
}

export interface OrthoBoardCallbacks {
  onSquareClick: (sq: Square) => void;
  canDragPiece?: (sq: Square) => boolean;
  onPieceDrop?: (from: Square, to: Square) => boolean;
}

interface ActiveHop {
  mesh: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  elapsed: number;
  duration: number;
  arcHeight: number;
}

interface ActiveSpark {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  elapsed: number;
  life: number;
}

function sqToWorld(sq: Square): THREE.Vector3 {
  const f = sq.charCodeAt(0) - 97;
  const r = Number(sq[1]) - 1;
  return new THREE.Vector3(f - 3.5, 0, 3.5 - r);
}

/**
 * Fixed Orthographic 3D Diorama Board Engine.
 * - Locked ISO or Classic FRONT orthographic angles (zero free drag-orbit)
 * - Smooth 180 deg perspective flip between White and Black turns
 * - Silky-smooth 3D Drag-and-Drop + Click-to-Move with zero double-hops
 * - Fused fractured stone island slab, recessed glowing water pools, twin side braziers, drifting motes
 */
export class OrthoBoardEngine {
  private container: HTMLElement;
  private callbacks: OrthoBoardCallbacks;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private renderer: THREE.WebGLRenderer;
  private profile: DeviceProfile;
  private rafId = 0;
  private lastTime = 0;
  private lastRenderMs = 0;
  private lastShadowYaw = -999;
  private clockTime = 0;
  private contextLost = false;
  private disposed = false;

  // Shared reusable indicator & FX geometries/materials to eliminate per-click GC stutter
  private sqPlateGeom = new THREE.PlaneGeometry(0.93, 0.93);
  private frameEdgesGeom = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.95, 0.03, 0.95));
  private ringGeom = new THREE.RingGeometry(0.4, 0.495, 28);
  private dotOuterGeom = new THREE.OctahedronGeometry(0.165, 0);
  private dotInnerGeom = new THREE.OctahedronGeometry(0.11, 0);
  private sparkGeom = new THREE.OctahedronGeometry(0.095, 0);
  private whiteFrameMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.88 });

  private pieceSetId: PieceSetId;
  private palette: OrthoThemeColors;
  private toonGrad: THREE.DataTexture;
  private setMats: SetMaterials;

  private hemi!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private brazierLights: THREE.PointLight[] = [];
  private brazierFlames: THREE.Object3D[] = [];
  private propBobTargets: THREE.Object3D[] = [];
  private propSpinTargets: THREE.Object3D[] = [];
  private propPulseLights: THREE.Mesh[] = [];
  private windRibbons: WindRibbonEntry[] = [];
  private atmosphere: AtmosphereHandle | null = null;
  private themeProps: ThemePropsHandle | null = null;

  private slabGroup = new THREE.Group();
  private indicatorGroup = new THREE.Group();
  private arrowGroup = new THREE.Group();
  private pieceGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  private lightSqMat!: THREE.MeshStandardMaterial;
  private darkSqMat!: THREE.MeshStandardMaterial;
  private slabTopMat!: THREE.MeshStandardMaterial;
  private slabSideMat!: THREE.MeshStandardMaterial;
  private slabDeepMat!: THREE.MeshStandardMaterial;
  private rimMat!: THREE.MeshBasicMaterial;
  private waterMat!: THREE.MeshStandardMaterial;
  private rockMat!: THREE.MeshStandardMaterial;
  private inkLineMat!: THREE.LineBasicMaterial;
  private themeTexs: THREE.Texture[] = [];
  private shadowTex!: THREE.CanvasTexture;
  private resizeObserver?: ResizeObserver;
  private labelMats: Array<{ mat: THREE.MeshBasicMaterial; isLightSide: boolean }> = [];

  private squareMeshes = new Map<Square, THREE.Mesh>();
  private pieceMeshes = new Map<Square, THREE.Group>();
  private bobTargets: THREE.Object3D[] = [];
  private currentPieces: OrthoBoardPiece[] = [];
  private activeHops: ActiveHop[] = [];
  private sparks: ActiveSpark[] = [];

  private flipped = false;
  private cameraAngle: CameraAngleMode = 'iso';
  private camYaw = ISO_YAW;
  private targetYaw = ISO_YAW;
  private camPitch = ISO_PITCH;
  private targetPitch = ISO_PITCH;
  private camFrustum = ISO_FRUSTUM;
  private targetFrustum = ISO_FRUSTUM;
  private zoomScale = 1.0; // 1.0 = full island, up to 2.25 = crisp close-up (no panning!)
  private allowZoom = true;
  private autoRotate = false;
  private cachedW = 640;
  private cachedH = 640;
  private lastProjFrustum = -1;
  private lastProjAspect = -1;
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist: number | null = null;

  private hoverSq: Square | null = null;
  private hoverMesh!: THREE.LineSegments;

  // Smooth 3D Drag-and-Drop state
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private draggingSq: Square | null = null;
  private draggingMesh: THREE.Group | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragActive = false;
  private pointerDown = false;
  private pointerSq: Square | null = null;
  private lastDropEnd: { sq: Square; pos: THREE.Vector3 } | null = null;

  private selectedSq: Square | null = null;
  private lastFromSq: Square | null = null;
  private lastToSq: Square | null = null;
  private checkedSq: Square | null = null;
  private checkmateSq: Square | null = null;
  private legalTargets: Array<{ sq: Square; isCapture: boolean }> = [];
  private showPaths = true;
  private lastAnimSeq = -1;
  private toppledKing: THREE.Group | null = null;
  private toppleProg = 0;
  private shakeTimer = 0;

  private raycaster = new THREE.Raycaster();

  constructor(
    container: HTMLElement,
    themeId: ThemeId,
    pieceSetId: PieceSetId,
    callbacks: OrthoBoardCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.pieceSetId = pieceSetId;
    this.palette = ORTHO_THEME_PALETTES[themeId];

    this.scene = new THREE.Scene();
    this.scene.background = null;
    this.scene.fog = new THREE.FogExp2(this.palette.fog, 0.014);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.cachedW = w;
    this.cachedH = h;
    const aspect = w / h;
    this.camera = new THREE.OrthographicCamera(
      (-this.camFrustum * aspect) / 2,
      (this.camFrustum * aspect) / 2,
      this.camFrustum / 2,
      -this.camFrustum / 2,
      4,
      58,
    );

    this.profile = getDeviceProfile();
    this.renderer = new THREE.WebGLRenderer({
      antialias: this.profile.antialias,
      alpha: true,
      powerPreference: this.profile.powerPref,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.profile.maxDpr));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = this.profile.shadowSoft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    // Update shadows strictly on scene/lighting change rather than re-rendering every idle frame!
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    container.appendChild(this.renderer.domElement);

    this.toonGrad = createToonGradientMap();
    this.setMats = createUniversalSetMaterials(pieceSetId, this.toonGrad);

    this.setupLights();
    this.buildSlab();
    this.buildHoverFrame();
    this.applyTheme(themeId);

    this.scene.add(this.slabGroup);
    this.scene.add(this.indicatorGroup);
    this.scene.add(this.hoverMesh);
    this.scene.add(this.arrowGroup);
    this.scene.add(this.pieceGroup);
    this.scene.add(this.fxGroup);

    this.updateCamera();
    this.bindEvents();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private setupLights() {
    this.hemi = new THREE.HemisphereLight(this.palette.hemiSky, this.palette.hemiGround, 1.32);
    this.scene.add(this.hemi);

    this.keyLight = new THREE.DirectionalLight(this.palette.keyColor, 1.15);
    this.keyLight.position.set(10, 18, 11);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(this.profile.shadowSize, this.profile.shadowSize);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 44;
    const d = 8.4;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.keyLight.shadow.radius = 2.6;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(this.palette.rimColor, 0.85);
    this.rimLight.position.set(-10, 8, -9);
    this.scene.add(this.rimLight);
  }

  private addInkedBlock(
    w: number,
    h: number,
    d: number,
    mat: THREE.Material | THREE.Material[],
    x: number,
    y: number,
    z: number,
    rotY = 0,
    cast = true,
  ) {
    const geom = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    this.slabGroup.add(mesh);

    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom, 24), this.inkLineMat);
    edges.position.copy(mesh.position);
    edges.rotation.copy(mesh.rotation);
    this.slabGroup.add(edges);
    return mesh;
  }

  private buildSlab() {
    this.slabTopMat = new THREE.MeshStandardMaterial({ color: this.palette.slabTop, roughness: 0.68, metalness: 0.04 });
    this.slabSideMat = new THREE.MeshStandardMaterial({ color: this.palette.slabSide, roughness: 0.78, metalness: 0.05 });
    this.slabDeepMat = new THREE.MeshStandardMaterial({ color: this.palette.slabDeep, roughness: 0.88, metalness: 0.03 });
    this.rimMat = new THREE.MeshBasicMaterial({ color: this.palette.rimLine });
    this.waterMat = new THREE.MeshStandardMaterial({
      color: this.palette.waterHex,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.92,
    });
    this.rockMat = new THREE.MeshStandardMaterial({ color: this.palette.rockHex, roughness: 0.62, metalness: 0.14 });
    this.inkLineMat = new THREE.LineBasicMaterial({ color: this.palette.inkHex, transparent: true, opacity: 0.5 });

    // Soft radial contact shadow directly beneath the floating island slab (zero edge seam!)
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(128, 128, 28, 128, 128, 124);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
      grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 256, 256);
    }
    this.shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(16.8, 16.8),
      new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.24;
    this.slabGroup.add(floor);

    // Main carved stone/ice tabletop deck with crisp inked edges
    this.addInkedBlock(
      11.0,
      0.52,
      11.0,
      [
        this.slabSideMat,
        this.slabSideMat,
        this.slabTopMat,
        this.slabDeepMat,
        this.slabSideMat,
        this.slabSideMat,
      ],
      0,
      -0.29,
      0,
    );

    // Deep stepped bedrock core underneath
    this.addInkedBlock(10.35, 0.58, 10.35, this.slabDeepMat, 0, -0.82, 0, 0, false);

    // Fused fractured cliff ledges & terraced stone overhangs
    const ledges: Array<[number, number, number, number, number, number]> = [
      [-3.8, -0.44, -5.22, 3.2, 0.72, 1.0],
      [-0.7, -0.52, -5.3, 3.4, 0.84, 0.94],
      [2.6, -0.42, -5.2, 3.5, 0.68, 1.04],
      [-3.8, -0.48, 5.22, 3.3, 0.76, 1.0],
      [-0.6, -0.4, 5.3, 3.2, 0.68, 1.08],
      [2.7, -0.52, 5.24, 3.5, 0.82, 0.98],
      [-5.22, -0.46, -3.2, 1.0, 0.74, 3.5],
      [-5.3, -0.38, 0.1, 0.94, 0.64, 3.4],
      [-5.2, -0.52, 3.3, 1.04, 0.84, 3.2],
      [5.22, -0.44, -3.2, 1.0, 0.72, 3.4],
      [5.3, -0.52, 0.2, 0.96, 0.82, 3.2],
      [5.2, -0.4, 3.4, 1.02, 0.66, 3.3],
      [-5.06, -0.25, -5.06, 1.62, 0.62, 1.62],
      [5.06, -0.29, -5.06, 1.6, 0.68, 1.6],
      [-5.06, -0.27, 5.06, 1.58, 0.66, 1.58],
      [5.06, -0.23, 5.06, 1.64, 0.6, 1.64],
    ];
    for (const [x, y, z, w, h, d] of ledges) {
      this.addInkedBlock(w, h, d, [this.slabSideMat, this.slabSideMat, this.slabTopMat, this.slabDeepMat, this.slabSideMat, this.slabSideMat], x, y, z);
    }

    // Recessed glossy water/ice channels hugging the outer rim
    const pools: Array<[number, number, number, number]> = [
      [-1.0, -4.8, 5.5, 0.74],
      [-4.82, -1.3, 0.74, 4.8],
      [4.82, 1.5, 0.74, 4.4],
      [2.2, 4.82, 3.2, 0.7],
    ];
    for (const [x, z, w, d] of pools) {
      const pool = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), this.waterMat);
      pool.position.set(x, -0.045, z);
      pool.receiveShadow = true;
      this.slabGroup.add(pool);

      const frame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.02, 0.09, d + 0.02)),
        this.inkLineMat,
      );
      frame.position.copy(pool.position);
      this.slabGroup.add(frame);
    }

    // Corner pedestals stay clean so per-theme props (trees, lanterns, crystals, gifts) sit flush!

    // Crisp continuous tactical perimeter rim line hugging the 8x8 arena
    const barThick = 0.068;
    const barLen = 8.18;
    const hGeom = new THREE.BoxGeometry(barLen, 0.055, barThick);
    const vGeom = new THREE.BoxGeometry(barThick, 0.055, barLen);
    const topBar = new THREE.Mesh(hGeom, this.rimMat);
    topBar.position.set(0, 0.015, -4.07);
    const botBar = new THREE.Mesh(hGeom, this.rimMat);
    botBar.position.set(0, 0.015, 4.07);
    const leftBar = new THREE.Mesh(vGeom, this.rimMat);
    leftBar.position.set(-4.07, 0.015, 0);
    const rightBar = new THREE.Mesh(vGeom, this.rimMat);
    rightBar.position.set(4.07, 0.015, 0);
    this.slabGroup.add(topBar, botBar, leftBar, rightBar);

    for (const [cx, cz] of [
      [-4.07, -4.07],
      [4.07, -4.07],
      [-4.07, 4.07],
      [4.07, 4.07],
    ] as Array<[number, number]>) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.18), this.rimMat);
      pin.position.set(cx, 0.025, cz);
      this.slabGroup.add(pin);
    }

    // 64 sculpted hand-painted bevel tiles
    this.lightSqMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.56, metalness: 0.03 });
    this.darkSqMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.58, metalness: 0.04 });
    const tileGeom = new THREE.BoxGeometry(0.96, 0.075, 0.96);

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = `${FILES[f]}${RANKS[r]}` as Square;
        const isLight = (f + r) % 2 === 0;
        const tile = new THREE.Mesh(tileGeom, isLight ? this.lightSqMat : this.darkSqMat);
        const pos = sqToWorld(sq);
        tile.position.set(pos.x, -0.028, pos.z);
        tile.receiveShadow = true;
        tile.userData = { square: sq };
        this.slabGroup.add(tile);
        this.squareMeshes.set(sq, tile);
      }
    }

    // Subtle rim coordinates along stone apron edge
    const coordGeom = new THREE.PlaneGeometry(0.4, 0.4);
    for (let f = 0; f < 8; f++) {
      const tex = createGoldLabelTexture(FILES[f], { color: '#ffffff' });
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
      const mesh = new THREE.Mesh(coordGeom, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(f - 3.5, -0.015, 4.35);
      this.slabGroup.add(mesh);
      this.labelMats.push({ mat, isLightSide: f % 2 === 0 });
    }
    for (let r = 0; r < 8; r++) {
      const tex = createGoldLabelTexture(String(8 - r), { color: '#ffffff' });
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
      const mesh = new THREE.Mesh(coordGeom, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(-4.35, -0.015, r - 3.5);
      this.slabGroup.add(mesh);
      this.labelMats.push({ mat, isLightSide: r % 2 === 0 });
    }
  }

  private buildHoverFrame() {
    const geom = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.95, 0.04, 0.95));
    const mat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.78 });
    this.hoverMesh = new THREE.LineSegments(geom, mat);
    this.hoverMesh.visible = false;
  }

  public applyTheme(themeId: ThemeId) {
    const p = ORTHO_THEME_PALETTES[themeId];
    this.palette = p;

    this.scene.background = null;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(p.fog);
    }

    this.hemi.color.set(p.hemiSky);
    this.hemi.groundColor.set(p.hemiGround);
    this.keyLight.color.set(p.keyColor);
    this.rimLight.color.set(p.rimColor);

    for (const t of this.themeTexs) t.dispose();
    this.themeTexs = [];

    const lightTex = createPaintedTileTexture(p.sqLight, true, 11);
    const darkTex = createPaintedTileTexture(p.sqDark, false, 29);
    const topTex = createCarvedSlabTopTexture(p.slabTop, p.slabCrack, 7);
    const sideTex = createCliffWallTexture(p.slabSide, p.slabDeep, 5);
    const waterTex = createWaterPoolTexture(p.waterHex, p.waterRim);
    this.themeTexs.push(lightTex, darkTex, topTex, sideTex, waterTex);

    this.lightSqMat.map = lightTex;
    this.lightSqMat.needsUpdate = true;
    this.darkSqMat.map = darkTex;
    this.darkSqMat.needsUpdate = true;

    this.slabTopMat.map = topTex;
    this.slabTopMat.color.set('#ffffff');
    this.slabTopMat.needsUpdate = true;

    this.slabSideMat.map = sideTex;
    this.slabSideMat.color.set('#ffffff');
    this.slabSideMat.needsUpdate = true;

    this.slabDeepMat.color.set(p.slabDeep);
    this.rimMat.color.set(p.rimLine);
    this.waterMat.map = waterTex;
    this.waterMat.color.set('#ffffff');
    this.waterMat.needsUpdate = true;
    this.rockMat.color.set(p.rockHex);
    this.inkLineMat.color.set(p.inkHex);

    // Swap per-theme 3D side & corner props cleanly
    if (this.themeProps) {
      this.slabGroup.remove(this.themeProps.group);
      this.themeProps.dispose();
      this.themeProps = null;
    }
    this.themeProps = buildThemeProps(themeId, p);
    this.slabGroup.add(this.themeProps.group);
    this.brazierFlames = this.themeProps.flames;
    this.propBobTargets = this.themeProps.bobTargets;
    this.propSpinTargets = this.themeProps.spinTargets;
    this.propPulseLights = this.themeProps.pulseLights;
    this.windRibbons = this.themeProps.windRibbons;

    if (this.atmosphere) {
      this.scene.remove(this.atmosphere.points);
      this.atmosphere.dispose();
      this.atmosphere = null;
    }
    this.atmosphere = createThemeAtmosphere(this.themeProps.weatherMode, this.renderer.getPixelRatio());
    this.scene.add(this.atmosphere.points);
    for (const l of this.brazierLights) l.color.set(p.sparkColors[0]);

    for (const item of this.labelMats) {
      item.mat.color.set(item.isLightSide ? p.coordLight : p.coordDark);
    }

    this.refreshIndicators();
    this.renderer.shadowMap.needsUpdate = true;
  }

  public setPieceSet(setId: PieceSetId) {
    if (this.pieceSetId === setId) return;
    this.pieceSetId = setId;
    this.setMats.dispose();
    this.setMats = createUniversalSetMaterials(setId, this.toonGrad);
    this.rebuildPieces(this.currentPieces);
    this.renderer.shadowMap.needsUpdate = true;
  }

  private syncTargetCamera() {
    const baseYaw = this.cameraAngle === 'front' ? FRONT_YAW : ISO_YAW;
    const baseFrustum = this.cameraAngle === 'front' ? FRONT_FRUSTUM : ISO_FRUSTUM;
    this.targetYaw = baseYaw + (this.flipped ? Math.PI : 0);
    this.targetPitch = this.cameraAngle === 'front' ? FRONT_PITCH : ISO_PITCH;
    this.targetFrustum = baseFrustum / this.zoomScale;
  }

  public setAutoRotate(enabled: boolean) {
    if (this.autoRotate === enabled) return;
    this.autoRotate = enabled;
    if (!enabled) {
      this.syncTargetCamera();
      const twoPi = Math.PI * 2;
      let diff = (this.camYaw - this.targetYaw) % twoPi;
      if (diff > Math.PI) diff -= twoPi;
      if (diff < -Math.PI) diff += twoPi;
      this.camYaw = this.targetYaw + diff;
    }
  }

  public setAllowZoom(allow: boolean) {
    this.allowZoom = allow;
    if (!allow && this.zoomScale !== 1.0) {
      this.zoomScale = 1.0;
      this.syncTargetCamera();
    }
  }

  public setZoom(scale: number) {
    if (!this.allowZoom) return;
    this.zoomScale = THREE.MathUtils.clamp(scale, 1.0, 2.25);
    this.syncTargetCamera();
  }

  public resetZoom() {
    this.zoomScale = 1.0;
    this.syncTargetCamera();
  }

  public setFlipped(flipped: boolean) {
    if (this.flipped === flipped) return;
    this.flipped = flipped;
    this.syncTargetCamera();
  }

  public setCameraAngle(angle: CameraAngleMode) {
    if (this.cameraAngle === angle) return;
    this.cameraAngle = angle;
    this.syncTargetCamera();
  }

  public syncBoard(pieces: OrthoBoardPiece[], anim?: OrthoMoveAnim) {
    // Release any stale drag safely if state updates underneath
    if (this.draggingMesh) {
      this.draggingMesh.scale.setScalar(1);
      this.draggingMesh = null;
      this.draggingSq = null;
      this.dragActive = false;
    }

    const isFreshReset = pieces.length >= 32 && this.currentPieces.length < 32;
    this.currentPieces = pieces;

    if (!anim || anim.seq === this.lastAnimSeq || isFreshReset) {
      if (isFreshReset) {
        this.toppledKing = null;
        this.toppleProg = 0;
      }
      this.rebuildPieces(pieces);
      return;
    }

    this.lastAnimSeq = anim.seq;

    if (anim.isCapture) {
      this.spawnSparks(anim.to, 16);
      this.shakeTimer = 0.2;
      const victim = this.pieceMeshes.get(anim.to);
      if (victim) {
        this.pieceGroup.remove(victim);
        this.pieceMeshes.delete(anim.to);
      }
    }

    const mover = this.pieceMeshes.get(anim.from);
    const endPos = sqToWorld(anim.to);
    if (mover) {
      this.pieceMeshes.delete(anim.from);
      this.pieceMeshes.set(anim.to, mover);
      const dropStart =
        this.lastDropEnd && this.lastDropEnd.sq === anim.to ? this.lastDropEnd.pos : mover.position.clone();
      this.lastDropEnd = null;

      this.activeHops.push({
        mesh: mover,
        start: dropStart,
        end: endPos,
        elapsed: 0,
        duration: anim.wasDragged ? 0.1 : 0.22,
        arcHeight: anim.wasDragged ? 0.08 : 0.95,
      });
    }

    // Reconcile castling / promotion / Brawl spawns cleanly
    const expectedMap = new Map(pieces.map((p) => [p.square, p]));
    for (const [sq, mesh] of Array.from(this.pieceMeshes.entries())) {
      const exp = expectedMap.get(sq);
      if (!exp || exp.type !== mesh.userData.type || exp.color !== mesh.userData.color) {
        this.pieceGroup.remove(mesh);
        this.pieceMeshes.delete(sq);
        this.activeHops = this.activeHops.filter((h) => h.mesh !== mesh);
      }
    }
    for (const p of pieces) {
      if (!this.pieceMeshes.has(p.square)) {
        const m = buildOrthoPiece3D(p.type, p.color, this.pieceSetId, this.setMats);
        m.position.copy(sqToWorld(p.square));
        this.pieceGroup.add(m);
        this.pieceMeshes.set(p.square, m);
      }
    }
    this.collectBobTargets();
    this.renderer.shadowMap.needsUpdate = true;
  }

  public setHighlights(opts: {
    selected: Square | null;
    legal: Array<{ sq: Square; isCapture: boolean }>;
    lastFrom: Square | null;
    lastTo: Square | null;
    checked: Square | null;
    checkmate: Square | null;
    showPaths: boolean;
  }) {
    this.selectedSq = opts.selected;
    this.legalTargets = opts.legal;
    this.lastFromSq = opts.lastFrom;
    this.lastToSq = opts.lastTo;
    this.checkedSq = opts.checked;
    this.showPaths = opts.showPaths;

    if (opts.checkmate !== this.checkmateSq) {
      this.checkmateSq = opts.checkmate;
      if (opts.checkmate) {
        this.toppledKing = this.pieceMeshes.get(opts.checkmate) ?? null;
        this.toppleProg = 0;
        this.shakeTimer = 0.34;
        this.spawnSparks(opts.checkmate, 24);
      } else {
        this.toppledKing = null;
        this.toppleProg = 0;
      }
    }
    this.refreshIndicators();
  }

  public setHintArrows(hints: HintMoveOption[]) {
    while (this.arrowGroup.children.length > 0) {
      const ch = this.arrowGroup.children[0] as THREE.Mesh;
      this.arrowGroup.remove(ch);
      ch.geometry?.dispose();
      (ch.material as THREE.Material)?.dispose();
    }

    for (const h of hints) {
      const from = sqToWorld(h.from as Square);
      const to = sqToWorld(h.to as Square);
      const dir = new THREE.Vector3().subVectors(to, from);
      const len = dir.length();
      if (len < 0.2) continue;

      const color = h.tier === 'best' ? this.palette.arrowBest : this.palette.arrowExc;
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });

      const shaftLen = Math.max(0.2, len - 0.36);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, shaftLen), mat);
      const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
      const ang = Math.atan2(dir.x, dir.z);
      shaft.position.set(mid.x - Math.sin(ang) * 0.14, 0.068, mid.z - Math.cos(ang) * 0.14);
      shaft.rotation.y = ang;
      this.arrowGroup.add(shaft);

      const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mat);
      head.scale.set(1.12, 0.3, 1.12);
      head.position.set(to.x, 0.088, to.z);
      this.arrowGroup.add(head);
    }
  }

  private collectBobTargets() {
    this.bobTargets = [];
    this.pieceGroup.traverse((obj) => {
      if (obj.userData && obj.userData.bob) {
        this.bobTargets.push(obj);
      }
    });
  }

  private rebuildPieces(pieces: OrthoBoardPiece[]) {
    this.activeHops = [];
    while (this.pieceGroup.children.length > 0) {
      this.pieceGroup.remove(this.pieceGroup.children[0]);
    }
    this.pieceMeshes.clear();

    for (const p of pieces) {
      const m = buildOrthoPiece3D(p.type, p.color, this.pieceSetId, this.setMats);
      m.position.copy(sqToWorld(p.square));
      this.pieceGroup.add(m);
      this.pieceMeshes.set(p.square, m);
    }
    this.collectBobTargets();
    this.renderer.shadowMap.needsUpdate = true;
  }

  private refreshIndicators() {
    while (this.indicatorGroup.children.length > 0) {
      const obj = this.indicatorGroup.children[0] as THREE.Mesh;
      this.indicatorGroup.remove(obj);
      if (obj.material !== this.whiteFrameMat) {
        (obj.material as THREE.Material)?.dispose();
      }
    }

    const addSqPlate = (sq: Square, color: string, opacity: number, y: number, border = false) => {
      const pos = sqToWorld(sq);
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.sqPlateGeom, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, y, pos.z);
      this.indicatorGroup.add(mesh);

      if (border) {
        const frame = new THREE.LineSegments(this.frameEdgesGeom, this.whiteFrameMat);
        frame.position.set(pos.x, y + 0.015, pos.z);
        this.indicatorGroup.add(frame);
      }
    };

    if (this.lastFromSq) addSqPlate(this.lastFromSq, this.palette.sqLastLight, 0.5, 0.012);
    if (this.lastToSq) addSqPlate(this.lastToSq, this.palette.sqLastDark, 0.62, 0.013);
    if (this.selectedSq) addSqPlate(this.selectedSq, this.palette.sqSelect, 0.82, 0.016, true);
    if (this.checkedSq) addSqPlate(this.checkedSq, this.palette.sqCheck, 0.86, 0.018, true);

    if (this.showPaths) {
      for (const t of this.legalTargets) {
        const pos = sqToWorld(t.sq);
        if (t.isCapture) {
          const mat = new THREE.MeshBasicMaterial({
            color: this.palette.ringColor,
            transparent: true,
            opacity: 0.96,
            depthWrite: false,
          });
          const ring = new THREE.Mesh(this.ringGeom, mat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(pos.x, 0.108, pos.z);
          this.indicatorGroup.add(ring);
        } else {
          const outer = new THREE.Mesh(
            this.dotOuterGeom,
            new THREE.MeshBasicMaterial({
              color: this.palette.inkHex,
              transparent: true,
              opacity: 0.72,
              depthWrite: false,
            }),
          );
          outer.scale.set(1.05, 0.2, 1.05);
          outer.position.set(pos.x, 0.032, pos.z);
          this.indicatorGroup.add(outer);

          const inner = new THREE.Mesh(
            this.dotInnerGeom,
            new THREE.MeshBasicMaterial({
              color: '#ffffff',
              transparent: true,
              opacity: 0.92,
              depthWrite: false,
            }),
          );
          inner.scale.set(1.05, 0.24, 1.05);
          inner.position.set(pos.x, 0.04, pos.z);
          this.indicatorGroup.add(inner);
        }
      }
    }
  }

  private spawnSparks(atSq: Square, count: number) {
    const pos = sqToWorld(atSq);
    const actualCount = this.profile.tier === 'low' ? Math.max(8, Math.round(count * 0.6)) : count;
    for (let i = 0; i < actualCount; i++) {
      const ang = (i / actualCount) * Math.PI * 2 + Math.random() * 0.24;
      const spd = 1.8 + Math.random() * 2.5;
      const mat = new THREE.MeshBasicMaterial({
        color: this.palette.sparkColors[i % 2],
        transparent: true,
        opacity: 1,
      });
      const chip = new THREE.Mesh(this.sparkGeom, mat);
      chip.position.set(pos.x, 0.72, pos.z);
      this.fxGroup.add(chip);
      this.sparks.push({
        mesh: chip,
        vel: new THREE.Vector3(Math.cos(ang) * spd, 3.2 + Math.random() * 2.0, Math.sin(ang) * spd),
        rotVel: new THREE.Vector3(7, 9, 6),
        elapsed: 0,
        life: 0.72,
      });
    }
  }

  private updateCamera() {
    const aspect = this.cachedW / Math.max(1, this.cachedH);
    if (
      Math.abs(this.camFrustum - this.lastProjFrustum) > 0.001 ||
      Math.abs(aspect - this.lastProjAspect) > 0.001
    ) {
      this.camera.left = (-this.camFrustum * aspect) / 2;
      this.camera.right = (this.camFrustum * aspect) / 2;
      this.camera.top = this.camFrustum / 2;
      this.camera.bottom = -this.camFrustum / 2;
      this.camera.updateProjectionMatrix();
      this.lastProjFrustum = this.camFrustum;
      this.lastProjAspect = aspect;
    }

    const shake = this.shakeTimer > 0 ? Math.sin(this.clockTime * 68) * this.shakeTimer * 0.26 : 0;
    const x = CAM_DIST * Math.cos(this.camPitch) * Math.sin(this.camYaw) + shake;
    const y = CAM_DIST * Math.sin(this.camPitch);
    const z = CAM_DIST * Math.cos(this.camPitch) * Math.cos(this.camYaw) - shake * 0.6;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(0, -0.05, 0);

    // Keep studio key & rim lighting locked to a balanced 3/4 camera-relative offset
    // so every piece and slab face stays crisply lit across the full 360° turntable!
    const keyAng = this.camYaw + 0.42;
    const rimAng = this.camYaw - 2.38;
    this.keyLight.position.set(Math.sin(keyAng) * 14.8, 18, Math.cos(keyAng) * 14.8);
    this.rimLight.position.set(Math.sin(rimAng) * 13.5, 8.5, Math.cos(rimAng) * 13.5);
  }

  private loop = (now: number) => {
    if (this.disposed || this.contextLost || document.hidden) return;
    this.rafId = requestAnimationFrame(this.loop);

    // Cap low-end mobile devices cleanly at 30fps to prevent stutter and overheating
    if (this.profile.targetFps < 60 && now - this.lastRenderMs < 1000 / this.profile.targetFps - 2) {
      return;
    }
    this.lastRenderMs = now;

    const dt = Math.min(0.066, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.clockTime += dt;

    // Smoothly interpolate between ISO <-> FRONT presets and 180 deg turn flips
    const lerpSpeed = Math.min(1, dt * 6.5);
    if (this.autoRotate) {
      this.targetYaw += dt * 0.08;
      this.camYaw = this.targetYaw;
      // Slightly higher pitch + gentle orthographic span compensation so the board's
      // apparent size stays crisp and steady across 360° instead of pulsing/squishing!
      this.targetPitch = 0.84;
      const spanFactor = Math.abs(Math.cos(this.camYaw)) + Math.abs(Math.sin(this.camYaw));
      const baseFrustum = this.cameraAngle === 'front' ? FRONT_FRUSTUM : ISO_FRUSTUM;
      this.targetFrustum = (baseFrustum / this.zoomScale) * (0.68 + spanFactor * 0.24);
    } else {
      this.camYaw += (this.targetYaw - this.camYaw) * lerpSpeed;
    }
    this.camPitch += (this.targetPitch - this.camPitch) * lerpSpeed;
    this.camFrustum += (this.targetFrustum - this.camFrustum) * lerpSpeed;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    this.updateCamera();

    // Gentle living flicker on twin side braziers
    for (let i = 0; i < this.brazierFlames.length; i++) {
      const f = this.brazierFlames[i];
      const pulse = 0.92 + Math.sin(this.clockTime * 9 + i * 2.1) * 0.08 + Math.sin(this.clockTime * 15 + i) * 0.04;
      f.scale.set(pulse, 0.9 + pulse * 0.16, pulse);
    }

    // Gentle idle levitation on Rook/Bishop/Queen relic orbs & theme props
    for (const obj of this.bobTargets) {
      const base = (obj.userData.baseY as number) ?? obj.position.y;
      const phase = (obj.userData.phase as number) ?? 0;
      obj.position.y = base + Math.sin(this.clockTime * 2.3 + phase) * 0.045;
      obj.rotation.y += dt * 0.8;
    }
    for (const obj of this.propBobTargets) {
      const base = (obj.userData.baseY as number) ?? obj.position.y;
      const phase = (obj.userData.phase as number) ?? 0;
      const isGhost = Boolean(obj.userData.isGhost);
      obj.position.y = base + Math.sin(this.clockTime * 1.9 + phase) * 0.065;
      if (isGhost) obj.rotation.z = Math.sin(this.clockTime * 1.6 + phase) * 0.07;
      else if (!obj.userData.noSpin) obj.rotation.y += dt * 0.9;
    }
    for (const obj of this.propSpinTargets) {
      obj.rotation.y += dt * 0.65;
    }
    for (let i = 0; i < this.propPulseLights.length; i++) {
      const bulb = this.propPulseLights[i];
      const ph = (bulb.userData.phase as number) ?? i * 0.7;
      const s = 0.84 + Math.sin(this.clockTime * 3.8 + ph) * 0.28;
      bulb.scale.setScalar(s);
    }
    const cotPitch = Math.cos(this.camPitch) / Math.max(0.15, Math.sin(this.camPitch));
    const camCotX = Math.sin(this.camYaw) * cotPitch;
    const camCotZ = Math.cos(this.camYaw) * cotPitch;

    for (const wr of this.windRibbons) {
      wr.mat.uniforms.uCamCotXZ.value.set(camCotX, camCotZ);
      // Fleeting gusts: sweep cleanly across during first 46% of each cycle, rest quietly for the remainder
      const cycle = (this.clockTime * wr.speed * 0.58 + wr.phase) % 1;
      const activeSpan = 0.46;
      if (cycle <= activeSpan) {
        wr.mat.uniforms.uHead.value = -0.1 + (cycle / activeSpan) * (1.2 + wr.length);
      } else {
        wr.mat.uniforms.uHead.value = -1.0;
      }
    }

    this.atmosphere?.update(this.clockTime, dt, camCotX, camCotZ);

    // Smooth piece move hops / quick drag settles
    for (let i = this.activeHops.length - 1; i >= 0; i--) {
      const hop = this.activeHops[i];
      hop.elapsed += dt;
      const t = Math.min(1, hop.elapsed / hop.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      hop.mesh.position.lerpVectors(hop.start, hop.end, ease);
      hop.mesh.position.y =
        THREE.MathUtils.lerp(hop.start.y, hop.end.y, ease) + Math.sin(t * Math.PI) * hop.arcHeight;
      if (t >= 1) {
        hop.mesh.position.copy(hop.end);
        this.activeHops.splice(i, 1);
      }
    }

    // Capture spark bursts
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.elapsed += dt;
      const t = sp.elapsed / sp.life;
      if (t >= 1) {
        this.fxGroup.remove(sp.mesh);
        (sp.mesh.material as THREE.Material).dispose();
        this.sparks.splice(i, 1);
        continue;
      }
      sp.vel.y -= 9.8 * dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      sp.mesh.rotation.x += sp.rotVel.x * dt;
      sp.mesh.rotation.y += sp.rotVel.y * dt;
      (sp.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
    }

    // Toppled checkmate King
    if (this.toppledKing && this.toppleProg < 1) {
      this.toppleProg = Math.min(1, this.toppleProg + dt * 2.5);
      const ease = 1 - Math.pow(1 - this.toppleProg, 2.4);
      this.toppledKing.rotation.z = ease * 1.38;
      this.toppledKing.position.y = ease * 0.16;
    }

    // Update shadows only while pieces move, drag, topple, or camera angle shifts meaningfully
    if (
      this.activeHops.length > 0 ||
      this.dragActive ||
      (this.toppledKing && this.toppleProg < 1) ||
      Math.abs(this.camYaw - this.lastShadowYaw) > 0.04
    ) {
      this.renderer.shadowMap.needsUpdate = true;
      this.lastShadowYaw = this.camYaw;
    }

    this.renderer.render(this.scene, this.camera);
  };

  private getNDC(e: PointerEvent): THREE.Vector2 {
    const rect = this.renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
  }

  private getSquareAt(e: PointerEvent): Square | null {
    // O(1) analytic ground-plane picking (zero laggy triangle raycasts across 32 piece meshes!)
    this.raycaster.setFromCamera(this.getNDC(e), this.camera);
    const pt = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.dragPlane, pt)) return null;
    const f = Math.round(pt.x + 3.5);
    const r = Math.round(3.5 - pt.z);
    if (f < 0 || f > 7 || r < 0 || r > 7) return null;
    return `${FILES[f]}${r + 1}` as Square;
  }

  private onWheel = (e: WheelEvent) => {
    if (!this.allowZoom) {
      // Stop trackpad pinch-zoom (ctrl+wheel) from shrinking the viewport on menu boards
      if (e.ctrlKey || e.metaKey) e.preventDefault();
      return;
    }
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.14 : 0.14;
    this.setZoom(this.zoomScale + delta);
  };

  private onPointerDown = (e: PointerEvent) => {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 2) {
      // Cancel piece drag when starting 2-finger pinch zoom
      if (this.draggingMesh) {
        this.draggingMesh.scale.setScalar(1);
        this.draggingMesh = null;
        this.draggingSq = null;
        this.dragActive = false;
      }
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      this.pointerDown = false;
      return;
    }

    if (e.button !== 0) return;
    const sq = this.getSquareAt(e);
    this.pointerDown = true;
    this.pointerSq = sq;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragActive = false;

    if (sq && this.callbacks.canDragPiece?.(sq)) {
      const mesh = this.pieceMeshes.get(sq) ?? null;
      if (mesh) {
        this.draggingSq = sq;
        this.draggingMesh = mesh;
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (this.lastPinchDist !== null && dist > 10) {
        this.setZoom(this.zoomScale * (dist / this.lastPinchDist));
      }
      this.lastPinchDist = dist;
      return;
    }

    // Active 3D piece drag tracking
    if (this.pointerDown && this.draggingMesh && this.draggingSq) {
      if (!this.dragActive && Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY) > 7) {
        this.dragActive = true;
        this.draggingMesh.scale.setScalar(1.08);
        // Fire click once when drag starts so legal target rings immediately appear!
        if (this.selectedSq !== this.draggingSq) {
          this.callbacks.onSquareClick(this.draggingSq);
        }
      }

      if (this.dragActive) {
        this.raycaster.setFromCamera(this.getNDC(e), this.camera);
        const hitPt = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(this.dragPlane, hitPt)) {
          hitPt.x = THREE.MathUtils.clamp(hitPt.x, -4.1, 4.1);
          hitPt.z = THREE.MathUtils.clamp(hitPt.z, -4.1, 4.1);
          this.draggingMesh.position.set(hitPt.x, 0.62, hitPt.z);
        }

        const underSq = this.getSquareAt(e);
        if (underSq) {
          const pos = sqToWorld(underSq);
          this.hoverMesh.position.set(pos.x, 0.045, pos.z);
          this.hoverMesh.visible = true;
          this.hoverSq = underSq;
        } else {
          this.hoverMesh.visible = false;
        }
        return;
      }
    }

    const sq = this.getSquareAt(e);
    if (sq !== this.hoverSq) {
      this.hoverSq = sq;
      if (sq) {
        const pos = sqToWorld(sq);
        this.hoverMesh.position.set(pos.x, 0.038, pos.z);
        this.hoverMesh.visible = true;
      } else {
        this.hoverMesh.visible = false;
      }
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDist = null;
    }
    if (!this.pointerDown) return;
    this.pointerDown = false;

    if (this.dragActive && this.draggingSq && this.draggingMesh) {
      const fromSq = this.draggingSq;
      const mesh = this.draggingMesh;
      const dropPos = mesh.position.clone();
      mesh.scale.setScalar(1);
      this.draggingMesh = null;
      this.draggingSq = null;
      this.dragActive = false;

      const toSq = this.getSquareAt(e);
      if (toSq && toSq !== fromSq && this.callbacks.onPieceDrop) {
        this.lastDropEnd = { sq: toSq, pos: dropPos };
        const accepted = this.callbacks.onPieceDrop(fromSq, toSq);
        if (accepted) return;
        this.lastDropEnd = null;
      }

      // Snap cleanly back onto origin square if invalid drop
      const origin = sqToWorld(fromSq);
      this.activeHops.push({
        mesh,
        start: dropPos,
        end: origin,
        elapsed: 0,
        duration: 0.14,
        arcHeight: 0.15,
      });
      return;
    }

    this.draggingMesh = null;
    this.draggingSq = null;
    this.dragActive = false;

    if (e.button === 0 && this.pointerSq) {
      this.callbacks.onSquareClick(this.pointerSq);
    }
  };

  private onPointerLeave = () => {
    if (!this.dragActive) {
      this.hoverSq = null;
      this.hoverMesh.visible = false;
    }
  };

  private onVisibilityChange = () => {
    if (this.disposed) return;
    if (document.hidden) {
      cancelAnimationFrame(this.rafId);
    } else if (!this.contextLost) {
      this.lastTime = performance.now();
      this.lastRenderMs = 0;
      this.rafId = requestAnimationFrame(this.loop);
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    cancelAnimationFrame(this.rafId);
  };

  private onContextRestored = () => {
    this.contextLost = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.lastTime = performance.now();
    this.lastRenderMs = 0;
    if (!this.disposed && !document.hidden) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  };

  private onResize = () => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.cachedW = w;
    this.cachedH = h;
    const dpr = Math.min(window.devicePixelRatio || 1, this.profile.maxDpr);
    this.renderer.setPixelRatio(dpr);
    this.atmosphere?.setPixelRatio(dpr);
    this.renderer.setSize(w, h);
    this.updateCamera();
  };

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('webglcontextlost', this.onContextLost, false);
    dom.addEventListener('webglcontextrestored', this.onContextRestored, false);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('pointerleave', this.onPointerLeave);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('pointerleave', this.onPointerLeave);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.resizeObserver?.disconnect();
    for (const t of this.themeTexs) t.dispose();
    if (this.themeProps) {
      this.slabGroup.remove(this.themeProps.group);
      this.themeProps.dispose();
      this.themeProps = null;
    }
    this.shadowTex.dispose();
    if (this.atmosphere) {
      this.scene.remove(this.atmosphere.points);
      this.atmosphere.dispose();
      this.atmosphere = null;
    }
    this.sqPlateGeom.dispose();
    this.frameEdgesGeom.dispose();
    this.ringGeom.dispose();
    this.dotOuterGeom.dispose();
    this.dotInnerGeom.dispose();
    this.sparkGeom.dispose();
    this.whiteFrameMat.dispose();
    this.setMats.dispose();
    this.toonGrad.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
