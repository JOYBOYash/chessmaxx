import type { PieceSymbol, Square } from 'chess.js';

export type BrawlChampion = Exclude<PieceSymbol, 'p'>;
export type BrawlDifficulty = 'normal' | 'chad';
export type BrawlFormat = '1m' | '3m' | '5m' | 'survival';
export type BrawlBotLevel = 'easy' | 'medium' | 'hard' | 'boss';

export interface BrawlEnemy {
  id: number;
  type: PieceSymbol;
  square: Square;
  spawnedAtTurn: number;
}

export interface BrawlEvent {
  type: 'move' | 'capture' | 'hit' | 'wave-clear' | 'time-up' | 'game-over';
  pointsDelta?: number;
  capturedType?: PieceSymbol;
  atSquare?: Square;
  combo?: number;
  wave?: number;
  healed?: boolean;
}

export interface BrawlState {
  champion: BrawlChampion;
  difficulty: BrawlDifficulty;
  format: BrawlFormat;
  botLevel: BrawlBotLevel;
  playerSquare: Square;
  enemies: BrawlEnemy[];
  score: number;
  captures: number;
  combo: number;
  turn: number;
  wave: number;
  hearts: number;
  maxHearts: number;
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
  byKey?: Record<string, number>;
}

const STORAGE_KEY = 'chess-maxx-brawl-records';
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const CENTER_SQUARES: Square[] = ['e4', 'd4', 'e5', 'd5'];

export const BRAWL_FORMATS: Array<{
  id: BrawlFormat;
  label: string;
  sub: string;
  durationSec: number | null;
}> = [
  { id: '1m', label: '1 min', sub: 'Blitz', durationSec: 60 },
  { id: '3m', label: '3 min', sub: 'Fast', durationSec: 180 },
  { id: '5m', label: '5 min', sub: 'Long', durationSec: 300 },
  { id: 'survival', label: 'Survival', sub: '3 hearts', durationSec: null },
];

export const BRAWL_BOT_LEVELS: Array<{
  id: BrawlBotLevel;
  label: string;
  scoreMult: number;
}> = [
  { id: 'easy', label: 'Easy', scoreMult: 1 },
  { id: 'medium', label: 'Med', scoreMult: 1.2 },
  { id: 'hard', label: 'Hard', scoreMult: 1.45 },
  { id: 'boss', label: 'Boss', scoreMult: 1.8 },
];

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
  { type: 'k', name: 'King', perk: '2x score', pointMult: 2 },
];

export const PIECE_POINTS: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 10,
};

export function recordKey(format: BrawlFormat, difficulty: BrawlDifficulty, botLevel: BrawlBotLevel): string {
  return `${format}:${difficulty}:${botLevel}`;
}

export function loadBrawlRecords(): BrawlRecords {
  if (typeof window === 'undefined') return { bestNormal: 0, bestChad: 0, byKey: {} };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestNormal: 0, bestChad: 0, byKey: {} };
    const p = JSON.parse(raw) as Partial<BrawlRecords>;
    return {
      bestNormal: typeof p.bestNormal === 'number' ? p.bestNormal : 0,
      bestChad: typeof p.bestChad === 'number' ? p.bestChad : 0,
      byKey: p.byKey && typeof p.byKey === 'object' ? p.byKey : {},
    };
  } catch {
    return { bestNormal: 0, bestChad: 0, byKey: {} };
  }
}

export function getBestScoreFor(
  records: BrawlRecords,
  format: BrawlFormat,
  difficulty: BrawlDifficulty,
  botLevel: BrawlBotLevel,
): number {
  const key = recordKey(format, difficulty, botLevel);
  const specific = records.byKey?.[key];
  if (typeof specific === 'number') return specific;
  return difficulty === 'normal' ? records.bestNormal : records.bestChad;
}

