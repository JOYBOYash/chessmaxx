import type { PieceSymbol, Square } from 'chess.js';

export type BrawlChampion = Exclude<PieceSymbol, 'p'>;
export type BrawlDifficulty = 'normal' | 'chad';

export interface BrawlEnemy {
  id: number;
  type: PieceSymbol;
  square: Square;
  spawnedAtTurn: number;
}

export interface BrawlEvent {
  type: 'move' | 'capture' | 'hit' | 'game-over';
  pointsDelta?: number;
  capturedType?: PieceSymbol;
  atSquare?: Square;
  combo?: number;
}

export interface BrawlState {
  champion: BrawlChampion;
  difficulty: BrawlDifficulty;
  playerSquare: Square;
  enemies: BrawlEnemy[];
  score: number;
  captures: number;
  combo: number;
  turn: number;
  wave: number;
  phase: 'player' | 'enemy' | 'game-over';
  lastEvent: BrawlEvent | null;
  lastEnemyFrom: Square | null;
  lastEnemyTo: Square | null;
  lastPlayerFrom: Square | null;
  nextEnemyId: number;
}

export interface BrawlRecords {
  bestNormal: number;
  bestChad: number;
}

const STORAGE_KEY = 'chess-maxx-brawl-records';
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const CENTER_SQUARES: Square[] = ['e4', 'd4', 'e5', 'd5'];

export const BRAWL_CHAMPIONS: Array<{
  type: BrawlChampion;
  name: string;
  perk: string;
  pointMult: number;
}> = [
  { type: 'q', name: 'Queen', perk: 'All lines', pointMult: 1 },
  { type: 'r', name: 'Rook', perk: 'Ranks & files', pointMult: 1.2 },
  { type: 'b', name: 'Bishop', perk: 'Diagonals', pointMult: 1.4 },
  { type: 'n', name: 'Knight', perk: 'Leaps over foes', pointMult: 1.4 },
  { type: 'k', name: 'King', perk: '2× score bonus', pointMult: 2 },
];

export const PIECE_POINTS: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 10,
};

export function loadBrawlRecords(): BrawlRecords {
  if (typeof window === 'undefined') return { bestNormal: 0, bestChad: 0 };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestNormal: 0, bestChad: 0 };
    const p = JSON.parse(raw) as Partial<BrawlRecords>;
    return {
      bestNormal: typeof p.bestNormal === 'number' ? p.bestNormal : 0,
      bestChad: typeof p.bestChad === 'number' ? p.bestChad : 0,
    };
  } catch {
    return { bestNormal: 0, bestChad: 0 };
  }
}

