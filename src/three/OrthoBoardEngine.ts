import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Color, PieceSymbol, Square } from 'chess.js';
import type { PieceSetId, ThemeId } from '../config/skins';
import type { HintMoveOption } from '../utils/moveEvaluator';
import { createUniversalSetMaterials, buildOrthoPiece3D, type SetMaterials } from './orthoPieces';
import { ORTHO_THEME_PALETTES, type OrthoThemeColors } from './orthoThemes';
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

// Exact fixed isometric tactics camera angle (non-rotatable except 180 deg turn flip!)
const BASE_YAW = 0.64; // ~36.7 deg dynamic diamond isometric
const BASE_PITCH = 0.64; // ~36.7 deg elevation (matches Battle 2: The Icelands)
const CAM_DIST = 26;
const FRUSTUM_SIZE = 16.6;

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
}

export interface OrthoBoardCallbacks {
  onSquareClick: (sq: Square) => void;
}

interface ActiveHop {
  mesh: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  elapsed: number;
  duration: number;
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
 * Fixed Isometric Orthographic 3D Diorama Board Engine.
 * Mirrors the hand-illustrated fractured floating island aesthetic:
 * - Parallel orthographic projection (zero manual drag-orbit; smooth 180 deg turn flip!)
 * - Hand-painted beveled stone tiles + glowing perimeter tactical border
 * - Fractured multi-tier outer island cliffs, recessed ice/water channels, obsidian boulders
 * - Crisp inked EdgesGeometry contours + drifting atmospheric motes + levitating relic crystals
 */
export class OrthoBoardEngine {
  private container: HTMLElement;
  private callbacks: OrthoBoardCallbacks;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private renderer: THREE.WebGLRenderer;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private rafId = 0;
  private lastTime = 0;
  private clockTime = 0;
  private disposed = false;

  private pieceSetId: PieceSetId;
  private palette: OrthoThemeColors;
  private toonGrad: THREE.DataTexture;
  private setMats: SetMaterials;

  private hemi!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;

