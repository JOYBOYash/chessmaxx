import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { ChessBoard, type LastMoveInfo } from './components/ChessBoard';
import { ChessPiece } from './components/ChessPiece';
import { FallenPile } from './components/FallenPile';
import {
  ScreenFX,
  resolveMoveEffectKey,
  type ScreenFXTrigger,
} from './components/ScreenFX';
import { EndScreen, type EndPhase } from './components/EndScreen';
import { ActionButton } from './components/ActionButton';
import { CornerStreakBadge } from './components/CornerStreakBadge';
import { SettingsModal } from './components/SettingsModal';
import { GameLogsModal } from './components/GameLogsModal';
import { resolveActiveSeason } from './config/seasons';
import type { EndReason } from './utils/endQuotes';
import {
  loadFxConfig,
  saveFxConfig,
  type EndEffectKey,
  type FxConfig,
  type MoveEffectKey,
} from './utils/fxConfig';
import { computeCaptured, getGameStatus } from './utils/gameHelpers';
import { evaluatePlayedMove, type HintMoveOption, type MoveEvaluation } from './utils/moveEvaluator';
import {
  evaluateMoveWithStockfish,
  stockfishEngine,
} from './utils/stockfishEngine';
import { loadPrefs, savePrefs, type GamePrefs } from './utils/prefs';
import {
  appendGameLog,
  clearGameLogs,
  loadGameLogs,
  type GameLogEntry,
} from './utils/gameLogs';
import {
  loadStreaks,
  recordMatchResult,
  type StreakStats,
} from './utils/streaks';
import {
  playCaptureSound,
  playCastleSound,
  playCheckSound,
  playGameOverSound,
  playGradeStinger,
  playMoveSound,
  playPromoteSound,
  playStartSound,
  playUndoSound,
  setSoundMuted,
} from './sound';

type GameMode = 'solo' | 'vs-player';

interface EndScreenState {
  phase: EndPhase;
  reason: EndReason;
  movesCount: number;
  subtitle?: string;
  whiteScore: number;
  blackScore: number;
  isPreview?: boolean;
}

/**
 * Playful fainted-eyes `xx` + tiny wavy mouth mark for the "Chess Maxx" wordmark.
 */
const FaintedXX = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 58 40"
    className={className}
    aria-label="xx"
    role="img"
  >
    {/* Left dizzy/fainted x eye (slightly lower, angled inward) */}
    <g transform="rotate(-11 16 17)" stroke="currentColor" strokeWidth="6.4" strokeLinecap="round">
      <line x1="8" y1="9" x2="24" y2="25" />
      <line x1="24" y1="9" x2="8" y2="25" />
    </g>
    {/* Right dizzy/fainted x eye (slightly lifted, angled playfully) */}
    <g transform="rotate(10 42 13)" stroke="currentColor" strokeWidth="6.4" strokeLinecap="round">
      <line x1="34" y1="5" x2="50" y2="21" />
      <line x1="50" y1="5" x2="34" y2="21" />
    </g>
    {/* Tiny fainted wavy mouth right underneath */}
    <path
      d="M21 33 Q25 29.5 29 33 T37 33"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
  </svg>
);

