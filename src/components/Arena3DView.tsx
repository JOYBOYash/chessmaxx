import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { ArenaEngine, type ArenaBoardPiece } from '../three/ArenaEngine';
import type { ArenaSkin } from '../three/pieceFactory';
import {
  playCaptureSound,
  playCastleSound,
  playCheckSound,
  playGameOverSound,
  playMoveSound,
  playPromoteSound,
  playStartSound,
  playUndoSound,
} from '../sound';
import { getGameStatus } from '../utils/gameHelpers';
import { ActionButton } from './ActionButton';

interface Arena3DViewProps {
  onOpenSettings: () => void;
  onExitToMenu: () => void;
  onPlayingChange?: (playing: boolean) => void;
}

const SKIN_OPTIONS: Array<{ id: ArenaSkin; label: string }> = [
  { id: 'studio', label: 'Studio' },
  { id: 'manga', label: 'Manga' },
  { id: 'anime', label: 'Anime' },
  { id: 'cartoon', label: 'Cartoon' },
];

function extractPieces(chess: Chess): ArenaBoardPiece[] {
  const out: ArenaBoardPiece[] = [];
  const b = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const cell = b[r][f];
      if (!cell) continue;
      out.push({ square: cell.square, type: cell.type, color: cell.color });
    }
  }
  return out;
}