export function saveBrawlRecord(
  difficulty: BrawlDifficulty,
  score: number,
  format: BrawlFormat = 'survival',
  botLevel: BrawlBotLevel = 'medium',
): BrawlRecords {
  const prev = loadBrawlRecords();
  const key = recordKey(format, difficulty, botLevel);
  const byKey = { ...(prev.byKey ?? {}) };
  byKey[key] = Math.max(byKey[key] ?? 0, score);

  const next: BrawlRecords = {
    bestNormal: difficulty === 'normal' ? Math.max(prev.bestNormal, score) : prev.bestNormal,
    bestChad: difficulty === 'chad' ? Math.max(prev.bestChad, score) : prev.bestChad,
    byKey,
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
    const fwd = rcToSq(r - 1, c);
    if (fwd && !occupiedSet.has(fwd)) out.push(fwd);
    for (const dc of [-1, 1]) {
      const diag = rcToSq(r - 1, c + dc);
      if (diag && targetSquares?.has(diag)) out.push(diag);
    }
  }

  return out;
}

/**
 * Returns every square currently controlled/attacked by the given enemy squad.
 */
function getEnemyControlSet(
  enemies: BrawlEnemy[],
  playerSquare: Square,
  excludeId?: number,
): Set<Square> {
  const occupied = new Set<Square>();
  for (const e of enemies) {
    if (e.id === excludeId) continue;
    occupied.add(e.square);
  }
  occupied.add(playerSquare);
  const attacked = new Set<Square>();

  for (const e of enemies) {
    if (e.id === excludeId) continue;
    if (e.type === 'p') {
      const { r, c } = sqToRC(e.square);
      for (const dc of [-1, 1]) {
        const diag = rcToSq(r - 1, c + dc);
        if (diag) attacked.add(diag);
      }
      continue;
    }
    const moves = getBrawlMoves(e.square, e.type, true, occupied, occupied);
    moves.forEach((m) => attacked.add(m));
  }
  return attacked;
}

function getEnemyThreatSquares(enemy: BrawlEnemy, occupied: Set<Square>): Set<Square> {
  const out = new Set<Square>();
  if (enemy.type === 'p') {
    const { r, c } = sqToRC(enemy.square);
    for (const dc of [-1, 1]) {
      const diag = rcToSq(r - 1, c + dc);
      if (diag) out.add(diag);
    }
    return out;
  }
  getBrawlMoves(enemy.square, enemy.type, true, occupied, occupied).forEach((m) => out.add(m));
  return out;
}

/**
 * Builds progressively harder enemy wave squads based on wave number & bot difficulty.
 */
function buildWaveRoster(wave: number, botLevel: BrawlBotLevel): PieceSymbol[] {
  const bonus = botLevel === 'boss' ? 2 : botLevel === 'hard' ? 1 : 0;
  const eff = wave + bonus;

  if (eff <= 1) return ['p', 'n'];
  if (eff === 2) return ['p', 'p', 'b'];
  if (eff === 3) return ['n', 'b', 'p'];
  if (eff === 4) return ['r', 'n', 'p', 'p'];
  if (eff === 5) return ['r', 'b', 'n', 'p'];
  if (eff === 6) return ['q', 'p', 'n', 'b'];
  if (eff === 7) return ['q', 'r', 'n', 'p', 'p'];
  if (eff === 8) return ['q', 'r', 'b', 'n', 'p'];

  // Endless late waves keep escalating with strong coordinated pieces (capped cleanly at 9 enemies/wave)
  const extra = Math.min(3, Math.floor((eff - 8) / 2));
  const core: PieceSymbol[] = ['q', 'r', 'b', 'n', 'r', 'p'];
  for (let i = 0; i < extra; i++) {
    core.push(i % 2 === 0 ? 'q' : 'b');
  }
  return core.slice(0, 9);
}

