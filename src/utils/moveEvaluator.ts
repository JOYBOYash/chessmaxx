import { Chess, type Color, type Move, type PieceSymbol } from 'chess.js';

/**
 * Clean 5-tier + default move grading system requested for Chess Maxx:
 * - best:      Blue   (#1cb0f6) -> heaviest dopamine!
 * - excellent: Gold   (#f5b400) -> heavy golden spark shower
 * - good:      Green  (#58cc02) -> light pleasant green burst
 * - miss:      Yellow (#ffd400) -> quick yellow warning flash
 * - blunder:   Red    (#e6192e) -> blood-red screen wash + heavy shake
 * - default:   Quiet neutral move -> nothing happens!
 */
export type MoveGrade =
  | 'best'
  | 'excellent'
  | 'good'
  | 'default'
  | 'miss'
  | 'blunder';

export interface MoveEvaluation {
  grade: MoveGrade;
  label: string;
  badge: string;
  reason: string;
  color: string;
  lipColor: string;
  textColor: string;
  cpLoss: number;
  scoreAfter: number;
}

export const GRADE_META: Record<
  MoveGrade,
  { label: string; badge: string; color: string; lipColor: string; textColor: string }
> = {
  best: {
    label: 'Best Move!',
    badge: '★',
    color: '#1cb0f6',
    lipColor: '#158bc4',
    textColor: '#ffffff',
  },
  excellent: {
    label: 'Excellent!',
    badge: '!',
    color: '#f5b400',
    lipColor: '#c48d00',
    textColor: '#3a2a00',
  },
  good: {
    label: 'Good',
    badge: '✓',
    color: '#58cc02',
    lipColor: '#46a302',
    textColor: '#ffffff',
  },
  default: {
    label: '',
    badge: '',
    color: 'transparent',
    lipColor: 'transparent',
    textColor: '#2b3629',
  },
  miss: {
    label: 'Miss!',
    badge: '?',
    color: '#ffe033',
    lipColor: '#cfa800',
    textColor: '#3a2d00',
  },
  blunder: {
    label: 'Blunder!',
    badge: '??',
    color: '#e6192e',
    lipColor: '#9c0918',
    textColor: '#ffffff',
  },
};

const MAT: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const PST_P = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  12, 12, 22, 34, 34, 22, 12, 12,
  6, 6, 12, 28, 28, 12, 6, 6,
  0, 0, 4, 24, 24, 0, 0, 0,
  4, -4, -8, 4, 4, -8, -4, 4,
  6, 10, 10, -18, -18, 10, 10, 6,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const PST_N = [
  -45, -35, -25, -25, -25, -25, -35, -45,
  -35, -18, 0, 5, 5, 0, -18, -35,
  -25, 4, 14, 18, 18, 14, 4, -25,
  -25, 8, 18, 22, 22, 18, 8, -25,
  -25, 4, 18, 22, 22, 18, 4, -25,
  -25, 8, 14, 18, 18, 14, 8, -25,
  -35, -18, 0, 6, 6, 0, -18, -35,
  -45, -35, -25, -25, -25, -25, -35, -45,
];

const PST_B = [
  -18, -10, -10, -10, -10, -10, -10, -18,
  -10, 4, 0, 0, 0, 0, 4, -10,
  -10, 10, 12, 12, 12, 12, 10, -10,
  -10, 2, 12, 14, 14, 12, 2, -10,
  -10, 6, 8, 14, 14, 8, 6, -10,
  -10, 8, 8, 10, 10, 8, 8, -10,
  -10, 8, 0, 0, 0, 0, 8, -10,
  -18, -10, -10, -10, -10, -10, -10, -18,
];

const PST_R = [
  0, 0, 2, 6, 6, 2, 0, 0,
  6, 12, 12, 12, 12, 12, 12, 6,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  -4, 0, 0, 0, 0, 0, 0, -4,
  0, 0, 4, 10, 10, 4, 0, 0,
];

