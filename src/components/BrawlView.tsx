import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Square } from 'chess.js';
import {
  BRAWL_CHAMPIONS,
  applyEnemyBrawlTurn,
  applyPlayerBrawlMove,
  createBrawlState,
  getPlayerLegalMoves,
  loadBrawlRecords,
  saveBrawlRecord,
  type BrawlChampion,
  type BrawlDifficulty,
  type BrawlRecords,
  type BrawlState,
} from '../utils/brawlEngine';
import {
  playCaptureSound,
  playGameOverSound,
  playMoveSound,
  playStartSound,
} from '../sound';
import { ActionButton } from './ActionButton';
import { ChessPiece } from './ChessPiece';
import { TrophyIcon } from './StatIcons';

interface BrawlViewProps {
  showPaths: boolean;
  onOpenSettings: () => void;
  onExitToMenu: () => void;
  onPlayingChange?: (playing: boolean) => void;
  onChadDefeat: (info: {
    score: number;
    captures: number;
    wave: number;
    bestScore: number;
    isNewBest: boolean;
  }) => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface FloatPop {
  id: number;
  square: Square;
  text: string;
  kind: 'gain' | 'loss';
}

interface BrawlDragState {
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
  squareSize: number;
  hoverSquare: Square | null;
}

export const BrawlView: React.FC<BrawlViewProps> = ({
  showPaths,
  onOpenSettings,
  onExitToMenu,
  onPlayingChange,
  onChadDefeat,
}) => {
  const [phase, setPhase] = useState<'setup' | 'playing'>('setup');
  const [selectedChampion, setSelectedChampion] = useState<BrawlChampion>('q');
  const [selectedDiff, setSelectedDiff] = useState<BrawlDifficulty>('normal');
  const [records, setRecords] = useState<BrawlRecords>(() => loadBrawlRecords());
  const [state, setState] = useState<BrawlState>(() => createBrawlState('q', 'normal'));
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [floatPop, setFloatPop] = useState<FloatPop | null>(null);
  const [boardShake, setBoardShake] = useState(false);
  const [dragState, setDragState] = useState<BrawlDragState | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const popSeqRef = useRef(0);
  const enemyTimerRef = useRef<number | null>(null);
  const defeatFiredRef = useRef(false);
  const stateRef = useRef(state);
  const phaseRef = useRef(phase);
  const recordsRef = useRef(records);
  stateRef.current = state;
  phaseRef.current = phase;
  recordsRef.current = records;

  // Report active playing state so App can guard against accidental reloads
  useEffect(() => {
    onPlayingChange?.(phase === 'playing' && state.phase !== 'game-over');
    return () => {
      onPlayingChange?.(false);
    };
  }, [phase, state.phase, onPlayingChange]);

  // Clean preview board during setup whenever champion or difficulty changes
  useEffect(() => {
    if (phase === 'setup') {
      setState(createBrawlState(selectedChampion, selectedDiff));
    }
  }, [phase, selectedChampion, selectedDiff]);

  useEffect(() => {
    return () => {
      if (enemyTimerRef.current) window.clearTimeout(enemyTimerRef.current);
    };
  }, []);

  const triggerPop = (square: Square, text: string, kind: 'gain' | 'loss') => {
    popSeqRef.current += 1;
    const id = popSeqRef.current;
    setFloatPop({ id, square, text, kind });
    window.setTimeout(() => {
      setFloatPop((prev) => (prev?.id === id ? null : prev));
    }, 900);
  };

  const startRun = (champ = selectedChampion, diff = selectedDiff) => {
    if (enemyTimerRef.current) window.clearTimeout(enemyTimerRef.current);
    defeatFiredRef.current = false;
    setSelectedSquare(null);
    setDragState(null);
    setFloatPop(null);
    setBoardShake(false);
    setState(createBrawlState(champ, diff));
    setPhase('playing');
    playStartSound();
  };

  const getSquareFromPoint = (clientX: number, clientY: number): Square | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    const col = Math.floor((x / rect.width) * 8);
    const row = Math.floor((y / rect.height) * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    return `${FILES[col]}${RANKS[row]}` as Square;
  };

  const performPlayerMove = useCallback((sq: Square) => {
    const currState = stateRef.current;
    if (phaseRef.current !== 'playing' || currState.phase !== 'player') return false;
    const legal = getPlayerLegalMoves(currState);
    if (!legal.includes(sq)) return false;

    const next = applyPlayerBrawlMove(currState, sq);
    setSelectedSquare(null);
    setState(next);

    // Save high score live on Normal mode too so progress is never lost
    const currRecords = recordsRef.current;
    if (next.score > (next.difficulty === 'normal' ? currRecords.bestNormal : currRecords.bestChad)) {
      setRecords(saveBrawlRecord(next.difficulty, next.score));
    }

    if (next.lastEvent?.type === 'capture') {
      playCaptureSound();
      if (next.lastEvent.pointsDelta) {
        triggerPop(sq, `+${next.lastEvent.pointsDelta}`, 'gain');
      }
    } else {
      playMoveSound();
    }

    // Trigger enemy response beat
    if (enemyTimerRef.current) window.clearTimeout(enemyTimerRef.current);
    enemyTimerRef.current = window.setTimeout(() => {
      setState((curr) => {
        if (curr.phase !== 'enemy') return curr;
        const after = applyEnemyBrawlTurn(curr);
        if (after.lastEvent?.type === 'hit') {
          playCaptureSound();
          setBoardShake(true);
          window.setTimeout(() => setBoardShake(false), 320);
          if (after.lastEvent.atSquare && after.lastEvent.pointsDelta) {
            triggerPop(after.lastEvent.atSquare, `${after.lastEvent.pointsDelta}`, 'loss');
          }
        } else if (after.lastEvent?.type === 'game-over') {
          if (!defeatFiredRef.current) {
            defeatFiredRef.current = true;
            const prevBest = loadBrawlRecords().bestChad;
            const updated = saveBrawlRecord('chad', after.score);
            setRecords(updated);
            playGameOverSound('defeat');
            setBoardShake(true);
            window.setTimeout(() => {
              onChadDefeat({
                score: after.score,
                captures: after.captures,
                wave: after.wave,
                bestScore: updated.bestChad,
                isNewBest: after.score > prevBest && after.score > 0,
              });
            }, 460);
          }
        } else if (after.lastEnemyTo) {
          playMoveSound();
        }
        return after;
      });
    }, 260);

    return true;
  }, [onChadDefeat]);

  const handleSquarePointerDown = (e: React.PointerEvent, sq: Square) => {
    if (phase !== 'playing' || state.phase !== 'player') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    if (sq === state.playerSquare) {
      e.preventDefault();
      const rect = boardRef.current?.getBoundingClientRect();
      const squareSize = rect ? rect.width / 8 : 72;
      setSelectedSquare(sq);
      setDragState({
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        moved: false,
        squareSize,
        hoverSquare: sq,
      });
      return;
    }

    // Allow instant click-to-move directly to any legal square
    if (!performPlayerMove(sq)) {
      setSelectedSquare(null);
    }
  };

  useEffect(() => {
    if (!dragState) return;

    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const moved = dragState.moved || Math.hypot(dx, dy) > 4;
      const hoverSquare = getSquareFromPoint(e.clientX, e.clientY);
      setDragState((prev) =>
        prev ? { ...prev, x: e.clientX, y: e.clientY, moved, hoverSquare } : null,
      );
    };

    const onUp = (e: PointerEvent) => {
      const dropSq = getSquareFromPoint(e.clientX, e.clientY);
      const wasMoved =
        dragState.moved ||
        Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 4;
      setDragState(null);
      if (wasMoved && dropSq && dropSq !== stateRef.current.playerSquare) {
        const ok = performPlayerMove(dropSq);
        if (!ok) setSelectedSquare(null);
      } else if (!wasMoved) {
        // Keep champion selected on tap/click so legal paths stay clearly visible
        setSelectedSquare(stateRef.current.playerSquare);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragState, performPlayerMove]);

  const enemyMap = useMemo(() => {
    const map = new Map<
      Square,
      { id: number; type: BrawlState['enemies'][number]['type']; isNew: boolean; moved: boolean }
    >();
    for (const e of state.enemies) {
      map.set(e.square, {
        id: e.id,
        type: e.type,
        isNew: e.spawnedAtTurn === state.turn,
        moved: state.lastEnemyTo === e.square,
      });
    }
    return map;
  }, [state.enemies, state.turn, state.lastEnemyTo]);

  const legalSet = useMemo(() => {
    if (phase !== 'playing' || state.phase !== 'player') return new Set<Square>();
    return new Set<Square>(getPlayerLegalMoves(state));
  }, [phase, state]);

  const showActivePaths =
    showPaths &&
    phase === 'playing' &&
    state.phase === 'player' &&
    (selectedSquare === state.playerSquare || Boolean(dragState?.moved));

  const champMeta = BRAWL_CHAMPIONS.find((c) => c.type === state.champion)!;
  const currentBest = state.difficulty === 'normal' ? records.bestNormal : records.bestChad;

  return (
    <div className="app-stage stage-playing brawl-stage">
      {/* Brawl Chessboard */}
      <section className="board-column" aria-label="Brawl board">
        <div className={`board-shell${boardShake ? ' stage-shake-soft' : ''}${dragState?.moved ? ' board-dragging' : ''}`}>
          <div ref={boardRef} className="board-grid" role="grid" aria-label="Brawl chess board">
            {RANKS.map((rank, rowIdx) =>
              FILES.map((file, colIdx) => {
                const sq = `${file}${rank}` as Square;
                const fileIdx = file.charCodeAt(0) - 97;
                const isLight = (fileIdx + Number(rank)) % 2 === 0;
                const isPlayer = state.playerSquare === sq;
                const enemy = enemyMap.get(sq);
                const isLegal = legalSet.has(sq);
                const isSelected = phase === 'playing' && selectedSquare === sq && isPlayer;
                const isDragHover = Boolean(
                  dragState?.moved && dragState.hoverSquare === sq && isLegal,
                );
                const isLastMove =
                  state.lastEnemyTo === sq ||
                  state.lastEnemyFrom === sq ||
                  state.lastPlayerFrom === sq;
                const hasPop = floatPop?.square === sq;
                const isDraggingPlayer = Boolean(isPlayer && dragState?.moved);

                return (
                  <div
                    key={sq}
                    className={[
                      'square',
                      isLight ? 'square-light' : 'square-dark',
                      isLastMove ? 'square-last-move' : '',
                      isSelected ? 'square-selected' : '',
                      isDragHover ? 'square-drag-hover' : '',
                      phase === 'playing' && state.phase === 'player' && isPlayer ? 'square-draggable' : '',
                      isLegal ? 'square-target' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    role="gridcell"
                    onPointerDown={(e) => handleSquarePointerDown(e, sq)}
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

                    {showActivePaths && isLegal && !enemy && <span className="move-dot" />}
                    {showActivePaths && isLegal && Boolean(enemy) && <span className="capture-ring" />}

                    {isPlayer && (
                      <div
                        key={`p-${state.champion}-${state.playerSquare}-${state.turn}`}
                        className={[
                          'piece-wrap',
                          'brawl-champion-wrap',
                          isDraggingPlayer ? 'piece-ghost' : 'brawl-piece-pop',
                        ].join(' ')}
                      >
                        <ChessPiece type={state.champion} color="w" className="piece-svg" />
                      </div>
                    )}

                    {!isPlayer && enemy && (
                      <div
                        key={`e-${enemy.id}-${enemy.isNew ? 'new' : state.turn}`}
                        className={[
                          'piece-wrap',
                          enemy.isNew ? 'brawl-enemy-spawn' : '',
                          enemy.moved ? 'brawl-piece-pop' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <ChessPiece type={enemy.type} color="b" className="piece-svg" />
                      </div>
                    )}

                    {hasPop && floatPop && (
                      <span
                        key={floatPop.id}
                        className={`brawl-float-pop ${floatPop.kind === 'gain' ? 'pop-gain' : 'pop-loss'}`}
                      >
                        {floatPop.text}
                      </span>
                    )}
                  </div>
                );
              }),
            )}
          </div>
        </div>

        {/* Floating dragged champion piece */}
        {dragState && dragState.moved && (
          <div
            className="drag-floating-piece"
            style={{
              width: dragState.squareSize * 1.12,
              height: dragState.squareSize * 1.12,
              transform: `translate3d(${dragState.x}px, ${dragState.y}px, 0) translate(-50%, -50%)`,
            }}
          >
            <ChessPiece type={state.champion} color="w" className="piece-svg" />
          </div>
        )}
      </section>

      {/* Side Panel: Setup OR Live Brawl HUD */}
      <aside className="side-column">
        <div className="play-panel">
          <div className="panel-header">
            <div className="panel-brand">
              <span className="brawl-mode-badge">BRAWL</span>
            </div>

            <div className="header-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={onOpenSettings}
                aria-label="Open settings"
                title="Settings"
              >
                <svg viewBox="0 0 24 24" className="icon-svg" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </button>
            </div>
          </div>

          {phase === 'setup' ? (
            <div className="brawl-setup-body">
              <div className="brawl-section">
                <div className="brawl-section-label">Pick a Piece</div>
                <div className="brawl-champ-grid">
                  {BRAWL_CHAMPIONS.map((c) => (
                    <button
                      key={c.type}
                      type="button"
                      className={`brawl-champ-btn${selectedChampion === c.type ? ' champ-active' : ''}`}
                      onClick={() => setSelectedChampion(c.type)}
                    >
                      <ChessPiece type={c.type} color="w" className="brawl-champ-svg" />
                      <span className="brawl-champ-name">{c.name}</span>
                      {c.pointMult > 1 && (
                        <span className="brawl-mult-pip">{c.pointMult}×</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="brawl-section">
                <div className="brawl-section-label">Mode</div>
                <div className="brawl-diff-row">
                  <button
                    type="button"
                    className={`brawl-diff-btn diff-normal${selectedDiff === 'normal' ? ' diff-active' : ''}`}
                    onClick={() => setSelectedDiff('normal')}
                  >
                    <span className="diff-title">Normal</span>
                    <span className="diff-sub">Lose pts</span>
                  </button>
                  <button
                    type="button"
                    className={`brawl-diff-btn diff-chad${selectedDiff === 'chad' ? ' diff-active' : ''}`}
                    onClick={() => setSelectedDiff('chad')}
                  >
                    <span className="diff-title">Chad</span>
                    <span className="diff-sub">1 life · 1.5×</span>
                  </button>
                </div>
              </div>

              <div className="brawl-best-bar">
                <TrophyIcon className="brawl-best-icon" />
                <span className="brawl-best-label">Best</span>
                <span className="brawl-best-val">
                  {selectedDiff === 'normal' ? records.bestNormal : records.bestChad}
                </span>
              </div>

              <div className="brawl-setup-actions">
                <button
                  type="button"
                  className="btn-brawl brawl-start-btn"
                  data-no-click-sound="true"
                  onClick={() => startRun()}
                >
                  Start
                </button>

                <button
                  type="button"
                  className="btn-secondary brawl-back-btn"
                  onClick={onExitToMenu}
                >
                  Back
                </button>
              </div>
            </div>
          ) : (
            <div className="brawl-live-body">
              <div className={`brawl-score-card${state.difficulty === 'chad' ? ' card-chad' : ''}`}>
                <div className="brawl-score-top">
                  <span className="brawl-score-label">Score</span>
                  <span className={`brawl-diff-pill pill-${state.difficulty}`}>
                    {state.difficulty === 'chad' ? 'CHAD' : 'NORMAL'}
                  </span>
                </div>
                <div className="brawl-score-num">{state.score}</div>
                <div className="brawl-score-meta">
                  <span>Wave {state.wave}</span>
                  <span>·</span>
                  <span>{state.captures} KO</span>
                  {state.combo > 1 && (
                    <span className="brawl-combo-chip">×{state.combo}</span>
                  )}
                </div>
              </div>

              <div className="brawl-info-strip">
                <div className="brawl-champ-mini">
                  <ChessPiece type={state.champion} color="w" className="brawl-mini-svg" />
                  <div className="brawl-mini-copy">
                    <span className="brawl-mini-name">{champMeta.name}</span>
                    <span className="brawl-mini-sub">
                      {state.difficulty === 'chad' ? 'One life' : 'Respawns'}
                    </span>
                  </div>
                </div>
                <div className="brawl-live-best">
                  <TrophyIcon className="brawl-best-icon-sm" />
                  <span>{currentBest}</span>
                </div>
              </div>

              <div className="actions-row brawl-actions">
                <ActionButton
                  className="btn-secondary btn-reset"
                  confirm={{
                    title: 'Restart run?',
                    message: 'This resets your score.',
                    confirmLabel: 'Restart',
                    variant: 'green',
                  }}
                  onAction={() => setPhase('setup')}
                >
                  New Run
                </ActionButton>
                <ActionButton
                  className="btn-secondary btn-resign-solid"
                  confirm={{
                    title: 'Leave Brawl?',
                    message: 'Back to the main menu?',
                    confirmLabel: 'Leave',
                    variant: 'red',
                  }}
                  onAction={onExitToMenu}
                >
                  Leave
                </ActionButton>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
