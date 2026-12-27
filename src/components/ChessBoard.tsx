import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Color, Move, PieceSymbol, Square } from 'chess.js';
import { ChessPiece } from './ChessPiece';
import { FILES, RANKS, squareToGridCoords } from '../utils/gameHelpers';
import type { HintMoveOption, MoveEvaluation } from '../utils/moveEvaluator';

export interface BoardCell {
  square: Square;
  type: PieceSymbol;
  color: Color;
}

export interface CapturedDeathEffect {
  type: PieceSymbol;
  color: Color;
  square: Square;
  key: number;
}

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

interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

interface ChessBoardProps {
  board: ({ square: Square; type: PieceSymbol; color: Color } | null)[][];
  turn: Color;
  isInteractive: boolean;
  flipped: boolean;
  lastMove: LastMoveInfo | null;
  hintMoves?: HintMoveOption[];
  checkedSquare: Square | null;
  checkmateSquare: Square | null;
  specialEffects?: boolean;
  moveGuidance?: boolean;
  showPaths?: boolean;
  getLegalMoves: (square: Square) => Move[];
  onMove: (from: Square, to: Square, promotion?: PieceSymbol, wasDragged?: boolean) => boolean;
  onInteractBeforePlay?: () => void;
}

interface DragState {
  from: Square;
  piece: { type: PieceSymbol; color: Color };
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
  squareSize: number;
  wasAlreadySelected: boolean;
}

const PROMO_PIECES: PieceSymbol[] = ['q', 'r', 'b', 'n'];

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

const CONFETTI_PIECES = [
  { left: '12%', color: '#58cc02', delay: '0ms', drift: '-26px', rot: '260deg' },
  { left: '22%', color: '#ffc800', delay: '60ms', drift: '18px', rot: '-210deg' },
  { left: '34%', color: '#1cb0f6', delay: '20ms', drift: '-14px', rot: '310deg' },
  { left: '46%', color: '#ff4b4b', delay: '90ms', drift: '22px', rot: '-280deg' },
  { left: '54%', color: '#58cc02', delay: '40ms', drift: '-20px', rot: '240deg' },
  { left: '66%', color: '#ffc800', delay: '10ms', drift: '15px', rot: '320deg' },
  { left: '78%', color: '#19a9a5', delay: '75ms', drift: '-18px', rot: '-250deg' },
  { left: '88%', color: '#1cb0f6', delay: '30ms', drift: '24px', rot: '290deg' },
  { left: '28%', color: '#ff9600', delay: '120ms', drift: '-22px', rot: '-300deg' },
  { left: '72%', color: '#ff4b4b', delay: '110ms', drift: '20px', rot: '270deg' },
];

