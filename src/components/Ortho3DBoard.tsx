import React, { useEffect, useRef } from 'react';
import type { Square } from 'chess.js';
import type { PieceSetId, ThemeId } from '../config/skins';
import type { HintMoveOption } from '../utils/moveEvaluator';
import {
  OrthoBoardEngine,
  type OrthoBoardPiece,
  type OrthoMoveAnim,
} from '../three/OrthoBoardEngine';

interface Ortho3DBoardProps {
  pieces: OrthoBoardPiece[];
  themeId: ThemeId;
  pieceSetId: PieceSetId;
  flipped: boolean;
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
  className?: string;
  onSquareClick: (sq: Square) => void;
}

/**
 * Fixed Isometric Orthographic 3D Diorama Board.
 * Non-rotatable camera locked to the signature tactics angle, smoothly flipping
 * 180 degrees whenever the active player perspective switches.
 */
export const Ortho3DBoard: React.FC<Ortho3DBoardProps> = ({
  pieces,
  themeId,
  pieceSetId,
  flipped,
  selectedSquare,
  legalTargets,
  lastFrom,
  lastTo,
  checkedSquare,
  checkmateSquare = null,
  showPaths,
  hintMoves = [],
  anim,
  className,
  onSquareClick,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<OrthoBoardEngine | null>(null);
  const clickRef = useRef(onSquareClick);
  clickRef.current = onSquareClick;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new OrthoBoardEngine(el, themeId, pieceSetId, {
      onSquareClick: (sq) => clickRef.current(sq),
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
        aria-label="Fixed Isometric 3D Chess Board"
      />
    </div>
  );
};