  private slabGroup = new THREE.Group();
  private indicatorGroup = new THREE.Group();
  private arrowGroup = new THREE.Group();
  private pieceGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private motes!: THREE.Points;
  private moteMat!: THREE.PointsMaterial;
  private moteSeeds: Float32Array = new Float32Array(0);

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
  private camYaw = BASE_YAW;
  private targetYaw = BASE_YAW;
  private hoverSq: Square | null = null;
  private hoverMesh!: THREE.LineSegments;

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
    this.scene.fog = new THREE.FogExp2(this.palette.fog, 0.015);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const aspect = w / h;
    this.camera = new THREE.OrthographicCamera(
      (-FRUSTUM_SIZE * aspect) / 2,
      (FRUSTUM_SIZE * aspect) / 2,
      FRUSTUM_SIZE / 2,
      -FRUSTUM_SIZE / 2,
      0.1,
      90,
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    container.appendChild(this.renderer.domElement);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;

    this.toonGrad = createToonGradientMap();
    this.setMats = createUniversalSetMaterials(pieceSetId, this.toonGrad);

    this.setupLights();
    this.buildSlab();
    this.buildHoverFrame();
    this.buildMotes();
    this.applyTheme(themeId);

    this.scene.add(this.slabGroup);
    this.scene.add(this.indicatorGroup);
    this.scene.add(this.hoverMesh);
    this.scene.add(this.arrowGroup);
    this.scene.add(this.pieceGroup);
    this.scene.add(this.fxGroup);
    this.scene.add(this.motes);

    this.updateCamera();
    this.bindEvents();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private setupLights() {
    this.hemi = new THREE.HemisphereLight(this.palette.hemiSky, this.palette.hemiGround, 0.96);
    this.scene.add(this.hemi);

    this.keyLight = new THREE.DirectionalLight(this.palette.keyColor, 1.62);
    this.keyLight.position.set(10, 17, 11);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 48;
    const d = 9.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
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
    this.inkLineMat = new THREE.LineBasicMaterial({ color: this.palette.inkHex, transparent: true, opacity: 0.52 });

    // Soft radial contact shadow beneath the floating island slab (zero square edge seam!)
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(128, 128, 28, 128, 128, 124);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
      grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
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

    // Main carved stone/ice tabletop deck with inked edges
    this.addInkedBlock(
      11.1,
      0.52,
      11.1,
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
    this.addInkedBlock(10.5, 0.58, 10.5, this.slabDeepMat, 0, -0.82, 0, 0, false);

    // Fused fractured cliff ledges & terraced stone overhangs (tightly joined to the deck like Battle 2!)
    const ledges: Array<[number, number, number, number, number, number]> = [
      // Back (-z)
      [-3.8, -0.44, -5.28, 3.2, 0.72, 1.05],
      [-0.8, -0.52, -5.36, 3.4, 0.84, 0.96],
      [2.6, -0.42, -5.26, 3.6, 0.68, 1.08],
      // Front (+z)
      [-3.8, -0.48, 5.28, 3.3, 0.76, 1.02],
      [-0.6, -0.4, 5.36, 3.2, 0.68, 1.1],
      [2.8, -0.52, 5.3, 3.5, 0.82, 1.0],
      // Left (-x)
      [-5.28, -0.46, -3.2, 1.04, 0.74, 3.5],
      [-5.36, -0.38, 0.1, 0.96, 0.64, 3.4],
      [-5.26, -0.52, 3.3, 1.06, 0.84, 3.2],
      // Right (+x)
      [5.28, -0.44, -3.2, 1.04, 0.72, 3.4],
      [5.36, -0.52, 0.2, 0.98, 0.82, 3.2],
      [5.26, -0.4, 3.4, 1.04, 0.66, 3.3],
      // Thick notched stepped corner bastions (fused cleanly into outer slab!)
      [-5.12, -0.25, -5.12, 1.65, 0.62, 1.65],
      [5.12, -0.29, -5.12, 1.62, 0.68, 1.62],
      [-5.12, -0.27, 5.12, 1.6, 0.66, 1.6],
      [5.12, -0.23, 5.12, 1.66, 0.6, 1.66],
    ];
    for (const [x, y, z, w, h, d] of ledges) {
      this.addInkedBlock(w, h, d, [this.slabSideMat, this.slabSideMat, this.slabTopMat, this.slabDeepMat, this.slabSideMat, this.slabSideMat], x, y, z);
    }

    // Recessed glossy glacial water/ice channels hugging the outer rim (like Battle 2!)
    const pools: Array<[number, number, number, number]> = [
      [-1.0, -4.84, 5.6, 0.78],
      [-4.86, -1.3, 0.78, 4.9],
      [4.86, 1.5, 0.76, 4.5],
      [2.2, 4.86, 3.3, 0.72],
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

    // Sculpted faceted rock shards & low stepped slate outcrops on dry outer corners (never over water!)
    const rocks: Array<[number, number, number, number, number]> = [
      [-5.18, 0.14, -5.08, 0.42, 0.75],
      [5.12, 0.16, -5.12, 0.46, 0.9],
      [-5.1, 0.1, 5.1, 0.36, 0.65],
      [5.14, 0.12, 5.12, 0.4, 0.7],
      [-5.16, 0.08, 2.3, 0.3, 0.58],
      [5.16, 0.09, -2.0, 0.32, 0.62],
    ];
    for (let i = 0; i < rocks.length; i++) {
      const [x, y, z, rad, sy] = rocks[i];
      const rGeom = new THREE.DodecahedronGeometry(rad, 0);
      const rMesh = new THREE.Mesh(rGeom, this.rockMat);
      rMesh.scale.set(1.25, sy, 1.05);
      rMesh.position.set(x, y, z);
      rMesh.rotation.set(0.2 * i, i * 1.1, 0.15);
      rMesh.castShadow = true;
      rMesh.receiveShadow = true;
      this.slabGroup.add(rMesh);

      const rEdge = new THREE.LineSegments(new THREE.EdgesGeometry(rGeom, 16), this.inkLineMat);
      rEdge.scale.copy(rMesh.scale);
      rEdge.position.copy(rMesh.position);
      rEdge.rotation.copy(rMesh.rotation);
      this.slabGroup.add(rEdge);
    }

    // Crisp continuous tactical perimeter rim line hugging the 8x8 arena (signature crimson line!)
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

    // Subtle stepped corner brackets on the perimeter rim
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

    // 64 sculpted hand-painted bevel tiles with crisp recessed grout seams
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

    // Rim coordinates (a-h & 1-8) printed cleanly on the outer stone shelf
    const coordGeom = new THREE.PlaneGeometry(0.42, 0.42);
    for (let f = 0; f < 8; f++) {
      const tex = createGoldLabelTexture(FILES[f], { color: '#ffffff' });
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
      const mesh = new THREE.Mesh(coordGeom, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(f - 3.5, -0.015, 4.38);
      this.slabGroup.add(mesh);
      this.labelMats.push({ mat, isLightSide: f % 2 === 0 });
    }
    for (let r = 0; r < 8; r++) {
      const tex = createGoldLabelTexture(String(8 - r), { color: '#ffffff' });
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
      const mesh = new THREE.Mesh(coordGeom, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(-4.38, -0.015, r - 3.5);
      this.slabGroup.add(mesh);
      this.labelMats.push({ mat, isLightSide: r % 2 === 0 });
    }
  }

  private buildHoverFrame() {
    const geom = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.95, 0.04, 0.95));
    const mat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.72 });
    this.hoverMesh = new THREE.LineSegments(geom, mat);
    this.hoverMesh.visible = false;
  }

  private buildMotes() {
    const count = 54;
    const pos = new Float32Array(count * 3);
    this.moteSeeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 14.5;
      const y = Math.random() * 4.5 - 0.8;
      const z = (Math.random() - 0.5) * 14.5;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      this.moteSeeds[i * 3] = 0.25 + Math.random() * 0.45;
      this.moteSeeds[i * 3 + 1] = Math.random() * Math.PI * 2;
      this.moteSeeds[i * 3 + 2] = x;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.moteMat = new THREE.PointsMaterial({
      color: this.palette.moteColor,
      size: 0.14,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    });
    this.motes = new THREE.Points(geom, this.moteMat);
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

    // Dispose previous procedural theme textures before rebuilding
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
    this.moteMat.color.set(p.moteColor);

    for (const item of this.labelMats) {
      item.mat.color.set(item.isLightSide ? p.coordLight : p.coordDark);
    }

    this.refreshIndicators();
  }

  public setPieceSet(setId: PieceSetId) {
    if (this.pieceSetId === setId) return;
    this.pieceSetId = setId;
    this.setMats.dispose();
    this.setMats = createUniversalSetMaterials(setId, this.toonGrad);
    this.rebuildPieces(this.currentPieces);
  }

  public setFlipped(flipped: boolean) {
    if (this.flipped === flipped) return;
    this.flipped = flipped;
    this.targetYaw = BASE_YAW + (flipped ? Math.PI : 0);
  }

  public setViewMode(_iso: boolean) {
    // Fixed isometric perspective only (non-rotatable, flips 180 deg per player turn!)
  }

  public syncBoard(pieces: OrthoBoardPiece[], anim?: OrthoMoveAnim) {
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
      this.shakeTimer = 0.22;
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
      this.activeHops.push({
        mesh: mover,
        start: mover.position.clone(),
        end: endPos,
        elapsed: 0,
        duration: 0.3,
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

      // Glowing filled diamond arrowhead on destination square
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
  }

  private refreshIndicators() {
    while (this.indicatorGroup.children.length > 0) {
      const obj = this.indicatorGroup.children[0] as THREE.Mesh;
      this.indicatorGroup.remove(obj);
      obj.geometry?.dispose();
      (obj.material as THREE.Material)?.dispose();
    }

    const addSqPlate = (sq: Square, color: string, opacity: number, y: number, border = false) => {
      const pos = sqToWorld(sq);
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.93, 0.93), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, y, pos.z);
      this.indicatorGroup.add(mesh);

      if (border) {
        const frame = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(0.95, 0.03, 0.95)),
          new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }),
        );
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
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.495, 32), mat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(pos.x, 0.108, pos.z);
          this.indicatorGroup.add(ring);
        } else {
          // Crisp high-contrast dual-layer diamond move pip (readable on every square!)
          const outer = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.165, 0),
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
            new THREE.OctahedronGeometry(0.11, 0),
            new THREE.MeshBasicMaterial({
              color: '#ffffff',
              transparent: true,
              opacity: 0.9,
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
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.24;
      const spd = 1.8 + Math.random() * 2.5;
      const mat = new THREE.MeshBasicMaterial({
        color: this.palette.sparkColors[i % 2],
        transparent: true,
        opacity: 1,
      });
      const chip = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), mat);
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
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    this.camera.left = (-FRUSTUM_SIZE * aspect) / 2;
    this.camera.right = (FRUSTUM_SIZE * aspect) / 2;
    this.camera.top = FRUSTUM_SIZE / 2;
    this.camera.bottom = -FRUSTUM_SIZE / 2;
    this.camera.updateProjectionMatrix();

    const shake = this.shakeTimer > 0 ? Math.sin(this.clockTime * 68) * this.shakeTimer * 0.28 : 0;
    const x = CAM_DIST * Math.cos(BASE_PITCH) * Math.sin(this.camYaw) + shake;
    const y = CAM_DIST * Math.sin(BASE_PITCH);
    const z = CAM_DIST * Math.cos(BASE_PITCH) * Math.cos(this.camYaw) - shake * 0.6;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(0, -0.05, 0);
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.clockTime += dt;

    // Smooth perspective flip between White and Black turns (fixed angle otherwise!)
    this.camYaw += (this.targetYaw - this.camYaw) * Math.min(1, dt * 6.2);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    this.updateCamera();

    // Gentle idle levitation on arcane Rook/Bishop/Queen relic crystals
    for (const obj of this.bobTargets) {
      const base = (obj.userData.baseY as number) ?? obj.position.y;
      const phase = (obj.userData.phase as number) ?? 0;
      obj.position.y = base + Math.sin(this.clockTime * 2.4 + phase) * 0.048;
      obj.rotation.y += dt * 0.9;
    }

    // Drifting ambient dust/snow/spark motes around the floating island
    const posAttr = this.motes.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < posAttr.count; i++) {
      const spd = this.moteSeeds[i * 3];
      const ph = this.moteSeeds[i * 3 + 1];
      const baseX = this.moteSeeds[i * 3 + 2];
      arr[i * 3 + 1] += spd * dt;
      arr[i * 3] = baseX + Math.sin(this.clockTime * 0.7 + ph) * 0.35;
      if (arr[i * 3 + 1] > 4.2) arr[i * 3 + 1] = -0.8;
    }
    posAttr.needsUpdate = true;

    // Parabolic piece move hops
    for (let i = this.activeHops.length - 1; i >= 0; i--) {
      const hop = this.activeHops[i];
      hop.elapsed += dt;
      const t = Math.min(1, hop.elapsed / hop.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      hop.mesh.position.lerpVectors(hop.start, hop.end, ease);
      hop.mesh.position.y = Math.sin(t * Math.PI) * 1.15;
      if (t >= 1) {
        hop.mesh.position.copy(hop.end);
        this.activeHops.splice(i, 1);
      }
    }

    // Capture sparks burst
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.elapsed += dt;
      const t = sp.elapsed / sp.life;
      if (t >= 1) {
        this.fxGroup.remove(sp.mesh);
        sp.mesh.geometry.dispose();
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

    // Dramatic toppled checkmate King
    if (this.toppledKing && this.toppleProg < 1) {
      this.toppleProg = Math.min(1, this.toppleProg + dt * 2.5);
      const ease = 1 - Math.pow(1 - this.toppleProg, 2.4);
      this.toppledKing.rotation.z = ease * 1.38;
      this.toppledKing.position.y = ease * 0.16;
    }

    this.renderer.render(this.scene, this.camera);
  };

  private getSquareAt(e: PointerEvent): Square | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);

    const pHits = this.raycaster.intersectObjects(this.pieceGroup.children, true);
    if (pHits.length > 0) {
      let cur: THREE.Object3D | null = pHits[0].object;
      while (cur && cur.parent !== this.pieceGroup) cur = cur.parent;
      if (cur) {
        for (const [sq, mesh] of this.pieceMeshes.entries()) {
          if (mesh === cur) return sq;
        }
      }
    }

    const tHits = this.raycaster.intersectObjects(Array.from(this.squareMeshes.values()), false);
    if (tHits.length > 0) {
      return (tHits[0].object.userData.square as Square) ?? null;
    }
    return null;
  }

  private onPointerMove = (e: PointerEvent) => {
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

  private onPointerLeave = () => {
    this.hoverSq = null;
    this.hoverMesh.visible = false;
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const sq = this.getSquareAt(e);
    if (sq) this.callbacks.onSquareClick(sq);
  };

  private onResize = () => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.updateCamera();
  };

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerleave', this.onPointerLeave);
    dom.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('resize', this.onResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerleave', this.onPointerLeave);
    dom.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('resize', this.onResize);
    this.resizeObserver?.disconnect();
    for (const t of this.themeTexs) t.dispose();
    this.shadowTex.dispose();
    this.setMats.dispose();
    this.toonGrad.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
