import type { Chess, Color, PieceSymbol, Square } from 'chess.js';
import type { MoveEvaluation } from './moveEvaluator';

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export interface LastMoveInfo {
  from: Square;
  to: Square;
  moveNumber: number;
  animSeq: number;
  shouldAnimate: boolean;
  isCapture: boolean;
  evaluation?: MoveEvaluation;
  capturedPiece?: { type: PieceSymbol; color: Color };
}

export interface CapturedToken {
  id: string;
  type: PieceSymbol;
  victimColor: Color;
  value: number;
  moveNumber: number;
}

export interface CapturedSummary {
  whiteCaptured: CapturedToken[]; // Black pieces taken by White (exact capture order)
  blackCaptured: CapturedToken[]; // White pieces taken by Black (exact capture order)
  whiteScore: number; // Total points captured by White (x1, x3, x4, x9...)
  blackScore: number; // Total points captured by Black
  whiteAdvantage: number;
  blackAdvantage: number;
}

/**
 * Tracks exact captured pieces directly from move history (NOT missing-piece diffs),
 * so taking 2 pawns ALWAYS shows exactly 2 pawns, even after pawn promotions.
 */
export function computeCaptured(chess: Chess): CapturedSummary {
  const history = chess.history({ verbose: true });
  const whiteCaptured: CapturedToken[] = [];
  const blackCaptured: CapturedToken[] = [];

  let whiteScore = 0;
  let blackScore = 0;

  history.forEach((move, idx) => {
    const capturedType = move.captured;
    if (!capturedType) return;
    const victimColor: Color = move.color === 'w' ? 'b' : 'w';
    const value = PIECE_VALUES[capturedType];
    const token: CapturedToken = {
      id: `${idx + 1}-${move.to}-${capturedType}`,
      type: capturedType,
      victimColor,
      value,
      moveNumber: idx + 1,
    };

    if (move.color === 'w') {
      whiteCaptured.push(token);
      whiteScore += value;
    } else {
      blackCaptured.push(token);
      blackScore += value;
    }
  });

  // Also reflect current material balance for the advantage bar/badge
  let whiteMaterial = 0;
  let blackMaterial = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell) continue;
      if (cell.color === 'w') whiteMaterial += PIECE_VALUES[cell.type];
      else blackMaterial += PIECE_VALUES[cell.type];
    }
  }
  const diff = whiteMaterial - blackMaterial;

  return {
    whiteCaptured,
    blackCaptured,
    whiteScore,
    blackScore,
    whiteAdvantage: diff > 0 ? diff : 0,
    blackAdvantage: diff < 0 ? Math.abs(diff) : 0,
  };
}

export function findKingSquare(chess: Chess, color: Color): Square | null {
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === 'k' && cell.color === color) {
        return cell.square;
      }
    }
  }
  return null;
}

export interface GameStatus {
  turn: Color;
  inCheck: boolean;
  checkedSquare: Square | null;
  isGameOver: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  winner: Color | null;
  headline: string;
  subline: string;
}

export function getGameStatus(chess: Chess): GameStatus {
  const turn = chess.turn();
  const inCheck = chess.inCheck();
  const checkedSquare = inCheck ? findKingSquare(chess, turn) : null;
  const isCheckmate = chess.isCheckmate();
  const isStalemate = chess.isStalemate();
  const isDraw = chess.isDraw();
  const isGameOver = chess.isGameOver();

  if (isCheckmate) {
    const winner: Color = turn === 'w' ? 'b' : 'w';
    return {
      turn,
      inCheck,
      checkedSquare,
      isGameOver,
      isCheckmate,
      isStalemate,
      isDraw,
      winner,
      headline: `${winner === 'w' ? 'White' : 'Black'} wins!`,
      subline: 'Checkmate',
    };
  }

  if (isStalemate) {
    return {
      turn,
      inCheck,
      checkedSquare,
      isGameOver,
      isCheckmate,
      isStalemate,
      isDraw: true,
      winner: null,
      headline: 'Draw!',
      subline: 'Stalemate',
    };
  }

  if (isDraw) {
    let reason = 'Draw';
    if (chess.isThreefoldRepetition()) reason = 'Threefold repetition';
    else if (chess.isInsufficientMaterial()) reason = 'Insufficient material';
    else if (chess.isDrawByFiftyMoves()) reason = '50-move rule';
    return {
      turn,
      inCheck,
      checkedSquare,
      isGameOver,
      isCheckmate,
      isStalemate,
      isDraw: true,
      winner: null,
      headline: 'Draw!',
      subline: reason,
    };
  }

  return {
    turn,
    inCheck,
    checkedSquare,
    isGameOver: false,
    isCheckmate: false,
    isStalemate: false,
    isDraw: false,
    winner: null,
    headline: `${turn === 'w' ? 'White' : 'Black'} to move`,
    subline: inCheck ? 'Check!' : 'Solo mode',
  };
}

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export function squareToGridCoords(square: Square, flipped: boolean): { col: number; row: number } {
  const fileIndex = square.charCodeAt(0) - 97;
  const rankIndex = Number(square[1]) - 1;
  if (!flipped) {
    return { col: fileIndex, row: 7 - rankIndex };
  }
  return { col: 7 - fileIndex, row: rankIndex };
}