export default function App() {
  const chessRef = useRef<Chess>(new Chess());
  const animSeqRef = useRef(0);
  const fxSeqRef = useRef(0);
  const [, forceUpdate] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [gameMode, setGameMode] = useState<GameMode>('solo');
  const [showVsNotice, setShowVsNotice] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [lastMove, setLastMove] = useState<LastMoveInfo | null>(null);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [moveEvals, setMoveEvals] = useState<MoveEvaluation[]>([]);
  const [screenFX, setScreenFX] = useState<ScreenFXTrigger | null>(null);
  const [stageShake, setStageShake] = useState<'none' | 'soft' | 'heavy'>('none');
  const [engineReady, setEngineReady] = useState(false);
  const [prefs, setPrefs] = useState<GamePrefs>(() => loadPrefs());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);
  const [fxConfig, setFxConfig] = useState<FxConfig>(() => loadFxConfig());
  const [previewFxOverride, setPreviewFxOverride] = useState<FxConfig | null>(null);
  const [activeShakeScale, setActiveShakeScale] = useState(1);
  const [gameLogs, setGameLogs] = useState<GameLogEntry[]>(() => loadGameLogs());
  const [streaks, setStreaks] = useState<StreakStats>(() => loadStreaks());
  const [activeEnd, setActiveEnd] = useState<EndScreenState | null>(null);
  const [endClosing, setEndClosing] = useState(false);
  const [guidanceOn, setGuidanceOn] = useState(false);
  const [hintMoves, setHintMoves] = useState<HintMoveOption[]>([]);
  const hintFenRef = useRef<string>('');
  const loggedGameRef = useRef(false);
  const [nudgePlay, setNudgePlay] = useState(false);
  const movesEndRef = useRef<HTMLDivElement>(null);
  const fxClearTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const endStartTimerRef = useRef<number | null>(null);
  const endCloseTimerRef = useRef<number | null>(null);
  const season = useMemo(() => resolveActiveSeason(), []);

  // Sync persisted Sound preference into the audio engine
  useEffect(() => {
    setSoundMuted(!prefs.soundEnabled);
  }, [prefs.soundEnabled]);

  // Initialize free open-source Stockfish WASM worker (falls back cleanly if unavailable)
  useEffect(() => {
    stockfishEngine.configure('/stockfish-19-lite-single.js');
    const check = window.setInterval(() => {
      if (stockfishEngine.isAvailable()) {
        setEngineReady(true);
        window.clearInterval(check);
      }
    }, 500);
    const stopCheck = window.setTimeout(() => window.clearInterval(check), 12000);
    return () => {
      window.clearInterval(check);
      window.clearTimeout(stopCheck);
    };
  }, []);

  const handleFxConfigChange = (next: FxConfig) => {
    setFxConfig(next);
    saveFxConfig(next);
  };

  const triggerFX = useCallback(
    (payload: Omit<ScreenFXTrigger, 'key'>, forceConfig?: FxConfig) => {
      if (!forceConfig && !prefs.specialEffects) {
        setScreenFX(null);
        setStageShake('none');
        return;
      }
      const cfgSource = forceConfig ?? fxConfig;
      const moveKey = resolveMoveEffectKey(payload);
      const moveCfg = moveKey ? cfgSource.moves[moveKey] : null;
      const shakeVal = moveCfg ? moveCfg.shakeScale : 0.8;
      const durScale = moveCfg ? moveCfg.durationScale : 1;

      setPreviewFxOverride(forceConfig ?? null);
      setActiveShakeScale(shakeVal);

      fxSeqRef.current += 1;
      const key = fxSeqRef.current;
      setScreenFX({ ...payload, key });

      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      if (shakeVal > 0 && (payload.grade === 'blunder' || payload.isCheckmate)) {
        setStageShake('none');
        requestAnimationFrame(() => setStageShake('heavy'));
        shakeTimerRef.current = window.setTimeout(() => setStageShake('none'), 520);
      } else if (shakeVal > 0 && (payload.grade === 'miss' || payload.isCheck || payload.isCapture)) {
        setStageShake('none');
        requestAnimationFrame(() => setStageShake('soft'));
        shakeTimerRef.current = window.setTimeout(() => setStageShake('none'), 280);
      } else {
        setStageShake('none');
      }

      if (fxClearTimerRef.current) window.clearTimeout(fxClearTimerRef.current);
      fxClearTimerRef.current = window.setTimeout(() => {
        setScreenFX((prev) => (prev?.key === key ? null : prev));
        setPreviewFxOverride(null);
      }, Math.round(1750 * durScale));
    },
    [prefs.specialEffects, fxConfig],
  );

  const handleSavePrefsAndFx = (nextPrefs: GamePrefs, nextFx: FxConfig) => {
    setPrefs(nextPrefs);
    savePrefs(nextPrefs);
    setSoundMuted(!nextPrefs.soundEnabled);
    setFxConfig(nextFx);
    saveFxConfig(nextFx);
    if (!nextPrefs.specialEffects) {
      setScreenFX(null);
      setStageShake('none');
    }
  };

  const handlePreviewMoveFromSettings = (key: MoveEffectKey, draftFx: FxConfig) => {
    if (key === 'checkmate') triggerFX({ isCheckmate: true }, draftFx);
    else if (key === 'check') triggerFX({ isCheck: true }, draftFx);
    else triggerFX({ grade: key }, draftFx);
  };

  const rerender = () => forceUpdate((n) => n + 1);

  const board = chessRef.current.board();
  const status = getGameStatus(chessRef.current);
  const captured = computeCaptured(chessRef.current);

  const moveRows = useMemo(() => {
    const rows: {
      num: number;
      white: string;
      whiteEval?: MoveEvaluation;
      black?: string;
      blackEval?: MoveEvaluation;
    }[] = [];
    for (let i = 0; i < moveHistory.length; i += 2) {
      rows.push({
        num: i / 2 + 1,
        white: moveHistory[i],
        whiteEval: moveEvals[i],
        black: moveHistory[i + 1],
        blackEval: moveEvals[i + 1],
      });
    }
    return rows;
  }, [moveHistory, moveEvals]);

  useEffect(() => {
    movesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [moveHistory.length]);

  const clearEndTimers = useCallback(() => {
    if (endStartTimerRef.current) {
      window.clearTimeout(endStartTimerRef.current);
      endStartTimerRef.current = null;
    }
    if (endCloseTimerRef.current) {
      window.clearTimeout(endCloseTimerRef.current);
      endCloseTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearEndTimers();
      if (fxClearTimerRef.current) window.clearTimeout(fxClearTimerRef.current);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    };
  }, [clearEndTimers]);

  const resetBoardState = useCallback(() => {
    clearEndTimers();
    chessRef.current.reset();
    animSeqRef.current = 0;
    loggedGameRef.current = false;
    setLastMove(null);
    setMoveHistory([]);
    setMoveEvals([]);
    setHintMoves([]);
    setScreenFX(null);
    setStageShake('none');
    setActiveEnd(null);
    setEndClosing(false);
    setFlipped(false);
  }, [clearEndTimers]);

  const returnToMenu = useCallback(() => {
    resetBoardState();
    setHasStarted(false);
    setShowVsNotice(false);
    setGuidanceOn(false);
    setGameMode('solo');
    rerender();
  }, [resetBoardState]);

  const handleContinueEndScreen = useCallback(() => {
    if (!activeEnd || endClosing) return;
    setEndClosing(true);
    if (endCloseTimerRef.current) window.clearTimeout(endCloseTimerRef.current);
    const wasPreview = Boolean(activeEnd.isPreview);
    const transitionMs = fxConfig.ends[activeEnd.phase].transitionMs;
    endCloseTimerRef.current = window.setTimeout(() => {
      setEndClosing(false);
      setActiveEnd(null);
      if (!wasPreview) {
        returnToMenu();
      }
    }, transitionMs);
  }, [activeEnd, endClosing, fxConfig.ends, returnToMenu]);

  const handlePreviewEndFromSettings = useCallback(
    (phase: EndEffectKey, draftFx: FxConfig) => {
      clearEndTimers();
      setFxConfig(draftFx);
      saveFxConfig(draftFx);
      setSettingsOpen(false);
      setEndClosing(false);
      setScreenFX(null);
      setActiveEnd({
        phase,
        reason: 'preview',
        movesCount: Math.max(8, Math.ceil(moveHistory.length / 2)),
        whiteScore: Math.max(captured.whiteScore, 14),
        blackScore: Math.max(captured.blackScore, 9),
        isPreview: true,
      });
    },
    [clearEndTimers, captured.whiteScore, captured.blackScore, moveHistory.length],
  );

  const handlePlaySolo = () => {
    playStartSound();
    if (status.isGameOver) {
      resetBoardState();
    }
    setGameMode('solo');
    setShowVsNotice(false);
    setHasStarted(true);
    setNudgePlay(false);
    rerender();
  };

  const handleVsPlayerClick = () => {
    setGameMode('vs-player');
    setShowVsNotice(true);
  };

  const handleNewGame = () => {
    playStartSound();
    resetBoardState();
    setHasStarted(true);
    rerender();
  };

  const handleResign = () => {
    clearEndTimers();
    const winnerCode = status.turn === 'w' ? 'b' : 'w';
    const capSummary = computeCaptured(chessRef.current);
    const totalMoves = Math.ceil(moveHistory.length / 2);

    playGameOverSound(false);

    if (!loggedGameRef.current) {
      loggedGameRef.current = true;
      setGameLogs(
        appendGameLog({
          winner: winnerCode,
          reason: 'Resignation',
          whiteScore: capSummary.whiteScore,
          blackScore: capSummary.blackScore,
          moves: totalMoves,
        }),
      );
      setStreaks(recordMatchResult('loss'));
    }

    setHintMoves([]);
    setScreenFX(null);
    setStageShake('none');
    setEndClosing(false);
    setActiveEnd({
      phase: 'defeat',
      reason: 'resign',
      movesCount: totalMoves,
      subtitle: 'You resigned',
      whiteScore: capSummary.whiteScore,
      blackScore: capSummary.blackScore,
    });
  };

  const handleUndo = () => {
    const undone = chessRef.current.undo();
    if (!undone) return;
    clearEndTimers();
    setActiveEnd(null);
    setEndClosing(false);
    playUndoSound();
    const historyVerbose = chessRef.current.history({ verbose: true });
    const prev = historyVerbose[historyVerbose.length - 1];
    const nextEvals = moveEvals.slice(0, -1);
    setMoveHistory(chessRef.current.history());
    setMoveEvals(nextEvals);
    setScreenFX(null);

    if (gameMode === 'solo') {
      setFlipped(chessRef.current.turn() === 'b');
    }

    animSeqRef.current += 1;
    setLastMove(
      prev
        ? {
            from: prev.from,
            to: prev.to,
            moveNumber: historyVerbose.length,
            animSeq: animSeqRef.current,
            shouldAnimate: true,
            isCapture: false,
            evaluation: nextEvals[nextEvals.length - 1],
          }
        : null,
    );
    rerender();
  };

  const handleFlip = () => {
    setFlipped((f) => !f);
    setLastMove((prev) => {
      if (!prev) return null;
      animSeqRef.current += 1;
      return {
        ...prev,
        animSeq: animSeqRef.current,
        shouldAnimate: true,
        isCapture: false,
      };
    });
  };

  const getLegalMoves = useCallback((square: Square) => {
    return chessRef.current.moves({ square, verbose: true });
  }, []);

  const handleMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol, _wasDragged = false): boolean => {
      try {
        const fenBefore = chessRef.current.fen();
        const result = chessRef.current.move({ from, to, promotion });
        if (!result) return false;

        const nextHistory = chessRef.current.history();
        const moveNumber = nextHistory.length;
        const moveIndex = moveNumber - 1;
        const nextStatus = getGameStatus(chessRef.current);
        const isCapture = Boolean(result.captured || result.flags.includes('e'));
        const isPromotion = Boolean(result.promotion);
        const isCastle = result.flags.includes('k') || result.flags.includes('q');

        // Clear old hints immediately so stale arrows never linger during transition
        setHintMoves([]);
        setMoveHistory(nextHistory);
        animSeqRef.current += 1;
        const currentAnimSeq = animSeqRef.current;

        if (gameMode === 'solo' && !nextStatus.isGameOver) {
          setFlipped(nextStatus.turn === 'b');
        }

        // Check if Stockfish ALREADY cached the exact analysis for fenBefore (instant 0ms!)
        const cachedBefore = stockfishEngine.getCachedAnalysis(fenBefore);
        const playedUci = `${result.from}${result.to}${result.promotion ?? ''}`;
        const instantSfHit =
          cachedBefore?.moves.find((m) => m.uci === playedUci) ?? null;

        // Play crisp board audio right away (zero perceived lag!)
        if (nextStatus.isGameOver) {
          playGameOverSound(nextStatus.isDraw);
          if (!loggedGameRef.current) {
            loggedGameRef.current = true;
            const capSummary = computeCaptured(chessRef.current);
            setGameLogs(
              appendGameLog({
                winner: nextStatus.winner ?? 'draw',
                reason: nextStatus.subline,
                whiteScore: capSummary.whiteScore,
                blackScore: capSummary.blackScore,
                moves: Math.ceil(moveNumber / 2),
              }),
            );
            setStreaks(
              recordMatchResult(nextStatus.isDraw ? 'draw' : 'win'),
            );

            clearEndTimers();
            // Single clean end screen (no double Victory + Defeat in Solo mode!)
            const endState: EndScreenState = nextStatus.isDraw
              ? {
                  phase: 'draw',
                  reason: 'draw',
                  movesCount: Math.ceil(moveNumber / 2),
                  subtitle: nextStatus.subline,
                  whiteScore: capSummary.whiteScore,
                  blackScore: capSummary.blackScore,
                }
              : {
                  phase: 'victory',
                  reason: 'checkmate',
                  movesCount: Math.ceil(moveNumber / 2),
                  subtitle: `${nextStatus.winner === 'w' ? 'White' : 'Black'} Wins`,
                  whiteScore: capSummary.whiteScore,
                  blackScore: capSummary.blackScore,
                };

            endStartTimerRef.current = window.setTimeout(() => {
              setScreenFX(null);
              setEndClosing(false);
              setActiveEnd(endState);
            }, 950);
          }
        } else if (isPromotion) {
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

        // Commit move immediately without fake conflicting 2-ply grade when Stockfish is active!
        const useFallbackOnly = stockfishEngine.hasFailed();
        const immediateEval = useFallbackOnly
          ? evaluatePlayedMove(fenBefore, result, moveNumber)
          : undefined;

        setMoveEvals((prev) => [
          ...prev,
          immediateEval ?? {
            grade: 'default',
            label: '',
            badge: '',
            reason: '',
            color: 'transparent',
            lipColor: 'transparent',
            textColor: '#2b3629',
            cpLoss: 0,
            scoreAfter: 0,
          },
        ]);

        setLastMove({
          from: result.from,
          to: result.to,
          moveNumber,
          animSeq: currentAnimSeq,
          shouldAnimate: true,
          isCapture,
          evaluation: immediateEval,
          capturedPiece: result.captured
            ? {
                type: result.captured,
                color: result.color === 'w' ? 'b' : 'w',
              }
            : undefined,
        });

        const applyAuthoritativeEval = (ev: MoveEvaluation) => {
          setMoveEvals((prev) => {
            if (moveIndex >= prev.length) return prev;
            const copy = [...prev];
            copy[moveIndex] = ev;
            return copy;
          });
          setLastMove((prev) => {
            if (!prev || prev.moveNumber !== moveNumber) return prev;
            return { ...prev, evaluation: ev };
          });
          if (prefs.specialEffects && (prefs.moveGuidance || nextStatus.isCheckmate || nextStatus.inCheck)) {
            triggerFX({
              grade: prefs.moveGuidance ? ev.grade : undefined,
              isCheck: nextStatus.inCheck,
              isCheckmate: nextStatus.isCheckmate,
              isCapture,
            });
          }
          if (!nextStatus.isGameOver && prefs.moveGuidance) {
            playGradeStinger(ev.grade);
          }
        };

        // Fire basic capture/check shake right away only if using fallback or waiting on cache miss
        if (
          prefs.specialEffects &&
          !instantSfHit &&
          (nextStatus.isCheckmate || nextStatus.inCheck || isCapture)
        ) {
          triggerFX({
            grade: immediateEval && prefs.moveGuidance ? immediateEval.grade : undefined,
            isCheck: nextStatus.inCheck,
            isCheckmate: nextStatus.isCheckmate,
            isCapture,
          });
        }

        // Single source of truth: grade STRICTLY via Stockfish cached snapshot of fenBefore
        if (!useFallbackOnly) {
          evaluateMoveWithStockfish(fenBefore, result).then((sfEval) => {
            if (sfEval) applyAuthoritativeEval(sfEval);
          });
        }

        rerender();
        return true;
      } catch {
        return false;
      }
    },
    [clearEndTimers, gameMode, prefs.moveGuidance, prefs.specialEffects, triggerFX],
  );

  const handleInteractBeforePlay = useCallback(() => {
    setNudgePlay(false);
    requestAnimationFrame(() => setNudgePlay(true));
  }, []);

  const isBoardInteractive = hasStarted && !status.isGameOver;
  const currentFen = chessRef.current.fen();

  // Pre-warm Stockfish's single-source-of-truth analysis cache for the current position
  // (ensures BOTH grading AND Guidance arrows read from the exact same cached snapshot!)
  useEffect(() => {
    if (!hasStarted || status.isGameOver || stockfishEngine.hasFailed()) {
      setHintMoves([]);
      return;
    }

    hintFenRef.current = currentFen;
    let cancelled = false;

    const cached = stockfishEngine.getCachedAnalysis(currentFen);
    if (cached) {
      if (guidanceOn && gameMode === 'solo') setHintMoves(cached.hints);
      else setHintMoves([]);
      return;
    }

    if (!guidanceOn || gameMode !== 'solo') {
      setHintMoves([]);
    }

    // Always analyze the current position once so the upcoming move is graded instantaneously
    stockfishEngine.analyzePosition(currentFen).then((analysis) => {
      if (cancelled || hintFenRef.current !== currentFen || !analysis) return;
      if (guidanceOn && gameMode === 'solo') {
        setHintMoves(analysis.hints);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [guidanceOn, gameMode, hasStarted, status.isGameOver, currentFen, engineReady]);

  const guidanceIcon = (
    <svg
      viewBox="0 0 24 24"
      className="action-icon-svg"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 18h6" />
      <path d="M10 22h4" />
      <path d="M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.2 1 2h6c0-.8.3-1.5 1-2A7 7 0 0 0 12 2z" />
    </svg>
  );

  const topOwner = flipped ? 'w' : 'b';
  const bottomOwner = flipped ? 'b' : 'w';

  const latestEval = lastMove?.evaluation;

  const undoIcon = (
    <svg
      viewBox="0 0 24 24"
      className="action-icon-svg"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );

  const flipIcon = (
    <svg
      viewBox="0 0 24 24"
      className="action-icon-svg"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11V9a3 3 0 0 1 3-3h15" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v2a3 3 0 0 1-3 3H3" />
    </svg>
  );

  return (
    <main className="app-viewport">
      {/* Full-screen dramatic FX layer (always renders during live Settings preview) */}
      {(prefs.specialEffects || previewFxOverride !== null) && (
        <ScreenFX
          effect={screenFX}
          season={season}
          fxConfig={previewFxOverride ?? fxConfig}
        />
      )}

      {/* Dramatic full-screen DEFEAT / VICTORY / DRAW ending overlay */}
      <EndScreen
        open={activeEnd !== null}
        phase={activeEnd?.phase ?? null}
        reason={activeEnd?.reason}
        movesCount={activeEnd?.movesCount}
        closing={endClosing}
        isPreview={Boolean(activeEnd?.isPreview)}
        subtitle={activeEnd?.subtitle ?? ''}
        season={season}
        streaks={streaks}
        fxConfig={fxConfig}
        whiteScore={activeEnd?.whiteScore ?? captured.whiteScore}
        blackScore={activeEnd?.blackScore ?? captured.blackScore}
        onUpdateFx={handleFxConfigChange}
        onContinue={handleContinueEndScreen}
      />

      {/* Settings modal (General + Effects customization) */}
      <SettingsModal
        open={settingsOpen}
        prefs={prefs}
        fxConfig={fxConfig}
        onSave={handleSavePrefsAndFx}
        onPreviewMove={handlePreviewMoveFromSettings}
        onPreviewEnd={handlePreviewEndFromSettings}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Game Logs popup (previous game scores, winners & streaks) */}
      <GameLogsModal
        open={logsOpen}
        logs={gameLogs}
        streaks={streaks}
        onClear={() => setGameLogs(clearGameLogs())}
        onClose={() => setLogsOpen(false)}
      />

      <div
        className={[
          'app-stage',
          hasStarted ? 'stage-playing' : '',
          stageShake === 'heavy' ? 'stage-shake-heavy' : '',
          stageShake === 'soft' ? 'stage-shake-soft' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{
          ['--shake-scale' as string]: String(activeShakeScale),
        }}
      >
        {/* Dominant Chess Board + Side Broken-Pieces Graveyards */}
        <section className="board-column" aria-label="Chess board">
          {hasStarted && (
            <div className="piles-rail" aria-label="Captured broken pieces">
              <FallenPile
                owner={topOwner}
                tokens={topOwner === 'w' ? captured.whiteCaptured : captured.blackCaptured}
                score={topOwner === 'w' ? captured.whiteScore : captured.blackScore}
                advantage={topOwner === 'w' ? captured.whiteAdvantage : captured.blackAdvantage}
                position="top"
                isActiveTurn={status.turn === topOwner && !status.isGameOver}
                isGameOver={status.isGameOver}
              />

              {/* Minimal inverted King turn badge (black square for White, white square for Black) */}
              <div
                className={[
                  'rail-turn-badge',
                  status.isGameOver
                    ? status.isDraw
                      ? 'rail-badge-draw'
                      : 'rail-badge-win'
                    : status.inCheck
                      ? 'rail-badge-check'
                      : status.turn === 'w'
                        ? 'rail-badge-for-white'
                        : 'rail-badge-for-black',
                ].join(' ')}
                aria-label={status.isGameOver ? status.headline : `${status.turn === 'w' ? 'White' : 'Black'} to move`}
                title={status.isGameOver ? status.headline : `${status.turn === 'w' ? 'White' : 'Black'} to move`}
              >
                <ChessPiece
                  type="k"
                  color={status.winner ?? status.turn}
                  className="rail-king-svg"
                />
              </div>

              <FallenPile
                owner={bottomOwner}
                tokens={bottomOwner === 'w' ? captured.whiteCaptured : captured.blackCaptured}
                score={bottomOwner === 'w' ? captured.whiteScore : captured.blackScore}
                advantage={bottomOwner === 'w' ? captured.whiteAdvantage : captured.blackAdvantage}
                position="bottom"
                isActiveTurn={status.turn === bottomOwner && !status.isGameOver}
                isGameOver={status.isGameOver}
              />
            </div>
          )}

          <ChessBoard
            board={board}
            turn={status.turn}
            isInteractive={isBoardInteractive}
            flipped={flipped}
            lastMove={lastMove}
            hintMoves={guidanceOn && gameMode === 'solo' ? hintMoves : []}
            checkedSquare={status.checkedSquare}
            checkmateSquare={status.isCheckmate ? status.checkedSquare : null}
            specialEffects={prefs.specialEffects}
            moveGuidance={prefs.moveGuidance}
            getLegalMoves={getLegalMoves}
            onMove={handleMove}
            onInteractBeforePlay={handleInteractBeforePlay}
          />
        </section>

        {/* Minimal Chess.com-style Side Panel */}
        <aside className="side-column">
          {!hasStarted ? (
            <div className="start-panel">
              <div className="brand-block">
                <div className="brand-badge">
                  <img
                    src="/logo_chessmaxx.svg"
                    alt="Chess Maxx logo"
                    className="brand-logo-inner"
                  />
                </div>
                <h1 className="brand-title">
                  Chess Ma<FaintedXX className="fainted-xx fainted-xx-lg" />
                </h1>
              </div>

              <div className="mode-buttons">
                <button
                  type="button"
                  className={`btn-play${nudgePlay ? ' btn-nudge' : ''}`}
                  onClick={handlePlaySolo}
                  onAnimationEnd={() => setNudgePlay(false)}
                >
                  Play
                </button>

                <button
                  type="button"
                  className="btn-vs-player"
                  onClick={handleVsPlayerClick}
                >
                  Vs Player
                </button>

                <div className="menu-utility-row">
                  <button
                    type="button"
                    className="btn-utility"
                    onClick={() => setLogsOpen(true)}
                  >
                    <svg viewBox="0 0 24 24" className="utility-svg" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M8 21h8" />
                      <path d="M12 17v4" />
                      <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
                      <path d="M7 6H4v1a3 3 0 0 0 3 3" />
                      <path d="M17 6h3v1a3 3 0 0 1-3 3" />
                    </svg>
                    <span>Game Logs</span>
                  </button>

                  <button
                    type="button"
                    className="btn-utility btn-utility-icon"
                    onClick={() => setSettingsOpen(true)}
                    aria-label="Open settings"
                    title="Settings"
                  >
                    <svg viewBox="0 0 24 24" className="utility-svg" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                  </button>
                </div>

                {showVsNotice && (
                  <div className="mode-notice" role="status">
                    <span className="mode-notice-dot" aria-hidden="true" />
                    <span>
                      <strong>Vs Player</strong> is coming next. Tap <strong>Play</strong> for Solo.
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="play-panel">
              <div className="panel-header">
                <div className="panel-brand">
                  <img
                    src="/logo_chessmaxx_green.svg"
                    alt="Chess Maxx"
                    className="header-logo-free"
                  />
                  <span className="panel-title">
                    Chess Ma<FaintedXX className="fainted-xx fainted-xx-sm" />
                  </span>
                </div>

                <div className="header-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setSettingsOpen(true)}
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

              {/* Only show big status banner when Check or Game Over (saves tons of space during normal play!) */}
              {(status.isGameOver || status.inCheck) && (
                <div
                  className={[
                    'status-card',
                    status.isGameOver
                      ? status.isDraw
                        ? 'status-draw'
                        : 'status-win'
                      : 'status-check',
                  ].join(' ')}
                >
                  <div className="status-piece">
                    <ChessPiece
                      type="k"
                      color={status.winner ?? status.turn}
                      className="status-king-svg"
                    />
                  </div>
                  <div className="status-text">
                    <div className="status-headline">{status.headline}</div>
                    <div className="status-subline">
                      {status.isGameOver ? status.subline : 'Check!'}
                    </div>
                  </div>
                </div>
              )}

              {/* Dramatic Solid 3D Move Grade Banner (hidden on quiet default moves!) */}
              {prefs.moveGuidance &&
                (latestEval && latestEval.grade !== 'default' ? (
                  <div
                    key={`grade-card-${lastMove?.animSeq}-${latestEval.grade}`}
                    className="grade-banner"
                    style={{
                      backgroundColor: latestEval.color,
                      color: latestEval.textColor,
                      boxShadow: `0 4px 0 ${latestEval.lipColor}, 0 10px 18px rgba(24, 38, 22, 0.14)`,
                    }}
                  >
                    {latestEval.badge && (
                      <span className="grade-banner-icon">{latestEval.badge}</span>
                    )}
                    <div className="grade-banner-text">
                      <span className="grade-banner-label">{latestEval.label}</span>
                      <span className="grade-banner-reason">{latestEval.reason}</span>
                    </div>
                  </div>
                ) : (
                  <div className="grade-placeholder">
                    {moveHistory.length === 0 ? 'Make your first move!' : 'Keep playing!'}
                  </div>
                ))}

              {/* Move list */}
              <div className="moves-card" aria-label="Move history">
                {moveRows.length === 0 ? (
                  <div className="moves-empty">Moves appear here</div>
                ) : (
                  <div className="moves-list">
                    {moveRows.map((row, rowIdx) => {
                      const isLastWhite = rowIdx === moveRows.length - 1 && !row.black;
                      const isLastBlack = rowIdx === moveRows.length - 1 && Boolean(row.black);
                      return (
                        <div className="move-row" key={row.num}>
                          <span className="move-num">{row.num}.</span>
                          <span className={`move-san${isLastWhite ? ' move-latest' : ''}`}>
                            <span>{row.white}</span>
                            {prefs.moveGuidance &&
                              row.whiteEval?.badge &&
                              row.whiteEval.grade !== 'default' && (
                                <span
                                  className="move-grade-pip"
                                  style={{
                                    backgroundColor: row.whiteEval.color,
                                    color: row.whiteEval.textColor,
                                  }}
                                >
                                  {row.whiteEval.badge}
                                </span>
                              )}
                          </span>
                          <span className={`move-san${isLastBlack ? ' move-latest' : ''}`}>
                            {row.black && <span>{row.black}</span>}
                            {prefs.moveGuidance &&
                              row.black &&
                              row.blackEval?.badge &&
                              row.blackEval.grade !== 'default' && (
                                <span
                                  className="move-grade-pip"
                                  style={{
                                    backgroundColor: row.blackEval.color,
                                    color: row.blackEval.textColor,
                                  }}
                                >
                                  {row.blackEval.badge}
                                </span>
                              )}
                          </span>
                        </div>
                      );
                    })}
                    <div ref={movesEndRef} />
                  </div>
                )}
              </div>

              {/* Actions */}
              {status.isGameOver ? (
                <div className="actions-stack">
                  <button type="button" className="btn-play btn-play-compact" onClick={handleNewGame}>
                    Play Again
                  </button>
                  <div className="actions-row">
                    <button
                      type="button"
                      className="btn-icon-action"
                      onClick={handleUndo}
                      disabled={moveHistory.length === 0}
                      aria-label="Undo last move"
                      title="Undo"
                    >
                      {undoIcon}
                    </button>
                    <button
                      type="button"
                      className="btn-icon-action"
                      onClick={handleFlip}
                      aria-label="Flip board"
                      title="Flip board"
                    >
                      {flipIcon}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary btn-quit"
                      onClick={returnToMenu}
                    >
                      Menu
                    </button>
                  </div>
                </div>
              ) : (
                <div className="actions-row">
                  <button
                    type="button"
                    className="btn-icon-action"
                    onClick={handleUndo}
                    disabled={moveHistory.length === 0}
                    aria-label="Undo last move"
                    title="Undo"
                  >
                    {undoIcon}
                  </button>
                  <button
                    type="button"
                    className="btn-icon-action"
                    onClick={handleFlip}
                    aria-label="Flip board"
                    title="Flip board"
                  >
                    {flipIcon}
                  </button>
                  {gameMode === 'solo' && (
                    <button
                      type="button"
                      className={`btn-icon-action${guidanceOn ? ' btn-guidance-active' : ''}`}
                      onClick={() => setGuidanceOn((g) => !g)}
                      aria-pressed={guidanceOn}
                      aria-label={guidanceOn ? 'Hide move guidance' : 'Show move guidance'}
                      title={guidanceOn ? 'Hide Guidance' : 'Guidance (Best Move)'}
                    >
                      {guidanceIcon}
                    </button>
                  )}
                  <ActionButton
                    className="btn-secondary btn-reset"
                    title="Start new game"
                    confirm={{
                      title: 'Start a new game?',
                      message: 'Your current match progress will be reset.',
                      confirmLabel: 'New Game',
                      variant: 'green',
                    }}
                    onAction={handleNewGame}
                  >
                    New
                  </ActionButton>
                  <ActionButton
                    className="btn-secondary btn-resign-solid"
                    title="Resign match"
                    confirm={{
                      title: 'Resign match?',
                      message: 'Forfeit this game and record a defeat?',
                      confirmLabel: 'Resign',
                      variant: 'red',
                    }}
                    onAction={handleResign}
                  >
                    Resign
                  </ActionButton>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Dramatic Diagonal Corner Streak Triangle (main menu only) */}
      {!hasStarted && <CornerStreakBadge streaks={streaks} />}
    </main>
  );
}