export function saveBrawlRecord(difficulty: BrawlDifficulty, score: number): BrawlRecords {
  const prev = loadBrawlRecords();
  const next: BrawlRecords = {
    bestNormal: difficulty === 'normal' ? Math.max(prev.bestNormal, score) : prev.bestNormal,
    bestChad: difficulty === 'chad' ? Math.max(prev.bestChad, score) : prev.bestChad,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

function sqToRC(sq: Square): { r: number; c: number } {
  return { c: sq.charCodeAt(0) - 97, r: Number(sq[1]) - 1 };
}

function rcToSq(r: number, c: number): Square | null {
  if (r < 0 || r > 7 || c < 0 || c > 7) return null;
  return `${FILES[c]}${r + 1}` as Square;
}

/**
 * Computes pseudo-legal destination squares for any chess piece on the Brawl board.
 * Enemy pawns attack diagonally downward (toward rank 1) or advance 1 square down.
 */
export function getBrawlMoves(
  from: Square,
  type: PieceSymbol,
  isEnemy: boolean,
  occupiedSet: Set<Square>,
  targetSquares?: Set<Square>,
): Square[] {
  const { r, c } = sqToRC(from);
  const out: Square[] = [];

  const slide = (dirs: Array<[number, number]>) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr <= 7 && nc >= 0 && nc <= 7) {
        const sq = rcToSq(nr, nc)!;
        if (occupiedSet.has(sq)) {
          if (targetSquares?.has(sq)) out.push(sq);
          break;
        }
        out.push(sq);
        nr += dr;
        nc += dc;
      }
    }
  };

  if (type === 'r') {
    slide([[1, 0], [-1, 0], [0, 1], [0, -1]]);
  } else if (type === 'b') {
    slide([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
  } else if (type === 'q') {
    slide([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
  } else if (type === 'n') {
    const jumps: Array<[number, number]> = [
      [2, 1], [2, -1], [-2, 1], [-2, -1],
      [1, 2], [1, -2], [-1, 2], [-1, -2],
    ];
    for (const [dr, dc] of jumps) {
      const sq = rcToSq(r + dr, c + dc);
      if (!sq) continue;
      if (!occupiedSet.has(sq) || targetSquares?.has(sq)) out.push(sq);
    }
  } else if (type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const sq = rcToSq(r + dr, c + dc);
        if (!sq) continue;
        if (!occupiedSet.has(sq) || targetSquares?.has(sq)) out.push(sq);
      }
    }
  } else if (type === 'p' && isEnemy) {
    // Enemy pawns march from high ranks toward rank 1
    const fwd = rcToSq(r - 1, c);
    if (fwd && !occupiedSet.has(fwd)) out.push(fwd);
    for (const dc of [-1, 1]) {
      const diag = rcToSq(r - 1, c + dc);
      if (diag && targetSquares?.has(diag)) out.push(diag);
    }
  }

  return out;
}

function getEnemyAttackSet(enemies: BrawlEnemy[], playerSquare: Square): Set<Square> {
  const occupied = new Set<Square>(enemies.map((e) => e.square));
  occupied.add(playerSquare);
  const playerSet = new Set<Square>([playerSquare]);
  const attacked = new Set<Square>();

  for (const e of enemies) {
    if (e.type === 'p') {
      const { r, c } = sqToRC(e.square);
      for (const dc of [-1, 1]) {
        const diag = rcToSq(r - 1, c + dc);
        if (diag) attacked.add(diag);
      }
      continue;
    }
    const moves = getBrawlMoves(e.square, e.type, true, occupied, playerSet);
    moves.forEach((m) => attacked.add(m));
  }
  return attacked;
}

function pickEnemyType(wave: number): PieceSymbol {
  const roll = Math.random();
  if (wave <= 1) {
    if (roll < 0.52) return 'p';
    if (roll < 0.78) return 'n';
    if (roll < 0.96) return 'b';
    return 'r';
  }
  if (wave <= 3) {
    if (roll < 0.34) return 'p';
    if (roll < 0.58) return 'n';
    if (roll < 0.8) return 'b';
    if (roll < 0.94) return 'r';
    return 'q';
  }
  if (roll < 0.24) return 'p';
  if (roll < 0.44) return 'n';
  if (roll < 0.64) return 'b';
  if (roll < 0.86) return 'r';
  return 'q';
}

function pickSpawnSquare(
  playerSquare: Square,
  existing: BrawlEnemy[],
  requireSafeFromPlayer: boolean,
): Square | null {
  const occupied = new Set<Square>(existing.map((e) => e.square));
  occupied.add(playerSquare);
  const prc = sqToRC(playerSquare);

  const candidates: Square[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = rcToSq(r, c)!;
      if (occupied.has(sq)) continue;
      const dist = Math.max(Math.abs(r - prc.r), Math.abs(c - prc.c));
      if (dist < 2) continue;
      if (requireSafeFromPlayer) {
        const testEnemy: BrawlEnemy = { id: -1, type: 'r', square: sq, spawnedAtTurn: 0 };
        const attacks = getEnemyAttackSet([testEnemy], playerSquare);
        if (attacks.has(playerSquare)) continue;
      }
      candidates.push(sq);
    }
  }

  if (candidates.length === 0) {
    // Relax safety filter if board is very full
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = rcToSq(r, c)!;
        if (!occupied.has(sq)) candidates.push(sq);
      }
    }
  }
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function spawnEnemies(
  state: BrawlState,
  count: number,
  avoidImmediateCheck: boolean,
): BrawlState {
  const enemies = [...state.enemies];
  let nextId = state.nextEnemyId;

  for (let i = 0; i < count; i++) {
    if (enemies.length >= 12) break;
    const type = pickEnemyType(state.wave);
    let sq: Square | null = null;

    for (let tries = 0; tries < 10; tries++) {
      const cand = pickSpawnSquare(state.playerSquare, enemies, avoidImmediateCheck);
      if (!cand) break;
      if (type === 'p' && sqToRC(cand).r <= 1) continue; // Keep pawns off back rank
      if (avoidImmediateCheck) {
        const attacks = getEnemyAttackSet(
          [{ id: nextId, type, square: cand, spawnedAtTurn: state.turn }],
          state.playerSquare,
        );
        if (attacks.has(state.playerSquare)) continue;
      }
      sq = cand;
      break;
    }

    if (!sq) continue;
    enemies.push({
      id: nextId++,
      type,
      square: sq,
      spawnedAtTurn: state.turn,
    });
  }

  return {
    ...state,
    enemies,
    nextEnemyId: nextId,
  };
}

