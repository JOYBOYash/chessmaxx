import React, { useEffect, useRef } from 'react';
import type { Square } from 'chess.js';
import type { PieceSetId, ThemeId } from '../config/skins';
import type { HintMoveOption } from '../utils/moveEvaluator';
import {
  OrthoBoardEngine,
  type CameraAngleMode,
  type OrthoBoardPiece,
  type OrthoMoveAnim,
} from '../three/OrthoBoardEngine';

interface Ortho3DBoardProps {
  pieces: OrthoBoardPiece[];
  themeId: ThemeId;
  pieceSetId: PieceSetId;
  flipped: boolean;
  cameraAngle?: CameraAngleMode;
  selectedSquare: Square | null;
  legalTargets: Array<{ sq: Square; isCapture: boolean }>;
  lastFrom: Square | null;
  lastTo: Square | null;
  checkedSquare: Square | null;
  checkmateSquare?: Square | null;
  showPaths: boolean;
  hintMoves?: HintMoveOption[];
  anim?: OrthoMoveAnim;
  interactive?: boolean;
  allowZoom?: boolean;
  autoRotate?: boolean;
  className?: string;
  canDragPiece?: (sq: Square) => boolean;
  onSquareClick: (sq: Square) => void;
  onPieceDrop?: (from: Square, to: Square) => boolean;
}

/**
 * Fixed Orthographic 3D Diorama Board.
 * Supports smooth drag-and-drop + click-to-move, locked ISO / FRONT camera presets
 * (zero manual orbit dragging), and crisp 180° perspective flip per player turn.
 */
export const Ortho3DBoard: React.FC<Ortho3DBoardProps> = ({
  pieces,
  themeId,
  pieceSetId,
  flipped,
  cameraAngle = 'iso',
  selectedSquare,
  legalTargets,
  lastFrom,
  lastTo,
  checkedSquare,
  checkmateSquare = null,
  showPaths,
  hintMoves = [],
  anim,
  allowZoom = true,
  autoRotate = false,
  className,
  canDragPiece,
  onSquareClick,
  onPieceDrop,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<OrthoBoardEngine | null>(null);
  const clickRef = useRef(onSquareClick);
  const dropRef = useRef(onPieceDrop);
  const canDragRef = useRef(canDragPiece);
  clickRef.current = onSquareClick;
  dropRef.current = onPieceDrop;
  canDragRef.current = canDragPiece;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new OrthoBoardEngine(el, themeId, pieceSetId, {
      onSquareClick: (sq) => clickRef.current(sq),
      canDragPiece: (sq) => (canDragRef.current ? canDragRef.current(sq) : false),
      onPieceDrop: (from, to) => (dropRef.current ? dropRef.current(from, to) : false),
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Mount WebGL canvas once per board instance; updates flow through imperative setters below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.applyTheme(themeId);
  }, [themeId]);

  useEffect(() => {
    engineRef.current?.setPieceSet(pieceSetId);
  }, [pieceSetId]);

  useEffect(() => {
    engineRef.current?.setFlipped(flipped);
  }, [flipped]);

  useEffect(() => {
    engineRef.current?.setAllowZoom(allowZoom);
  }, [allowZoom]);

  useEffect(() => {
    engineRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    engineRef.current?.setCameraAngle(cameraAngle);
  }, [cameraAngle]);

  useEffect(() => {
    engineRef.current?.syncBoard(pieces, anim);
  }, [pieces, anim]);

  useEffect(() => {
    engineRef.current?.setHighlights({
      selected: selectedSquare,
      legal: legalTargets,
      lastFrom,
      lastTo,
      checked: checkedSquare,
      checkmate: checkmateSquare,
      showPaths,
    });
  }, [selectedSquare, legalTargets, lastFrom, lastTo, checkedSquare, checkmateSquare, showPaths]);

  useEffect(() => {
    engineRef.current?.setHintArrows(hintMoves);
  }, [hintMoves]);

  return (
    <div className={`ortho3d-shell${className ? ` ${className}` : ''}`}>
      <div
        ref={mountRef}
        className="ortho3d-canvas"
        aria-label="Orthographic 3D Chess Board"
      />
    </div>
  );
};