const PST_Q = [
  -16, -8, -8, -4, -4, -8, -8, -16,
  -8, 0, 0, 0, 0, 0, 0, -8,
  -8, 2, 6, 6, 6, 6, 2, -8,
  -4, 0, 6, 8, 8, 6, 0, -4,
  -2, 0, 6, 8, 8, 6, 0, -4,
  -8, 4, 6, 6, 6, 6, 0, -8,
  -8, 0, 4, 0, 0, 0, 0, -8,
  -16, -8, -8, -4, -4, -8, -8, -16,
];

const PST_K = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  18, 18, 0, -4, -4, 0, 18, 18,
  20, 32, 12, 0, 0, 12, 32, 20,
];

const PST_MAP: Record<PieceSymbol, number[]> = {
  p: PST_P,
  n: PST_N,
  b: PST_B,
  r: PST_R,
  q: PST_Q,
  k: PST_K,
};

function evaluatePosition(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99000 : 99000;
  }
  if (chess.isDraw() || chess.isStalemate()) return 0;

  const board = chess.board();
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      const pstIdx = cell.color === 'w' ? r * 8 + c : (7 - r) * 8 + c;
      const val = MAT[cell.type] + PST_MAP[cell.type][pstIdx];
      score += cell.color === 'w' ? val : -val;
    }
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => {
    const scoreA =
      (a.captured ? MAT[a.captured] * 10 - MAT[a.piece] : 0) +
      (a.promotion ? 800 : 0) +
      (a.san.includes('#') ? 10000 : a.san.includes('+') ? 120 : 0);
    const scoreB =
      (b.captured ? MAT[b.captured] * 10 - MAT[b.piece] : 0) +
      (b.promotion ? 800 : 0) +
      (b.san.includes('#') ? 10000 : b.san.includes('+') ? 120 : 0);
    return scoreB - scoreA;
  });
}

function minMaxReply(chess: Chess, maximizingWhite: boolean, depth: number): number {
  if (depth <= 0 || chess.isGameOver()) {
    return evaluatePosition(chess);
  }
  const moves = orderMoves(chess.moves({ verbose: true })).slice(0, 14);
  if (moves.length === 0) return evaluatePosition(chess);

  if (maximizingWhite) {
    let best = -Infinity;
    for (const m of moves) {
      chess.move(m);
      const val = minMaxReply(chess, false, depth - 1);
      chess.undo();
      if (val > best) best = val;
    }
    return best;
  }

  let best = Infinity;
  for (const m of moves) {
    chess.move(m);
    const val = minMaxReply(chess, true, depth - 1);
    chess.undo();
    if (val < best) best = val;
  }
  return best;
}

export interface HintMoveOption {
  from: string;
  to: string;
  tier: 'best' | 'excellent';
}

/**
 * Returns the top best move plus any excellent alternatives (within 42cp)
 * for sleek dual-color Guidance arrows while Stockfish is warming up.
 */
export function findGuidanceMovesLocal(fen: string): HintMoveOption[] {
  const chess = new Chess(fen);
  const moves = orderMoves(chess.moves({ verbose: true })).slice(0, 20);
  if (moves.length === 0) return [];

  const isWhite = chess.turn() === 'w';
  const sign = isWhite ? 1 : -1;
  const scored: { from: string; to: string; score: number }[] = [];

  for (const m of moves) {
    chess.move(m);
    const raw = minMaxReply(chess, !isWhite, 1);
    chess.undo();
    scored.push({ from: m.from, to: m.to, score: raw * sign });
  }

  scored.sort((a, b) => b.score - a.score);
  const bestScore = scored[0].score;
  const out: HintMoveOption[] = [
    { from: scored[0].from, to: scored[0].to, tier: 'best' },
  ];

  for (let i = 1; i < scored.length && out.length < 3; i++) {
    const item = scored[i];
    if (bestScore - item.score <= 42) {
      if (!out.some((x) => x.from === item.from && x.to === item.to)) {
        out.push({ from: item.from, to: item.to, tier: 'excellent' });
      }
    }
  }
  return out;
}