export function createBrawlState(
  champion: BrawlChampion,
  difficulty: BrawlDifficulty,
): BrawlState {
  const initial: BrawlState = {
    champion,
    difficulty,
    playerSquare: 'e4',
    enemies: [],
    score: 0,
    captures: 0,
    combo: 0,
    turn: 0,
    wave: 1,
    phase: 'player',
    lastEvent: null,
    lastEnemyFrom: null,
    lastEnemyTo: null,
    lastPlayerFrom: null,
    nextEnemyId: 1,
  };
  const startCount = Math.random() < 0.5 ? 1 : 2;
  return spawnEnemies(initial, startCount, true);
}

export function getPlayerLegalMoves(state: BrawlState): Square[] {
  if (state.phase !== 'player') return [];
  const enemySquares = new Set<Square>(state.enemies.map((e) => e.square));
  const occupied = new Set<Square>(enemySquares);
  occupied.add(state.playerSquare);
  return getBrawlMoves(state.playerSquare, state.champion, false, occupied, enemySquares);
}

export function applyPlayerBrawlMove(state: BrawlState, to: Square): BrawlState {
  if (state.phase !== 'player') return state;
  const legal = getPlayerLegalMoves(state);
  if (!legal.includes(to)) return state;

  const champMeta = BRAWL_CHAMPIONS.find((c) => c.type === state.champion)!;
  const hitIdx = state.enemies.findIndex((e) => e.square === to);
  let enemies = [...state.enemies];
  let score = state.score;
  let captures = state.captures;
  let combo = state.combo;
  let lastEvent: BrawlEvent;

  if (hitIdx >= 0) {
    const victim = enemies[hitIdx];
    enemies.splice(hitIdx, 1);
    captures += 1;
    combo += 1;
    const basePts = PIECE_POINTS[victim.type];
    const diffMult = state.difficulty === 'chad' ? 1.5 : 1;
    const comboBonus = Math.min(2, 1 + (combo - 1) * 0.2);
    const gained = Math.max(1, Math.round(basePts * champMeta.pointMult * diffMult * comboBonus));
    score += gained;
    lastEvent = {
      type: 'capture',
      pointsDelta: gained,
      capturedType: victim.type,
      atSquare: to,
      combo,
    };
  } else {
    combo = 0;
    lastEvent = { type: 'move', atSquare: to };
  }

  const turn = state.turn + 1;
  const wave = 1 + Math.floor(captures / 4);

  return {
    ...state,
    playerSquare: to,
    lastPlayerFrom: state.playerSquare,
    enemies,
    score,
    captures,
    combo,
    turn,
    wave,
    phase: 'enemy',
    lastEvent,
  };
}

