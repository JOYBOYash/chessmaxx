import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Square } from 'chess.js';
import {
  BRAWL_BOT_LEVELS,
  BRAWL_CHAMPIONS,
  BRAWL_FORMATS,
  applyEnemyBrawlTurn,
  applyPlayerBrawlMove,
  createBrawlState,
  getBestScoreFor,
  getPlayerLegalMoves,
  loadBrawlRecords,
  saveBrawlRecord,
  type BrawlBotLevel,
  type BrawlChampion,
  type BrawlDifficulty,
  type BrawlFormat,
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

export interface BrawlRunEndInfo {
  outcome: 'defeat' | 'victory';
  subtitle: string;
  score: number;
  captures: number;
  wave: number;
  bestScore: number;
  isNewBest: boolean;
}

interface BrawlViewProps {
  showPaths: boolean;
  onOpenSettings: () => void;
  onExitToMenu: () => void;
  onPlayingChange?: (playing: boolean) => void;
  onRunEnd: (info: BrawlRunEndInfo) => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface FloatPop {
  id: number;
  square: Square;
  text: string;
  kind: 'gain' | 'loss';
}

interface WaveToast {
  id: number;
  wave: number;
  healed: boolean;
  bonus: number;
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

function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.ceil(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const HeartIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg
    viewBox="0 0 24 24"
    className={`brawl-heart-svg${filled ? ' heart-full' : ' heart-empty'}`}
    aria-hidden="true"
  >
    <path
      d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
      fill="currentColor"
    />
  </svg>
);

export const BrawlView: React.FC<BrawlViewProps> = ({
  showPaths,
  onOpenSettings,
  onExitToMenu,
  onPlayingChange,
  onRunEnd,
}) => {
  const [phase, setPhase] = useState<'setup' | 'playing'>('setup');
  const [setupStep, setSetupStep] = useState<'settings' | 'piece'>('settings');
  const [selectedFormat, setSelectedFormat] = useState<BrawlFormat>('survival');
  const [selectedDiff, setSelectedDiff] = useState<BrawlDifficulty>('normal');
  const [selectedBotLevel, setSelectedBotLevel] = useState<BrawlBotLevel>('medium');
  const [selectedChampion, setSelectedChampion] = useState<BrawlChampion>('q');
  const [records, setRecords] = useState<BrawlRecords>(() => loadBrawlRecords());
  const [state, setState] = useState<BrawlState>(() =>
    createBrawlState('q', 'normal', 'survival', 'medium'),
  );
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [floatPop, setFloatPop] = useState<FloatPop | null>(null);
  const [waveToast, setWaveToast] = useState<WaveToast | null>(null);
  const [boardShake, setBoardShake] = useState(false);
  const [dragState, setDragState] = useState<BrawlDragState | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);
  const popSeqRef = useRef(0);
  const toastSeqRef = useRef(0);
  const enemyTimerRef = useRef<number | null>(null);
  const runEndedRef = useRef(false);
  const stateRef = useRef(state);
  const phaseRef = useRef(phase);
  stateRef.current = state;
  phaseRef.current = phase;

  // Report active playing state so App can guard against accidental reloads
  useEffect(() => {
    onPlayingChange?.(phase === 'playing' && state.phase !== 'game-over');
    return () => {
      onPlayingChange?.(false);
    };
  }, [phase, state.phase, onPlayingChange]);

  // Clean preview board during setup whenever champion/settings change
  useEffect(() => {
    if (phase === 'setup') {
      setState(createBrawlState(selectedChampion, selectedDiff, selectedFormat, selectedBotLevel));
    }
  }, [phase, selectedChampion, selectedDiff, selectedFormat, selectedBotLevel]);

  useEffect(() => {
    return () => {
      if (enemyTimerRef.current) window.clearTimeout(enemyTimerRef.current);
    };
  }, []);

  const finishRun = useCallback(
    (finalState: BrawlState, outcome: 'defeat' | 'victory', subtitle: string) => {
      if (runEndedRef.current) return;
      runEndedRef.current = true;
      if (enemyTimerRef.current) {
        window.clearTimeout(enemyTimerRef.current);
        enemyTimerRef.current = null;
      }

      const prevRecords = loadBrawlRecords();
      const prevBest = getBestScoreFor(
        prevRecords,
        finalState.format,
        finalState.difficulty,
        finalState.botLevel,
      );
      const updated = saveBrawlRecord(
        finalState.difficulty,
        finalState.score,
        finalState.format,
        finalState.botLevel,
      );
      const nextBest = getBestScoreFor(
        updated,
        finalState.format,
        finalState.difficulty,
        finalState.botLevel,
      );
      setRecords(updated);
      playGameOverSound(outcome === 'victory' ? 'victory' : 'defeat');
      setBoardShake(true);
      window.setTimeout(() => setBoardShake(false), 320);

      window.setTimeout(() => {
        onRunEnd({
          outcome,
          subtitle,
          score: finalState.score,
          captures: finalState.captures,
          wave: finalState.wave,
          bestScore: nextBest,
          isNewBest: finalState.score > prevBest && finalState.score > 0,
        });
      }, 420);
    },
    [onRunEnd],
  );

  // Countdown timer for timed formats (1 min / 3 min / 5 min)
  useEffect(() => {
    if (phase !== 'playing' || timeLeft === null || state.phase === 'game-over') return;
    if (timeLeft <= 0) {
      finishRun(stateRef.current, 'victory', "Time's Up!");
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timeLeft === null, timeLeft === 0, state.phase, finishRun]);

  const triggerPop = (square: Square, text: string, kind: 'gain' | 'loss') => {
    popSeqRef.current += 1;
    const id = popSeqRef.current;
    setFloatPop({ id, square, text, kind });
    window.setTimeout(() => {
      setFloatPop((prev) => (prev?.id === id ? null : prev));
    }, 900);
  };

  const triggerWaveToast = (wave: number, healed: boolean, bonus: number) => {
    toastSeqRef.current += 1;
    const id = toastSeqRef.current;
    setWaveToast({ id, wave, healed, bonus });
    window.setTimeout(() => {
      setWaveToast((prev) => (prev?.id === id ? null : prev));
    }, 1500);
  };

  const startRun = (
    champ = selectedChampion,
    diff = selectedDiff,
    format = selectedFormat,
    bot = selectedBotLevel,
  ) => {
    if (enemyTimerRef.current) window.clearTimeout(enemyTimerRef.current);
    runEndedRef.current = false;
    setSelectedSquare(null);
    setDragState(null);
    setFloatPop(null);
    setWaveToast(null);
    setBoardShake(false);
    const fmtMeta = BRAWL_FORMATS.find((f) => f.id === format)!;
    setTimeLeft(fmtMeta.durationSec);
    setState(createBrawlState(champ, diff, format, bot));
    setPhase('playing');
    playStartSound();
  };

  // Resign clears the run score completely without updating high score records!
  const handleResignRun = () => {
    if (enemyTimerRef.current) {
      window.clearTimeout(enemyTimerRef.current);
      enemyTimerRef.current = null;
    }
    runEndedRef.current = true;
    setDragState(null);
    setSelectedSquare(null);
    setFloatPop(null);
    setWaveToast(null);
    setTimeLeft(null);
    setState((curr) => ({
      ...createBrawlState(curr.champion, curr.difficulty, curr.format, curr.botLevel),
      score: 0,
      captures: 0,
      combo: 0,
      wave: 1,
    }));
    setPhase('setup');
    setSetupStep('settings');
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

  const performPlayerMove = useCallback(
    (sq: Square) => {
      const currState = stateRef.current;
      if (phaseRef.current !== 'playing' || currState.phase !== 'player' || runEndedRef.current) {
        return false;
      }
      const legal = getPlayerLegalMoves(currState);
      if (!legal.includes(sq)) return false;

      const next = applyPlayerBrawlMove(currState, sq);
      setSelectedSquare(null);
      setState(next);

      if (next.lastEvent?.type === 'wave-clear') {
        playGameOverSound('victory');
        triggerWaveToast(
          next.lastEvent.wave ?? next.wave,
          Boolean(next.lastEvent.healed),
          next.lastEvent.pointsDelta ?? 0,
        );
        return true;
      }

      if (next.lastEvent?.type === 'capture') {
        playCaptureSound();
        if (next.lastEvent.pointsDelta) {
          triggerPop(sq, `+${next.lastEvent.pointsDelta}`, 'gain');
        }
      } else {
        playMoveSound();
      }

      // Trigger enemy tactical response beat
      if (enemyTimerRef.current) window.clearTimeout(enemyTimerRef.current);
      enemyTimerRef.current = window.setTimeout(() => {
        if (runEndedRef.current) return;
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
            const label =
              after.difficulty === 'chad'
                ? 'Chad Brawl KO'
                : 'Out of Hearts';
            finishRun(after, 'defeat', label);
          } else if (after.lastEnemyTo) {
            playMoveSound();
          }
          return after;
        });
      }, 260);

      return true;
    },
    [finishRun],
  );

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
  const formatMeta = BRAWL_FORMATS.find((f) => f.id === selectedFormat)!;
  const botMeta = BRAWL_BOT_LEVELS.find((b) => b.id === selectedBotLevel)!;
  const liveFormatMeta = BRAWL_FORMATS.find((f) => f.id === state.format)!;
  const liveBotMeta = BRAWL_BOT_LEVELS.find((b) => b.id === state.botLevel)!;
  const setupBest = getBestScoreFor(records, selectedFormat, selectedDiff, selectedBotLevel);
  const currentBest = getBestScoreFor(records, state.format, state.difficulty, state.botLevel);
  const isTimerLow = timeLeft !== null && timeLeft <= 10;

  return (
    <div className="app-stage stage-playing brawl-stage">
      {/* Brawl Chessboard */}
      <section className="board-column" aria-label="Brawl board">
        <div
          className={`board-shell${boardShake ? ' stage-shake-soft' : ''}${dragState?.moved ? ' board-dragging' : ''}`}
        >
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
                      phase === 'playing' && state.phase === 'player' && isPlayer
                        ? 'square-draggable'
                        : '',
                      isLegal ? 'square-target' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    role="gridcell"
                    onPointerDown={(e) => handleSquarePointerDown(e, sq)}
                  >
                    {colIdx === 0 && (
                      <span
                        className={`coord coord-rank ${isLight ? 'coord-on-light' : 'coord-on-dark'}`}
                      >
                        {rank}
                      </span>
                    )}
                    {rowIdx === 7 && (
                      <span
                        className={`coord coord-file ${isLight ? 'coord-on-light' : 'coord-on-dark'}`}
                      >
                        {file}
                      </span>
                    )}

                    {showActivePaths && isLegal && !enemy && <span className="move-dot" />}
                    {showActivePaths && isLegal && Boolean(enemy) && (
                      <span className="capture-ring" />
                    )}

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

            {/* Wave-clear toast right over the board */}
            {waveToast && (
              <div key={waveToast.id} className="brawl-wave-toast" role="status">
                <span className="wave-toast-title">WAVE {waveToast.wave}!</span>
                <span className="wave-toast-sub">
                  +{waveToast.bonus} pts{waveToast.healed ? ' · +1 Heart' : ''}
                </span>
              </div>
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

      {/* Side Panel: 2-Step Setup OR Live Brawl HUD */}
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
          </div>

          {phase === 'setup' && setupStep === 'settings' ? (
            <div className="brawl-setup-body">
              <div className="brawl-section">
                <div className="brawl-section-label">Format</div>
                <div className="brawl-format-grid">
                  {BRAWL_FORMATS.map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      className={`brawl-format-btn${selectedFormat === fmt.id ? ' format-active' : ''}`}
                      onClick={() => setSelectedFormat(fmt.id)}
                    >
                      <span className="format-title">{fmt.label}</span>
                      <span className="format-sub">{fmt.sub}</span>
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
                    <span className="diff-sub">
                      {selectedFormat === 'survival' ? '3 hearts' : 'Lose pts'}
                    </span>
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

              <div className="brawl-section">
                <div className="brawl-section-label">Bot Level</div>
                <div className="brawl-bot-row">
                  {BRAWL_BOT_LEVELS.map((bot) => (
                    <button
                      key={bot.id}
                      type="button"
                      className={`brawl-bot-btn${selectedBotLevel === bot.id ? ' bot-active' : ''}`}
                      onClick={() => setSelectedBotLevel(bot.id)}
                    >
                      {bot.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="brawl-best-bar">
                <TrophyIcon className="brawl-best-icon" />
                <span className="brawl-best-label">Best</span>
                <span className="brawl-best-val">{setupBest}</span>
              </div>

              <div className="brawl-setup-actions">
                <button
                  type="button"
                  className="btn-brawl brawl-start-btn"
                  onClick={() => setSetupStep('piece')}
                >
                  Pick Piece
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
          ) : phase === 'setup' && setupStep === 'piece' ? (
            <div className="brawl-setup-body">
              <div className="brawl-summary-chip">
                {formatMeta.label} · {botMeta.label} · {selectedDiff === 'chad' ? 'Chad' : 'Normal'}
              </div>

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

              <div className="brawl-best-bar">
                <TrophyIcon className="brawl-best-icon" />
                <span className="brawl-best-label">Best</span>
                <span className="brawl-best-val">{setupBest}</span>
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
                  onClick={() => setSetupStep('settings')}
                >
                  Back
                </button>
              </div>
            </div>
          ) : (
            <div className="brawl-live-body">
              {/* Live Timer (1m / 3m / 5m) OR Hearts Bar (Survival / Chad) */}
              {timeLeft !== null ? (
                <div className={`brawl-clock-card${isTimerLow ? ' clock-low' : ''}`}>
                  <span className="clock-label">{liveFormatMeta.label}</span>
                  <span className="clock-value">{formatClock(timeLeft)}</span>
                </div>
              ) : (
                <div className="brawl-hearts-card" aria-label={`Hearts: ${state.hearts} of ${state.maxHearts}`}>
                  <span className="clock-label">
                    {state.difficulty === 'chad' ? 'One Life' : 'Hearts'}
                  </span>
                  <div className="brawl-hearts-row">
                    {Array.from({ length: state.maxHearts }).map((_, idx) => (
                      <HeartIcon key={idx} filled={idx < state.hearts} />
                    ))}
                  </div>
                </div>
              )}

              <div className={`brawl-score-card${state.difficulty === 'chad' ? ' card-chad' : ''}`}>
                <div className="brawl-score-top">
                  <span className="brawl-score-label">Score</span>
                  <span className={`brawl-diff-pill pill-${state.difficulty}`}>
                    {liveBotMeta.label.toUpperCase()} · {state.difficulty === 'chad' ? 'CHAD' : 'NORMAL'}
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
                      {state.format === 'survival'
                        ? `${state.enemies.length} left`
                        : `${liveFormatMeta.label} run`}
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
                    message: 'This clears your current score.',
                    confirmLabel: 'Restart',
                    variant: 'green',
                  }}
                  onAction={() => startRun()}
                >
                  New
                </ActionButton>
                <ActionButton
                  className="btn-secondary btn-resign-solid"
                  confirm={{
                    title: 'Resign run?',
                    message: 'Your score will be cleared.',
                    confirmLabel: 'Resign',
                    variant: 'red',
                  }}
                  onAction={handleResignRun}
                >
                  Resign
                </ActionButton>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