export const Arena3DView: React.FC<Arena3DViewProps> = ({
  onOpenSettings,
  onExitToMenu,
  onPlayingChange,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ArenaEngine | null>(null);
  const chessRef = useRef<Chess>(new Chess());
  const selectedRef = useRef<Square | null>(null);
  const lastFromRef = useRef<Square | null>(null);
  const lastToRef = useRef<Square | null>(null);

  const [skin, setSkin] = useState<ArenaSkin>('studio');
  const [flipped, setFlipped] = useState(false);
  const [moveCount, setMoveCount] = useState(0);
  const [statusTick, setStatusTick] = useState(0);

  const status = getGameStatus(chessRef.current);

  useEffect(() => {
    onPlayingChange?.(moveCount > 0 && !status.isGameOver);
    return () => {
      onPlayingChange?.(false);
    };
  }, [moveCount, status.isGameOver, onPlayingChange]);

  const syncHighlights = useCallback((sq: Square | null) => {
    const engine = engineRef.current;
    if (!engine) return;
    selectedRef.current = sq;
    const chess = chessRef.current;
    const legal = sq
      ? chess.moves({ square: sq, verbose: true }).map((m) => ({
          sq: m.to,
          isCapture: Boolean(m.captured || m.flags.includes('e')),
        }))
      : [];
    const st = getGameStatus(chess);
    engine.setHighlights(
      sq,
      legal,
      lastFromRef.current,
      lastToRef.current,
      st.inCheck ? st.checkedSquare : null,
    );
  }, []);

  const handleSquareClick = useCallback(
    (sq: Square) => {
      const chess = chessRef.current;
      const engine = engineRef.current;
      if (!engine || chess.isGameOver()) return;

      const selected = selectedRef.current;
      if (selected && selected !== sq) {
        const legalMoves = chess.moves({ square: selected, verbose: true });
        const hit = legalMoves.find((m) => m.to === sq);
        if (hit) {
          const result = chess.move({
            from: selected,
            to: sq,
            promotion: hit.flags.includes('p') ? 'q' : undefined,
          });
          if (result) {
            lastFromRef.current = result.from;
            lastToRef.current = result.to;
            selectedRef.current = null;
            const nextStatus = getGameStatus(chess);
            const isCapture = Boolean(result.captured || result.flags.includes('e'));
            const isCastle = result.flags.includes('k') || result.flags.includes('q');
            const isPromo = Boolean(result.promotion);

            if (nextStatus.isGameOver) {
              playGameOverSound(nextStatus.isDraw ? 'draw' : 'victory');
            } else if (isPromo) {
              playPromoteSound();
            } else if (nextStatus.inCheck) {
              playCheckSound();
            } else if (isCastle) {
              playCastleSound();
            } else if (isCapture) {
              playCaptureSound();
            } else {
              playMoveSound();
            }

            engine.syncBoard(extractPieces(chess), {
              from: result.from,
              to: result.to,
              isCapture,
              capturedType: result.captured,
              capturedColor: result.color === 'w' ? 'b' : 'w',
              inCheck: nextStatus.inCheck,
              isCheckmate: nextStatus.isCheckmate,
              checkedSquare: nextStatus.checkedSquare,
            });
            engine.setHighlights(
              null,
              [],
              result.from,
              result.to,
              nextStatus.inCheck ? nextStatus.checkedSquare : null,
            );
            setMoveCount(chess.history().length);
            setStatusTick((n) => n + 1);
            return;
          }
        }
      }

      const piece = chess.get(sq);
      if (piece && piece.color === chess.turn()) {
        syncHighlights(selected === sq ? null : sq);
      } else {
        syncHighlights(null);
      }
    },
    [syncHighlights],
  );

  // Mount Three.js engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new ArenaEngine(el, 'studio', {
      onSquareClick: handleSquareClick,
    });
    engineRef.current = engine;
    engine.syncBoard(extractPieces(chessRef.current));
    playStartSound();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleSquareClick]);

  // Apply skin live without rebuilding the scene
  useEffect(() => {
    engineRef.current?.setSkin(skin);
  }, [skin]);

  const handleFlip = () => {
    setFlipped((prev) => {
      const next = !prev;
      engineRef.current?.setFlipped(next);
      return next;
    });
  };

  const handleResetCam = () => {
    engineRef.current?.resetCamera();
  };

  const handleUndo = () => {
    const chess = chessRef.current;
    const undone = chess.undo();
    if (!undone) return;
    playUndoSound();
    const hist = chess.history({ verbose: true });
    const prev = hist[hist.length - 1];
    lastFromRef.current = prev?.from ?? null;
    lastToRef.current = prev?.to ?? null;
    selectedRef.current = null;
    engineRef.current?.syncBoard(extractPieces(chess));
    syncHighlights(null);
    setMoveCount(hist.length);
    setStatusTick((n) => n + 1);
  };

  const handleNewGame = () => {
    chessRef.current.reset();
    lastFromRef.current = null;
    lastToRef.current = null;
    selectedRef.current = null;
    engineRef.current?.syncBoard(extractPieces(chessRef.current));
    engineRef.current?.resetCamera();
    syncHighlights(null);
    setMoveCount(0);
    setStatusTick((n) => n + 1);
    playStartSound();
  };

  // Re-evaluate derived status text when statusTick changes
  void statusTick;
  const statusPillText = status.isGameOver
    ? status.isDraw
      ? 'DRAW'
      : `${status.winner === 'w' ? 'WHITE' : 'BLACK'} WINS · CHECKMATE`
    : status.inCheck
      ? `${status.turn === 'w' ? 'WHITE' : 'BLACK'} IN CHECK!`
      : `${status.turn === 'w' ? 'WHITE' : 'BLACK'} TO MOVE`;

  return (
    <div className="arena-root">
      {/* Full-viewport 3D WebGL Canvas */}
      <div ref={mountRef} className="arena-canvas-mount" />

      {/* Top-left floating brand & live skin switcher */}
      <div className="arena-hud-top-left">
        <span className="arena-badge">3D ARENA</span>
        <div className="arena-skin-pills" role="radiogroup" aria-label="3D piece skin">
          {SKIN_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={skin === opt.id}
              className={`arena-skin-btn${skin === opt.id ? ' skin-active' : ''}`}
              onClick={() => setSkin(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top-right compact floating controls */}
      <div className="arena-hud-top-right">
        <button
          type="button"
          className="arena-ctrl-btn"
          onClick={handleResetCam}
          title="Reset camera"
          aria-label="Reset camera"
        >
          Cam
        </button>
        <button
          type="button"
          className="arena-ctrl-btn"
          onClick={handleFlip}
          title="Flip board"
          aria-label="Flip board"
        >
          Flip
        </button>
        <button
          type="button"
          className="arena-ctrl-btn"
          disabled={moveCount === 0}
          onClick={handleUndo}
          title="Undo move"
          aria-label="Undo move"
        >
          Undo
        </button>
        <ActionButton
          className="arena-ctrl-btn ctrl-green"
          confirm={{
            title: 'New game?',
            message: 'This resets the 3D board.',
            confirmLabel: 'Reset',
            variant: 'green',
          }}
          onAction={handleNewGame}
        >
          New
        </ActionButton>
        <ActionButton
          className="arena-ctrl-btn ctrl-red"
          confirm={
            moveCount > 0 && !status.isGameOver
              ? {
                  title: 'Leave 3D Arena?',
                  message: 'Back to the main menu?',
                  confirmLabel: 'Leave',
                  variant: 'red',
                }
              : undefined
          }
          onAction={onExitToMenu}
        >
          Back
        </ActionButton>
        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          aria-label="Open settings"
          title="Settings"
        >
          <svg
            viewBox="0 0 24 24"
            className="icon-svg"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>

      {/* Bottom status pill + subtle orbit hint */}
      <div className="arena-hud-bottom">
        <div
          className={[
            'arena-status-pill',
            status.isCheckmate ? 'pill-mate' : status.inCheck ? 'pill-check' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {statusPillText}
        </div>
        <div className="arena-hint-chip">Drag to orbit · Scroll to zoom · {flipped ? 'Black view' : 'White view'}</div>
      </div>
    </div>
  );
};