function findSafeCenterRespawn(enemies: BrawlEnemy[]): Square {
  const occupied = new Set<Square>(enemies.map((e) => e.square));
  for (const sq of CENTER_SQUARES) {
    if (!occupied.has(sq)) return sq;
  }
  for (let r = 2; r <= 5; r++) {
    for (let c = 2; c <= 5; c++) {
      const sq = rcToSq(r, c)!;
      if (!occupied.has(sq)) return sq;
    }
  }
  return 'e4';
}

export function applyEnemyBrawlTurn(state: BrawlState): BrawlState {
  if (state.phase !== 'enemy') return state;

  const occupied = new Set<Square>(state.enemies.map((e) => e.square));
  occupied.add(state.playerSquare);
  const playerSet = new Set<Square>([state.playerSquare]);

  // 1. Check if ANY enemy can capture the player champion right now
  const attackers = state.enemies.filter((e) => {
    if (e.type === 'p') {
      const { r, c } = sqToRC(e.square);
      const prc = sqToRC(state.playerSquare);
      return r - 1 === prc.r && Math.abs(c - prc.c) === 1;
    }
    return getBrawlMoves(e.square, e.type, true, occupied, playerSet).includes(state.playerSquare);
  });

  if (attackers.length > 0) {
    const striker = attackers[Math.floor(Math.random() * attackers.length)];
    if (state.difficulty === 'chad') {
      return {
        ...state,
        lastEnemyFrom: striker.square,
        lastEnemyTo: state.playerSquare,
        phase: 'game-over',
        lastEvent: {
          type: 'game-over',
          atSquare: state.playerSquare,
        },
      };
    }

    // Normal mode: lose the exact chess value of your champion (e.g. Queen = 9), reset combo, respawn near center
    const penalty = Math.min(state.score, PIECE_POINTS[state.champion]);
    const nextEnemies = state.enemies.map((e) =>
      e.id === striker.id ? { ...e, square: state.playerSquare } : e,
    );
    const respawnSq = findSafeCenterRespawn(nextEnemies);

    return {
      ...state,
      enemies: nextEnemies,
      playerSquare: respawnSq,
      score: Math.max(0, state.score - penalty),
      combo: 0,
      phase: 'player',
      lastEnemyFrom: striker.square,
      lastEnemyTo: state.playerSquare,
      lastEvent: {
        type: 'hit',
        pointsDelta: -penalty,
        atSquare: state.playerSquare,
      },
    };
  }

  // 2. Otherwise move 1 enemy closer to the player (or advance a pawn)
  const prc = sqToRC(state.playerSquare);
  const movable: Array<{ enemy: BrawlEnemy; to: Square; dist: number }> = [];
  for (const e of state.enemies) {
    const moves = getBrawlMoves(e.square, e.type, true, occupied);
    for (const to of moves) {
      const trc = sqToRC(to);
      const dist = Math.hypot(trc.r - prc.r, trc.c - prc.c);
      movable.push({ enemy: e, to, dist });
    }
  }

  let nextEnemies = state.enemies;
  let lastEnemyFrom: Square | null = null;
  let lastEnemyTo: Square | null = null;

  if (movable.length > 0) {
    // Pick among the closest advancing moves with a touch of randomness so it feels organic
    movable.sort((a, b) => a.dist - b.dist);
    const topSlice = movable.slice(0, Math.min(4, movable.length));
    const choice = topSlice[Math.floor(Math.random() * topSlice.length)];
    lastEnemyFrom = choice.enemy.square;
    lastEnemyTo = choice.to;
    nextEnemies = state.enemies.map((e) =>
      e.id === choice.enemy.id ? { ...e, square: choice.to } : e,
    );
  }

  let nextState: BrawlState = {
    ...state,
    enemies: nextEnemies,
    lastEnemyFrom,
    lastEnemyTo,
    phase: 'player',
  };

  // Keep fresh enemies spawning cleanly onto the board
  if (nextState.enemies.length < 4 || nextState.turn % 3 === 0) {
    const spawnCount = nextState.enemies.length < 3 ? 2 : 1;
    nextState = spawnEnemies(nextState, spawnCount, true);
  }

  return nextState;
}