function pickRandomEnemyType(wave: number, botLevel: BrawlBotLevel): PieceSymbol {
  const boost = botLevel === 'boss' ? 1.5 : botLevel === 'hard' ? 1 : 0;
  const eff = wave + boost;
  const roll = Math.random();
  if (eff <= 1.5) {
    if (roll < 0.52) return 'p';
    if (roll < 0.78) return 'n';
    if (roll < 0.96) return 'b';
    return 'r';
  }
  if (eff <= 3.5) {
    if (roll < 0.3) return 'p';
    if (roll < 0.55) return 'n';
    if (roll < 0.78) return 'b';
    if (roll < 0.93) return 'r';
    return 'q';
  }
  if (roll < 0.2) return 'p';
  if (roll < 0.4) return 'n';
  if (roll < 0.6) return 'b';
  if (roll < 0.82) return 'r';
  return 'q';
}

/**
 * Picks a clever, competitive spawn square for an enemy piece:
 * - Never spawns already attacking the player on the turn it appears
 * - Keeps safe minimum distance from player so play feels fair
 * - On Hard/Boss, prefers squares defended by teammates & cutting off escape lanes!
 */
function pickCleverSpawnSquare(
  type: PieceSymbol,
  playerSquare: Square,
  existing: BrawlEnemy[],
  botLevel: BrawlBotLevel,
  nextId: number,
): Square | null {
  const occupied = new Set<Square>(existing.map((e) => e.square));
  occupied.add(playerSquare);
  const prc = sqToRC(playerSquare);
  const teammateControl = getEnemyControlSet(existing, playerSquare);

  const playerMoves = new Set<Square>(
    getBrawlMoves(playerSquare, 'q', false, occupied, occupied),
  );

  const candidates: Array<{ sq: Square; score: number }> = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = rcToSq(r, c)!;
      if (occupied.has(sq)) continue;
      if (type === 'p' && r <= 1) continue; // Keep pawns off bottom ranks

      const dist = Math.max(Math.abs(r - prc.r), Math.abs(c - prc.c));
      if (dist < 2) continue;

      const testEnemy: BrawlEnemy = { id: nextId, type, square: sq, spawnedAtTurn: 0 };
      const testOcc = new Set<Square>(occupied);
      testOcc.add(sq);
      const attacks = getEnemyThreatSquares(testEnemy, testOcc);
      // Never unfair instant spawn-attack directly on top of the player!
      if (attacks.has(playerSquare)) continue;

      let score = Math.random() * (botLevel === 'easy' ? 12 : botLevel === 'medium' ? 6 : 2.2);

      // Prefer ideal mid-range fighting distance (not too cramped, not hiding in corner)
      score += dist === 2 || dist === 3 ? 4 : dist === 4 ? 2 : 0;

      if (botLevel === 'medium' || botLevel === 'hard' || botLevel === 'boss') {
        // Favor squares guarded by an existing teammate (real defensive coordination!)
        if (teammateControl.has(sq)) {
          score += botLevel === 'boss' ? 8 : botLevel === 'hard' ? 6 : 3;
        }
        // Favor flanking/crossfire angles around player escape lines
        let coveredEscape = 0;
        for (const pm of playerMoves) {
          if (attacks.has(pm)) coveredEscape += 1;
        }
        score += coveredEscape * (botLevel === 'boss' ? 2.4 : botLevel === 'hard' ? 1.5 : 0.6);
      }

      if ((botLevel === 'hard' || botLevel === 'boss') && type === 'p') {
        // Place pawns ahead of player so they march dangerously downward
        if (r > prc.r) score += 3;
      }

      if (botLevel === 'boss' && (type === 'b' || type === 'r' || type === 'q')) {
        // Favor diagonals/files adjacent to the player for pincer pressure
        if (Math.abs(r - prc.r) === 1 || Math.abs(c - prc.c) === 1) score += 3.5;
      }

      candidates.push({ sq, score });
    }
  }

  if (candidates.length === 0) {
    // Relax rules cleanly if board is very crowded
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = rcToSq(r, c)!;
        if (!occupied.has(sq)) return sq;
      }
    }
    return null;
  }

  candidates.sort((a, b) => b.score - a.score);
  const topK = botLevel === 'boss' ? 3 : botLevel === 'hard' ? 5 : botLevel === 'medium' ? 10 : candidates.length;
  const pool = candidates.slice(0, Math.min(topK, candidates.length));
  return pool[Math.floor(Math.random() * pool.length)].sq;
}