/**
 * Returns the fast fallback best/excellent move as UCI (`e2e4`) for the Guidance arrow
 * when Stockfish is still warming up.
 */
export function findBestMoveLocal(fen: string): string | null {
  const list = findGuidanceMovesLocal(fen);
  return list.length > 0 ? `${list[0].from}${list[0].to}` : null;
}

export function evaluatePlayedMove(
  fenBefore: string,
  playedMove: Move,
  moveNumber: number,
): MoveEvaluation {
  const mover: Color = playedMove.color;
  const isWhite = mover === 'w';
  const sign = isWhite ? 1 : -1;

  if (playedMove.san.includes('#')) {
    return {
      grade: 'best',
      ...GRADE_META.best,
      label: 'Checkmate!',
      reason: 'Game-winning mate',
      cpLoss: 0,
      scoreAfter: isWhite ? 99000 : -99000,
    };
  }

  const sandbox = new Chess(fenBefore);
  const candidates = orderMoves(sandbox.moves({ verbose: true }));
  const sample = candidates.slice(0, 18);
  if (!sample.some((m) => m.from === playedMove.from && m.to === playedMove.to && m.promotion === playedMove.promotion)) {
    sample.push(playedMove);
  }

  let bestScoreForMover = -Infinity;
  let bestMove: Move = playedMove;
  let playedScoreForMover = -Infinity;

  for (const cand of sample) {
    sandbox.move(cand);
    const rawEval = minMaxReply(sandbox, !isWhite, 1);
    sandbox.undo();

    const moverScore = rawEval * sign;
    const isPlayed =
      cand.from === playedMove.from &&
      cand.to === playedMove.to &&
      cand.promotion === playedMove.promotion;

    if (isPlayed) playedScoreForMover = moverScore;

    if (moverScore > bestScoreForMover) {
      bestScoreForMover = moverScore;
      bestMove = cand;
    }
  }

  const cpLoss = Math.max(0, bestScoreForMover - playedScoreForMover);
  const scoreAfter = playedScoreForMover * sign;
  const isCapture = Boolean(playedMove.captured || playedMove.flags.includes('e'));
  const isCheck = playedMove.san.includes('+');
  const isCastle = playedMove.flags.includes('k') || playedMove.flags.includes('q');
  const capturedVal = playedMove.captured ? MAT[playedMove.captured] : 0;
  const movedVal = MAT[playedMove.piece];

  const make = (grade: MoveGrade, reason: string): MoveEvaluation => ({
    grade,
    ...GRADE_META[grade],
    reason,
    cpLoss,
    scoreAfter,
  });

  if (cpLoss <= 10) {
    if (isCheck) return make('best', 'Top forcing check');
    if (playedMove.promotion) return make('best', 'Promoted piece');
    if (isCapture && capturedVal >= movedVal) return make('best', 'Wins material');
    if (isCastle) return make('best', 'King safety');
    if (moveNumber <= 6) return make('best', 'Strong opening');
    return make('best', 'Top engine move');
  }

  if (cpLoss <= 36) {
    return make('excellent', isCapture ? 'Sharp capture' : isCheck ? 'Strong check' : 'Very accurate');
  }

  if (cpLoss <= 78) {
    return make('good', 'Solid move');
  }

  if (cpLoss <= 125) {
    return make('default', '');
  }

  if (cpLoss <= 245) {
    if (bestMove.captured && !isCapture && MAT[bestMove.captured] >= 100) {
      return make('miss', 'Missed a capture');
    }
    return make('miss', 'Better move existed');
  }

  if (bestMove.san.includes('#')) {
    return make('miss', 'Missed checkmate');
  }
  return make('blunder', playedScoreForMover <= -450 ? 'Hangs major piece' : 'Big material drop');
}