export const ChessBoard: React.FC<ChessBoardProps> = ({
  board,
  turn,
  isInteractive,
  flipped,
  lastMove,
  hintMoves = [],
  checkedSquare,
  checkmateSquare,
  specialEffects = true,
  moveGuidance = true,
  showPaths = true,
  getLegalMoves,
  onMove,
  onInteractBeforePlay,
}) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [hoverSquare, setHoverSquare] = useState<Square | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [pendingPromo, setPendingPromo] = useState<PendingPromotion | null>(null);
  const [deathEffect, setDeathEffect] = useState<CapturedDeathEffect | null>(null);
  const [impactActive, setImpactActive] = useState(false);
  const lastDeathSeqRef = useRef(0);

  // Trigger piece death explosion + subtle impact bump on captures / checks / checkmate
  useEffect(() => {
    if (!lastMove || !specialEffects) return;
    if (lastMove.animSeq === lastDeathSeqRef.current) return;
    lastDeathSeqRef.current = lastMove.animSeq;

    let impactTimer: number | undefined;
    let deathTimer: number | undefined;

    if (lastMove.isCapture && lastMove.capturedPiece) {
      setDeathEffect({
        type: lastMove.capturedPiece.type,
        color: lastMove.capturedPiece.color,
        square: lastMove.to,
        key: lastMove.animSeq,
      });
      setImpactActive(false);
      requestAnimationFrame(() => setImpactActive(true));
      impactTimer = window.setTimeout(() => setImpactActive(false), 240);
      deathTimer = window.setTimeout(() => {
        setDeathEffect((prev) => (prev?.key === lastMove.animSeq ? null : prev));
      }, 400);
    } else if (checkmateSquare || checkedSquare) {
      setImpactActive(false);
      requestAnimationFrame(() => setImpactActive(true));
      impactTimer = window.setTimeout(() => setImpactActive(false), 240);
    }

    return () => {
      if (impactTimer) window.clearTimeout(impactTimer);
      if (deathTimer) window.clearTimeout(deathTimer);
    };
  }, [lastMove, checkedSquare, checkmateSquare, specialEffects]);

  useEffect(() => {
    if (!isInteractive) {
      setSelectedSquare(null);
      setDragState(null);
      setHoverSquare(null);
      setPendingPromo(null);
    }
  }, [isInteractive]);

  useEffect(() => {
    setSelectedSquare(null);
    setPendingPromo(null);
  }, [turn, lastMove?.moveNumber]);

  const legalMoves = useMemo(() => {
    if (!selectedSquare || !isInteractive) return [];
    return getLegalMoves(selectedSquare);
  }, [selectedSquare, isInteractive, getLegalMoves]);

  const legalTargetsMap = useMemo(() => {
    const map = new Map<Square, { isCapture: boolean; isPromotion: boolean }>();
    for (const m of legalMoves) {
      const existing = map.get(m.to);
      map.set(m.to, {
        isCapture: Boolean(existing?.isCapture || m.captured || m.flags.includes('e')),
        isPromotion: Boolean(existing?.isPromotion || m.promotion),
      });
    }
    return map;
  }, [legalMoves]);

  const pieceMap = useMemo(() => {
    const map = new Map<Square, BoardCell>();
    for (const row of board) {
      for (const cell of row) {
        if (cell) map.set(cell.square, cell);
      }
    }
    return map;
  }, [board]);

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;

  const getSquareFromPoint = (clientX: number, clientY: number): Square | null => {
    // Use DOM hit-testing so drag-and-drop stays 100% accurate under 3D perspective tilt!
    if (typeof document !== 'undefined' && document.elementsFromPoint) {
      const els = document.elementsFromPoint(clientX, clientY);
      for (const node of els) {
        if (node instanceof HTMLElement && node.dataset.square) {
          return node.dataset.square as Square;
        }
      }
    }
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    const col = Math.floor((x / rect.width) * 8);
    const row = Math.floor((y / rect.height) * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    const file = displayFiles[col];
    const rank = displayRanks[row];
    return `${file}${rank}` as Square;
  };

  const attemptMove = (from: Square, to: Square, wasDragged: boolean) => {
    if (from === to) return false;
    const moves = getLegalMoves(from);
    const matching = moves.filter((m) => m.to === to);
    if (matching.length === 0) return false;

    const isPromo = matching.some((m) => Boolean(m.promotion));
    if (isPromo) {
      const piece = pieceMap.get(from);
      if (piece) {
        setPendingPromo({ from, to, color: piece.color });
        setSelectedSquare(from);
        return true;
      }
    }

    const ok = onMove(from, to, undefined, wasDragged);
    if (ok) setSelectedSquare(null);
    return ok;
  };

  const handleSquarePointerDown = (e: React.PointerEvent, square: Square) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (pendingPromo) return;

    if (!isInteractive) {
      onInteractBeforePlay?.();
      return;
    }

    const piece = pieceMap.get(square);

    if (selectedSquare && legalTargetsMap.has(square)) {
      e.preventDefault();
      attemptMove(selectedSquare, square, false);
      return;
    }

    if (piece && piece.color === turn) {
      e.preventDefault();
      const boardRect = boardRef.current?.getBoundingClientRect();
      const squareSize = boardRect ? boardRect.width / 8 : 72;
      const wasAlreadySelected = selectedSquare === square;

      setSelectedSquare(square);
      setHoverSquare(square);
      setDragState({
        from: square,
        piece: { type: piece.type, color: piece.color },
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        moved: false,
        squareSize,
        wasAlreadySelected,
      });
      return;
    }

    setSelectedSquare(null);
  };

  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const moved = dragState.moved || Math.hypot(dx, dy) > 4;
      setDragState((prev) =>
        prev
          ? {
              ...prev,
              x: e.clientX,
              y: e.clientY,
              moved,
            }
          : null,
      );
      if (moved) {
        setHoverSquare(getSquareFromPoint(e.clientX, e.clientY));
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dropSquare = getSquareFromPoint(e.clientX, e.clientY);
      if (dragState.moved && dropSquare && dropSquare !== dragState.from) {
        attemptMove(dragState.from, dropSquare, true);
      } else if (!dragState.moved && dragState.wasAlreadySelected) {
        setSelectedSquare(null);
      }
      setDragState(null);
      setHoverSquare(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  });

  useEffect(() => {
    if (!pendingPromo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPendingPromo(null);
        setSelectedSquare(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingPromo]);

  const promoCoords = pendingPromo ? squareToGridCoords(pendingPromo.to, flipped) : null;
  const badgeEval = lastMove?.evaluation;
  const showBadge = Boolean(
    moveGuidance && badgeEval && badgeEval.badge && badgeEval.grade !== 'default',
  );
  const showRipple = Boolean(
    specialEffects &&
      moveGuidance &&
      badgeEval &&
      (badgeEval.grade === 'best' ||
        badgeEval.grade === 'excellent' ||
        badgeEval.grade === 'blunder' ||
        badgeEval.grade === 'miss'),
  );

  // Split seamless tapered squircle arrows into:
  // - under-layer (z-index: 2): shaft + glowing filled diamond (hides cleanly behind pieces)
  // - over-layer (z-index: 9): seamless borderless rounded arrowhead ONLY (zero seam line)
  // Automatically separates collinear same-origin arrows (e.g. e7->e5 & e7->e6) into clean parallel lanes!
  const hintArrowItems = useMemo(() => {
    if (!showPaths || !hintMoves || hintMoves.length === 0 || !isInteractive) return [];

    // Precompute direction vectors so we can detect collinear overlapping arrows
    const baseItems = hintMoves.map((hm, idx) => {
      const f = squareToGridCoords(hm.from as Square, flipped);
      const t = squareToGridCoords(hm.to as Square, flipped);
      const x1 = f.col * 100 + 50;
      const y1 = f.row * 100 + 50;
      const x2 = t.col * 100 + 50;
      const y2 = t.row * 100 + 50;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      return {
        hm,
        idx,
        x1,
        y1,
        x2,
        y2,
        len,
        ux: dx / len,
        uy: dy / len,
      };
    });

    // Group arrows sharing the same origin square AND pointing along the exact same ray
    const groups: number[][] = [];
    const visited = new Set<number>();
    for (let i = 0; i < baseItems.length; i++) {
      if (visited.has(i)) continue;
      const grp = [i];
      visited.add(i);
      for (let j = i + 1; j < baseItems.length; j++) {
        if (visited.has(j)) continue;
        const a = baseItems[i];
        const b = baseItems[j];
        const sameOrigin = a.hm.from === b.hm.from;
        const dot = a.ux * b.ux + a.uy * b.uy;
        if (sameOrigin && dot > 0.985) {
          grp.push(j);
          visited.add(j);
        }
      }
      groups.push(grp);
    }

    const laneOffsets = new Map<number, number>();
    for (const grp of groups) {
      if (grp.length === 1) {
        laneOffsets.set(grp[0], 0);
      } else {
        // Put the shorter arrow on the left lane and longer arrow on the right lane so neither pierces the other
        grp.sort((a, b) => baseItems[a].len - baseItems[b].len);
        const spacing = 34;
        const start = -((grp.length - 1) * spacing) / 2;
        grp.forEach((itemIdx, pos) => {
          laneOffsets.set(itemIdx, start + pos * spacing);
        });
      }
    }

    const ordered = [...baseItems].sort((a, b) =>
      a.hm.tier === 'best' ? 1 : b.hm.tier === 'best' ? -1 : 0,
    );

    return ordered.map((item) => {
      const { hm, idx, ux, uy } = item;
      const px = -uy;
      const py = ux;
      const lane = laneOffsets.get(idx) ?? 0;

      const x1 = item.x1 + px * lane;
      const y1 = item.y1 + py * lane;
      const x2 = item.x2 + px * lane;
      const y2 = item.y2 + py * lane;

      const isBest = hm.tier === 'best';
      const targetOccupied = pieceMap.has(hm.to as Square);
      const diamondSize = isBest ? 22 : 18;
      const startOff = 4;
      const tipOff = isBest ? 23 : 20;
      const headLen = isBest ? 21 : 18;

      const sx = x1 + ux * startOff;
      const sy = y1 + uy * startOff;
      const tipX = x2 - ux * tipOff;
      const tipY = y2 - uy * tipOff;
      const neckX = tipX - ux * headLen;
      const neckY = tipY - uy * headLen;

      const wTail = isBest ? 2.4 : 1.9;
      const wNeck = isBest ? 6.4 : 5;
      const wHead = isBest ? 13.5 : 11;

      const pt = (bx: number, by: number, offset: number) =>
        `${(bx + px * offset).toFixed(1)},${(by + py * offset).toFixed(1)}`;

      const shaftD = [
        `M ${pt(sx, sy, -wTail)}`,
        `L ${pt(neckX + ux * 6, neckY + uy * 6, -wNeck)}`,
        `L ${pt(neckX + ux * 6, neckY + uy * 6, wNeck)}`,
        `L ${pt(sx, sy, wTail)}`,
        `Q ${(sx - ux * 4).toFixed(1)},${(sy - uy * 4).toFixed(1)} ${pt(sx, sy, -wTail)}`,
        'Z',
      ].join(' ');

      const headD = [
        `M ${pt(neckX, neckY, -wHead)}`,
        `L ${tipX.toFixed(1)},${tipY.toFixed(1)}`,
        `L ${pt(neckX, neckY, wHead)}`,
        'Z',
      ].join(' ');

      return {
        ...hm,
        isBest,
        targetOccupied,
        shaftD,
        headD,
        cx: x2,
        cy: y2,
        diamondSize,
        diamondRx: isBest ? 5 : 4.2,
      };
    });
  }, [showPaths, hintMoves, flipped, isInteractive, pieceMap]);

  const hintKey = useMemo(
    () => hintMoves.map((h) => `${h.tier}:${h.from}-${h.to}`).join('|'),
    [hintMoves],
  );

  return (
    <div className={`board-shell${impactActive ? ' board-impact' : ''}`}>
      <div
        className={`board-grid${!isInteractive ? ' board-idle' : ''}`}
        ref={boardRef}
        role="grid"
        aria-label="Chess Maxx board"
      >
        {displayRanks.map((rank, rowIdx) =>
          displayFiles.map((file, colIdx) => {
            const square = `${file}${rank}` as Square;
            const fileIdx = file.charCodeAt(0) - 97;
            const rankNum = Number(rank);
            const isLight = (fileIdx + rankNum) % 2 === 0;
            const piece = pieceMap.get(square);

            const isSelected = selectedSquare === square;
            const isLastFrom = lastMove?.from === square;
            const isLastTo = lastMove?.to === square;
            const isChecked = checkedSquare === square;
            const isCheckmate = checkmateSquare === square;
            const targetInfo = legalTargetsMap.get(square);
            const isDraggingSource = Boolean(dragState?.moved && dragState.from === square);
            const isDragHover = Boolean(dragState?.moved && hoverSquare === square && targetInfo);
            const hasDeath = deathEffect?.square === square;

            let slideStyle: React.CSSProperties | undefined;
            if (isLastTo && lastMove && lastMove.shouldAnimate) {
              const fromPos = squareToGridCoords(lastMove.from, flipped);
              const toPos = squareToGridCoords(lastMove.to, flipped);
              const dxPct = (fromPos.col - toPos.col) * 100;
              const dyPct = (fromPos.row - toPos.row) * 100;
              slideStyle = {
                ['--from-x' as string]: `${dxPct}%`,
                ['--from-y' as string]: `${dyPct}%`,
              };
            }

            const squareClasses = [
              'square',
              isLight ? 'square-light' : 'square-dark',
              isLastFrom || isLastTo ? 'square-last-move' : '',
              isSelected ? 'square-selected' : '',
              isChecked ? 'square-check' : '',
              isDragHover ? 'square-drag-hover' : '',
              isInteractive && piece && piece.color === turn ? 'square-draggable' : '',
              isInteractive && targetInfo ? 'square-target' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <div
                key={square}
                className={squareClasses}
                data-square={square}
                role="gridcell"
                onPointerDown={(e) => handleSquarePointerDown(e, square)}
              >
                {colIdx === 0 && (
                  <span className={`coord coord-rank ${isLight ? 'coord-on-light' : 'coord-on-dark'}`}>
                    {rank}
                  </span>
                )}
                {rowIdx === 7 && (
                  <span className={`coord coord-file ${isLight ? 'coord-on-light' : 'coord-on-dark'}`}>
                    {file}
                  </span>
                )}

                {showPaths && targetInfo && !targetInfo.isCapture && <span className="move-dot" />}
                {showPaths && targetInfo && targetInfo.isCapture && <span className="capture-ring" />}

                {/* Pulse ripple for standout moves (Brilliant, Great, Best, Miss, Blunder) */}
                {isLastTo && showRipple && badgeEval && (
                  <span
                    key={`ripple-${lastMove?.animSeq}`}
                    className="grade-ripple"
                    style={{ backgroundColor: badgeEval.color }}
                  />
                )}

                {/* Crisp sparks-only capture burst (no lingering old piece ghost!) */}
                {hasDeath && deathEffect && (
                  <div key={`death-${deathEffect.key}`} className="death-effect-layer" aria-hidden="true">
                    <div className="death-sparks">
                      {SPARK_ANGLES.map((angle) => (
                        <span
                          key={angle}
                          className="death-spark"
                          style={{
                            ['--spark-angle' as string]: `${angle}deg`,
                            backgroundColor:
                              deathEffect.color === 'w' ? '#eef4f9' : '#3a4b58',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Live piece */}
                {piece && (
                  <div
                    key={
                      isLastTo && lastMove && lastMove.shouldAnimate
                        ? `${square}-${lastMove.moveNumber}-${lastMove.animSeq}`
                        : square
                    }
                    className={[
                      'piece-wrap',
                      isDraggingSource ? 'piece-ghost' : '',
                      isLastTo && lastMove && lastMove.shouldAnimate ? 'piece-slide' : '',
                      isCheckmate ? 'piece-checkmate' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={slideStyle}
                  >
                    <ChessPiece type={piece.type} color={piece.color} className="piece-svg" />
                  </div>
                )}

                {/* Solid 3D Move-Quality Badge popped at top-right of destination square */}
                {isLastTo && showBadge && badgeEval && (
                  <div
                    key={`badge-${lastMove?.animSeq}`}
                    className="sq-grade-badge"
                    style={{
                      backgroundColor: badgeEval.color,
                      color: badgeEval.textColor,
                      boxShadow: `0 3px 0 ${badgeEval.lipColor}, 0 6px 12px rgba(20, 32, 18, 0.25)`,
                    }}
                    title={`${badgeEval.label}: ${badgeEval.reason}`}
                  >
                    {badgeEval.badge}
                  </div>
                )}
              </div>
            );
          }),
        )}

        {/* Under-layer: tapered shafts + glowing filled diamonds strictly BENEATH pieces (z-index: 2) */}
        {hintArrowItems.length > 0 && (
          <svg
            key={`under-${hintKey}`}
            className="hint-under-layer"
            viewBox="0 0 800 800"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {hintArrowItems.map((arr) => {
              const fillColor = arr.isBest ? '#009eff' : '#f59e0b';
              const half = arr.diamondSize / 2;
              return (
                <g
                  key={`s-${arr.tier}-${arr.from}-${arr.to}`}
                  className={arr.isBest ? 'hint-group-best' : 'hint-group-exc'}
                >
                  <path
                    d={arr.shaftD}
                    fill={fillColor}
                    stroke={fillColor}
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  {/* Glowing filled diamond sits beneath pieces (hidden automatically on occupied squares) */}
                  {!arr.targetOccupied && (
                    <rect
                      className={arr.isBest ? 'hint-diamond-best' : 'hint-diamond-exc'}
                      x={arr.cx - half}
                      y={arr.cy - half}
                      width={arr.diamondSize}
                      height={arr.diamondSize}
                      rx={arr.diamondRx}
                      fill={fillColor}
                      transform={`rotate(45 ${arr.cx} ${arr.cy})`}
                    />
                  )}
                </g>
              );
            })}
          </svg>
        )}

        {/* Over-layer: seamless rounded squircle arrowheads ONLY (always ON TOP of pieces, z-index: 9) */}
        {hintArrowItems.length > 0 && (
          <svg
            key={`over-${hintKey}`}
            className="hint-over-layer"
            viewBox="0 0 800 800"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {hintArrowItems.map((arr) => {
              const fillColor = arr.isBest ? '#009eff' : '#f59e0b';
              return (
                <g
                  key={`h-${arr.tier}-${arr.from}-${arr.to}`}
                  className={arr.isBest ? 'hint-head-best' : 'hint-head-exc'}
                >
                  {/* Matching-color round stroke gives clean squircle corners with ZERO seam line! */}
                  <path
                    d={arr.headD}
                    fill={fillColor}
                    stroke={fillColor}
                    strokeWidth="6.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </svg>
        )}

        {/* Checkmate golden confetti burst */}
        {specialEffects && checkmateSquare && (
          <div className="confetti-layer" aria-hidden="true">
            {CONFETTI_PIECES.map((c, idx) => (
              <span
                key={idx}
                className="confetti-bit"
                style={{
                  left: c.left,
                  backgroundColor: c.color,
                  animationDelay: c.delay,
                  ['--drift' as string]: c.drift,
                  ['--rot' as string]: c.rot,
                }}
              />
            ))}
          </div>
        )}

        {/* Inline Promotion Picker */}
        {pendingPromo && promoCoords && (
          <>
            <div
              className="promo-backdrop"
              onPointerDown={(e) => {
                e.stopPropagation();
                setPendingPromo(null);
                setSelectedSquare(null);
              }}
            />
            <div
              className="promo-picker"
              style={{
                left: `${promoCoords.col * 12.5}%`,
                top: promoCoords.row === 0 ? '0%' : undefined,
                bottom: promoCoords.row === 7 ? '0%' : undefined,
              }}
            >
              {PROMO_PIECES.map((promoType) => (
                <button
                  key={promoType}
                  type="button"
                  className="promo-option"
                  aria-label={`Promote to ${promoType}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    onMove(pendingPromo.from, pendingPromo.to, promoType, false);
                    setPendingPromo(null);
                    setSelectedSquare(null);
                  }}
                >
                  <ChessPiece type={promoType} color={pendingPromo.color} className="piece-svg" />
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Floating dragged piece */}
      {dragState && dragState.moved && (
        <div
          className="drag-floating-piece"
          style={{
            width: dragState.squareSize * 1.12,
            height: dragState.squareSize * 1.12,
            transform: `translate3d(${dragState.x}px, ${dragState.y}px, 0) translate(-50%, -50%)`,
          }}
        >
          <ChessPiece
            type={dragState.piece.type}
            color={dragState.piece.color}
            className="piece-svg"
          />
        </div>
      )}
    </div>
  );
};