export function spawnRoster(
  state: BrawlState,
  roster: PieceSymbol[],
): BrawlState {
  const enemies = [...state.enemies];
  let nextId = state.nextEnemyId;

  for (const type of roster) {
    if (enemies.length >= 12) break;
    const sq = pickCleverSpawnSquare(
      type,
      state.playerSquare,
      enemies,
      state.botLevel,
      nextId,
    );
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

export function spawnEnemies(
  state: BrawlState,
  count: number,
): BrawlState {
  const roster: PieceSymbol[] = [];
  for (let i = 0; i < count; i++) {
    roster.push(pickRandomEnemyType(state.wave, state.botLevel));
  }
  return spawnRoster(state, roster);
}

export function createBrawlState(
  champion: BrawlChampion,
  difficulty: BrawlDifficulty,
  format: BrawlFormat = 'survival',
  botLevel: BrawlBotLevel = 'medium',
): BrawlState {
  const maxHearts =
    difficulty === 'chad' ? 1 : format === 'survival' ? 3 : 3;
  const initial: BrawlState = {
    champion,
    difficulty,
    format,
    botLevel,
    playerSquare: 'e4',
    enemies: [],
    score: 0,
    captures: 0,
    combo: 0,
    turn: 0,
    wave: 1,
    hearts: maxHearts,
    maxHearts,
    phase: 'player',
    lastEvent: null,
    lastEnemyFrom: null,
    lastEnemyTo: null,
    lastPlayerFrom: null,
    nextEnemyId: 1,
  };

  if (format === 'survival') {
    return spawnRoster(initial, buildWaveRoster(1, botLevel));
  }

  const startCount = botLevel === 'boss' ? 3 : botLevel === 'hard' ? 2 : Math.random() < 0.5 ? 2 : 1;
  return spawnEnemies(initial, startCount);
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
  const botMeta = BRAWL_BOT_LEVELS.find((b) => b.id === state.botLevel)!;
  const hitIdx = state.enemies.findIndex((e) => e.square === to);
  let enemies = [...state.enemies];
  let score = state.score;
  let captures = state.captures;
  let combo = state.combo;
  let lastEvent: BrawlEvent;
  let wave = state.wave;
  let hearts = state.hearts;

  if (hitIdx >= 0) {
    const victim = enemies[hitIdx];
    enemies.splice(hitIdx, 1);
    captures += 1;
    combo += 1;
    const basePts = PIECE_POINTS[victim.type];
    const diffMult = state.difficulty === 'chad' ? 1.5 : 1;
    const comboBonus = Math.min(2, 1 + (combo - 1) * 0.2);
    const gained = Math.max(
      1,
      Math.round(basePts * champMeta.pointMult * botMeta.scoreMult * diffMult * comboBonus),
    );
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

  // In Survival format: clearing all enemies advances the wave, restores +1 heart (up to maxHearts),
  // and spawns the next progressively harder coordinated wave!
  if (state.format === 'survival' && enemies.length === 0) {
    wave += 1;
    const healed = state.difficulty === 'normal' && hearts < state.maxHearts;
    if (healed) {
      hearts += 1;
    }
    const waveBonus = Math.round(wave * 4 * botMeta.scoreMult);
    score += waveBonus;

    const clearedState: BrawlState = {
      ...state,
      playerSquare: to,
      lastPlayerFrom: state.playerSquare,
      enemies: [],
      score,
      captures,
      combo,
      turn,
      wave,
      hearts,
      phase: 'player',
      lastEvent: {
        type: 'wave-clear',
        wave,
        healed,
        pointsDelta: waveBonus,
        atSquare: to,
      },
    };
    return spawnRoster(clearedState, buildWaveRoster(wave, state.botLevel));
  }

  if (state.format !== 'survival') {
    wave = 1 + Math.floor(captures / 4);
  }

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
    hearts,
    phase: 'enemy',
    lastEvent,
  };
}

function findSafeCenterRespawn(enemies: BrawlEnemy[]): Square {
  const occupied = new Set<Square>(enemies.map((e) => e.square));
  const control = getEnemyControlSet(enemies, 'a1');
  const pool: Square[] = [...CENTER_SQUARES];
  for (let r = 2; r <= 5; r++) {
    for (let c = 2; c <= 5; c++) {
      const sq = rcToSq(r, c)!;
      if (!pool.includes(sq)) pool.push(sq);
    }
  }
  for (const sq of pool) {
    if (!occupied.has(sq) && !control.has(sq)) return sq;
  }
  for (const sq of pool) {
    if (!occupied.has(sq)) return sq;
  }
  return 'e4';
}

function chooseBotMove(state: BrawlState): { enemy: BrawlEnemy; to: Square } | null {
  const occupied = new Set<Square>(state.enemies.map((e) => e.square));
  occupied.add(state.playerSquare);
  const prc = sqToRC(state.playerSquare);

  const playerTargets = new Set<Square>(
    getBrawlMoves(state.playerSquare, state.champion, false, occupied, new Set(state.enemies.map((e) => e.square))),
  );

  const scored: Array<{ enemy: BrawlEnemy; to: Square; score: number }> = [];

  for (const e of state.enemies) {
    const moves = getBrawlMoves(e.square, e.type, true, occupied);
    const otherControl = getEnemyControlSet(state.enemies, state.playerSquare, e.id);

    for (const to of moves) {
      const trc = sqToRC(to);
      const dist = Math.hypot(trc.r - prc.r, trc.c - prc.c);
      let s = (8 - dist) * 2.2;

      if (state.botLevel === 'easy') {
        s += Math.random() * 8;
        scored.push({ enemy: e, to, score: s });
        continue;
      }

      const isDefended = otherControl.has(to);
      const isHanging = playerTargets.has(to) && !isDefended;

      // Build hypothetical board after this enemy moves
      const hypEnemies = state.enemies.map((item) =>
        item.id === e.id ? { ...item, square: to } : item,
      );
      const hypOcc = new Set<Square>(hypEnemies.map((item) => item.square));
      hypOcc.add(state.playerSquare);

      const movedEnemy: BrawlEnemy = { ...e, square: to };
      const threats = getEnemyThreatSquares(movedEnemy, hypOcc);
      const threatensPlayer = threats.has(state.playerSquare);

      if (state.botLevel === 'medium') {
        if (isDefended) s += 3.5;
        if (isHanging) s -= 4;
        if (threatensPlayer) s += 5;
        s += Math.random() * 4.5;
        scored.push({ enemy: e, to, score: s });
        continue;
      }

      // Hard & Boss: coordinate pieces, check discovered attacks, cut off escape squares!
      const value = PIECE_POINTS[e.type];
      if (isDefended) s += state.botLevel === 'boss' ? 8 : 6;
      if (isHanging) s -= value * (state.botLevel === 'boss' ? 2.2 : 1.5);

      // Check how many of the player's escape squares are now locked down
      const fullControl = getEnemyControlSet(hypEnemies, state.playerSquare);
      const playerEscapes = getBrawlMoves(
        state.playerSquare,
        state.champion,
        false,
        hypOcc,
        new Set(hypEnemies.map((item) => item.square)),
      );
      let attackedEscapes = 0;
      for (const esc of playerEscapes) {
        if (fullControl.has(esc)) attackedEscapes += 1;
      }
      const trappedBonus = playerEscapes.length > 0 ? attackedEscapes / playerEscapes.length : 1;
      s += trappedBonus * (state.botLevel === 'boss' ? 14 : 9);

      // Big reward for creating a direct threat (especially defended!)
      if (threatensPlayer) {
        s += isDefended ? (state.botLevel === 'boss' ? 18 : 13) : 6;
      }

      // Check for discovered attack by moving out of a teammate's line!
      const afterDiscovered = fullControl.has(state.playerSquare);
      if (afterDiscovered && !threatensPlayer) {
        s += state.botLevel === 'boss' ? 19 : 12;
      }

      s += Math.random() * (state.botLevel === 'boss' ? 0.6 : 1.8);
      scored.push({ enemy: e, to, score: s });
    }
  }

  if (scored.length === 0) return null;
  scored.sort((a, b) => b.score - a.score);
  const topSlice =
    state.botLevel === 'boss'
      ? scored.slice(0, 1)
      : state.botLevel === 'hard'
        ? scored.slice(0, Math.min(2, scored.length))
        : state.botLevel === 'medium'
          ? scored.slice(0, Math.min(4, scored.length))
          : scored.slice(0, Math.min(6, scored.length));
  const choice = topSlice[Math.floor(Math.random() * topSlice.length)];
  return { enemy: choice.enemy, to: choice.to };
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
        hearts: 0,
        lastEnemyFrom: striker.square,
        lastEnemyTo: state.playerSquare,
        phase: 'game-over',
        lastEvent: {
          type: 'game-over',
          atSquare: state.playerSquare,
        },
      };
    }

    // Normal mode: lose exact chess value of your champion (e.g. Queen = 9)
    const penalty = Math.min(state.score, PIECE_POINTS[state.champion]);
    const nextEnemies = state.enemies.map((e) =>
      e.id === striker.id ? { ...e, square: state.playerSquare } : e,
    );
    const respawnSq = findSafeCenterRespawn(nextEnemies);
    const nextHearts = state.format === 'survival' ? Math.max(0, state.hearts - 1) : state.hearts;

    if (state.format === 'survival' && nextHearts <= 0) {
      return {
        ...state,
        enemies: nextEnemies,
        hearts: 0,
        score: Math.max(0, state.score - penalty),
        combo: 0,
        lastEnemyFrom: striker.square,
        lastEnemyTo: state.playerSquare,
        phase: 'game-over',
        lastEvent: {
          type: 'game-over',
          pointsDelta: -penalty,
          atSquare: state.playerSquare,
        },
      };
    }

    return {
      ...state,
      enemies: nextEnemies,
      playerSquare: respawnSq,
      hearts: nextHearts,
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

  // 2. Move the best tactical enemy piece according to botLevel
  const pick = chooseBotMove(state);
  let nextEnemies = state.enemies;
  let lastEnemyFrom: Square | null = null;
  let lastEnemyTo: Square | null = null;

  if (pick) {
    lastEnemyFrom = pick.enemy.square;
    lastEnemyTo = pick.to;
    nextEnemies = state.enemies.map((e) =>
      e.id === pick.enemy.id ? { ...e, square: pick.to } : e,
    );
  }

  let nextState: BrawlState = {
    ...state,
    enemies: nextEnemies,
    lastEnemyFrom,
    lastEnemyTo,
    phase: 'player',
  };

  // In Timed formats (1m / 3m / 5m), keep replenishing smart foes steadily.
  // In Survival format, do NOT trickle-spawn mid-wave so the player can actually clear the wave & heal a heart!
  if (state.format !== 'survival') {
    const minCount = state.botLevel === 'boss' ? 5 : state.botLevel === 'hard' ? 4 : 3;
    const spawnCadence = state.botLevel === 'boss' ? 2 : 3;
    if (nextState.enemies.length < minCount || nextState.turn % spawnCadence === 0) {
      const spawnCount = nextState.enemies.length < 3 ? 2 : 1;
      nextState = spawnEnemies(nextState, spawnCount);
    }
  }

  return nextState;
}
