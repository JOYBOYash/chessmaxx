import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { Ortho3DBoard } from './components/Ortho3DBoard';
import type { CameraAngleMode, OrthoBoardPiece } from './three/OrthoBoardEngine';
import { THEME_FX_PALETTES } from './three/orthoThemes';
import { FallenPile } from './components/FallenPile';
import {
  ScreenFX,
  resolveMoveEffectKey,
  type ScreenFXTrigger,
} from './components/ScreenFX';
import {
  EndScreen,
  type BrawlEndSummary,
  type EndPhase,
  type PvpEndSummary,
} from './components/EndScreen';
import { PvpView } from './components/PvpView';
import { ActionButton } from './components/ActionButton';
import { CornerStreakBadge } from './components/CornerStreakBadge';
import { SettingsModal } from './components/SettingsModal';
import { SkinLabModal, type SkinLabTab } from './components/SkinLabModal';
import { GameLogsModal } from './components/GameLogsModal';
import { BrawlView } from './components/BrawlView';
import { PlayModeModal } from './components/PlayModeModal';
import { BootScreen } from './components/BootScreen';
import { RouteTransition } from './components/RouteTransition';
import { useConfirm } from './context/ConfirmContext';
import { useAuth } from './context/AuthContext';
import { ProfileModal } from './components/ProfileModal';
import { normalizeRoute, useAppRoute, type AppRoute } from './utils/router';
import { resolveActiveSeason } from './config/seasons';
import {
  DEFAULT_SKIN,
  applyThemeId,
  loadSkinSelection,
  saveSkinSelection,
  type SkinSelection,
} from './config/skins';
import { PieceSetProvider } from './context/PieceSetContext';
import type { EndReason } from './utils/endQuotes';
import {
  DEFAULT_FX_CONFIG,
  cloneFxConfig,
  loadFxConfig,
  saveFxConfig,
  type EffectKey,
  type EndEffectKey,
  type FxConfig,
  type MoveEffectKey,
} from './utils/fxConfig';
import { computeCaptured, getGameStatus, type LastMoveInfo } from './utils/gameHelpers';
import { evaluatePlayedMove, type HintMoveOption, type MoveEvaluation } from './utils/moveEvaluator';
import {
  evaluateMoveWithStockfish,
  stockfishEngine,
} from './utils/stockfishEngine';
import { DEFAULT_PREFS, loadPrefs, savePrefs, type GamePrefs } from './utils/prefs';
import {
  appendGameLog,
  clearGameLogs,
  loadGameLogs,
  type GameLogEntry,
} from './utils/gameLogs';
import {
  EMPTY_STREAKS,
  loadStreaks,
  recordMatchResult,
  type StreakStats,
} from './utils/streaks';
import {
  appendPvpHistory,
  loadPvpHistory,
  type PvpMatchEntry,
} from './utils/pvpHistory';
import { clearAllAppData } from './utils/storage';
import {
  playCaptureSound,
  playCastleSound,
  playCheckSound,
  playClickSound,
  playGameOverSound,
  playGradeStinger,
  playMoveSound,
  playPromoteSound,
  playStartSound,
  playUndoSound,
  preloadSounds,
  setSoundMuted,
} from './sound';

type GameMode = 'solo' | 'vs-player';

interface EndScreenState {
  phase: EndPhase;
  reason: EndReason;
  movesCount: number;
  subtitle?: string;
  brawlSummary?: BrawlEndSummary;
  pvpSummary?: PvpEndSummary;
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
  const { requestConfirm } = useConfirm();
  const { profile, syncStats } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const { route, setRoute, pushRoute } = useAppRoute();
  const hasStarted = route === '/solo';
  const inBrawl = route === '/brawl';
  const inPvp = route === '/pvp';
  const [brawlPlaying, setBrawlPlaying] = useState(false);
  const [pvpPlaying, setPvpPlaying] = useState(false);
  const allowReloadRef = useRef(false);
  const [bootDone, setBootDone] = useState(false);
  const [routeTrans, setRouteTrans] = useState<{
    active: boolean;
    seq: number;
    destination: AppRoute;
  }>({
    active: false,
    seq: 0,
    destination: '/',
  });
  const routeSwapTimerRef = useRef<number | null>(null);
  const routeEndTimerRef = useRef<number | null>(null);
  const routeTransSeqRef = useRef(0);
  const [gameMode, setGameMode] = useState<GameMode>('solo');
  const [flipped, setFlipped] = useState(false);
  const [cameraAngle, setCameraAngle] = useState<CameraAngleMode>('iso');
  const [orthoSelectedSq, setOrthoSelectedSq] = useState<Square | null>(null);
  const lastMoveWasDragRef = useRef(false);
  const flipDelayTimerRef = useRef<number | null>(null);
  const [lastMove, setLastMove] = useState<LastMoveInfo | null>(null);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [moveEvals, setMoveEvals] = useState<MoveEvaluation[]>([]);
  const [screenFX, setScreenFX] = useState<ScreenFXTrigger | null>(null);
  const [stageShake, setStageShake] = useState<'none' | 'soft' | 'heavy'>('none');
  const [engineReady, setEngineReady] = useState(false);
  const [prefs, setPrefs] = useState<GamePrefs>(() => loadPrefs());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [playModalOpen, setPlayModalOpen] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);
  const [movesOpen, setMovesOpen] = useState(false);
  const [fxConfig, setFxConfig] = useState<FxConfig>(() => loadFxConfig());
  const [skin, setSkin] = useState<SkinSelection>(() => loadSkinSelection());
  const [draftSkin, setDraftSkin] = useState<SkinSelection>(() => loadSkinSelection());
  const [skinLabOpen, setSkinLabOpen] = useState(false);
  const [skinLabTab, setSkinLabTab] = useState<SkinLabTab>('themes');
  const [skinLabEffect, setSkinLabEffect] = useState<EffectKey>('excellent');
  const [draftFx, setDraftFx] = useState<FxConfig>(() => loadFxConfig());
  const [previewFxOverride, setPreviewFxOverride] = useState<FxConfig | null>(null);
  const [activeShakeScale, setActiveShakeScale] = useState(1);
  const [gameLogs, setGameLogs] = useState<GameLogEntry[]>(() => loadGameLogs());
  const [streaks, setStreaks] = useState<StreakStats>(() => loadStreaks());
  const [pvpHistory, setPvpHistory] = useState<PvpMatchEntry[]>(() => loadPvpHistory());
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

  // Sync persisted Sound preference into the audio engine & preload MP3s
  useEffect(() => {
    setSoundMuted(!prefs.soundEnabled);
    preloadSounds();
  }, [prefs.soundEnabled]);

  // Global tactile button click sound using good.mp3 (skips buttons flagged with data-no-click-sound)
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button');
      if (!btn || btn.disabled) return;
      if (btn.getAttribute('data-no-click-sound') === 'true') return;
      playClickSound();
    };
    document.addEventListener('click', onDocClick, true);
  return () => document.removeEventListener('click', onDocClick, true);
  }, []);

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

  const activeThemeId = skinLabOpen ? draftSkin.themeId : skin.themeId;
  const activePieceSetId = skinLabOpen ? draftSkin.pieceSetId : skin.pieceSetId;

  // Apply live theme preview when Skin Lab is open; saved theme otherwise
  useEffect(() => {
    applyThemeId(activeThemeId);
  }, [activeThemeId]);

  const isSkinLabDirty = useMemo(
    () =>
      skinLabOpen &&
      (JSON.stringify(draftFx) !== JSON.stringify(fxConfig) ||
        draftSkin.themeId !== skin.themeId ||
        draftSkin.pieceSetId !== skin.pieceSetId),
    [skinLabOpen, draftFx, fxConfig, draftSkin, skin],
  );

  const openSkinLab = (tab: SkinLabTab = 'themes') => {
    setDraftFx(cloneFxConfig(fxConfig));
    setDraftSkin({ ...skin });
    setSkinLabTab(tab);
    setSkinLabOpen(true);
  };

  const handleSaveSkinLab = () => {
    setFxConfig(cloneFxConfig(draftFx));
    saveFxConfig(draftFx);
    const savedSkin = { ...draftSkin };
    setSkin(savedSkin);
    saveSkinSelection(savedSkin);
    setSkinLabOpen(false);
  };

  const handleCancelSkinLab = () => {
    setDraftFx(cloneFxConfig(fxConfig));
    setDraftSkin({ ...skin });
    setSkinLabOpen(false);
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
      if (!moveKey) {
        if (!forceConfig) {
          setScreenFX(null);
          setStageShake('none');
        }
        return;
      }
      const moveCfg = cfgSource.moves[moveKey];
      const shakeVal = moveCfg.shakeScale;
      const durScale = moveCfg.durationScale;

      setPreviewFxOverride(forceConfig ?? null);
      setActiveShakeScale(shakeVal);

      fxSeqRef.current += 1;
      const key = fxSeqRef.current;
      setScreenFX({ ...payload, key });

      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      if (shakeVal > 0 && (moveKey === 'blunder' || moveKey === 'checkmate')) {
        setStageShake('none');
        requestAnimationFrame(() => setStageShake('heavy'));
        shakeTimerRef.current = window.setTimeout(() => setStageShake('none'), 520);
      } else if (shakeVal > 0 && (moveKey === 'miss' || moveKey === 'check' || moveKey === 'excellent')) {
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

  const handleSavePrefs = (nextPrefs: GamePrefs) => {
    setPrefs(nextPrefs);
    savePrefs(nextPrefs);
    setSoundMuted(!nextPrefs.soundEnabled);
    if (!nextPrefs.specialEffects) {
      setScreenFX(null);
      setStageShake('none');
    }
  };

  const handlePreviewMoveFromSkinLab = (key: MoveEffectKey) => {
    if (key === 'checkmate') {
      playGameOverSound('victory');
      triggerFX({ isCheckmate: true }, draftFx);
    } else if (key === 'check') {
      playCheckSound();
      triggerFX({ isCheck: true }, draftFx);
    } else {
      playGradeStinger(key);
      triggerFX({ grade: key }, draftFx);
    }
  };

  const rerender = () => forceUpdate((n) => n + 1);

  const board = chessRef.current.board();
  const status = getGameStatus(chessRef.current);
  const captured = computeCaptured(chessRef.current);
  const isInActiveGame =
    (hasStarted && !status.isGameOver && activeEnd === null) ||
    (inBrawl && brawlPlaying && activeEnd === null) ||
    (inPvp && pvpPlaying && activeEnd === null);

  // Guard against accidental reloads while in a game:
  // - F5 / Ctrl+R / Cmd+R opens the custom Chess Maxx confirmation popup
  // - Browser reload button / tab close shows the browser's leave prompt
  useEffect(() => {
    if (!isInActiveGame) return;

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (allowReloadRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const isF5 = e.key === 'F5';
      const isModR = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'r';
      if (!isF5 && !isModR) return;
      e.preventDefault();
      requestConfirm(
        {
          title: 'Reload game?',
          message: 'This ends your current game.',
          confirmLabel: 'Reload',
          variant: 'red',
        },
        () => {
          allowReloadRef.current = true;
          window.location.reload();
        },
      );
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('keydown', onKeyDown, true);
  return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isInActiveGame, requestConfirm]);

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
      if (routeSwapTimerRef.current) window.clearTimeout(routeSwapTimerRef.current);
      if (routeEndTimerRef.current) window.clearTimeout(routeEndTimerRef.current);
    };
  }, [clearEndTimers]);

  const navigateWithTransition = useCallback(
    (target: AppRoute, opts?: { onSwap?: () => void; replace?: boolean; fromPop?: boolean }) => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const swapDelay = reduced ? 280 : 1950;
      const totalMs = reduced ? 650 : 4000;

      if (routeSwapTimerRef.current) window.clearTimeout(routeSwapTimerRef.current);
      if (routeEndTimerRef.current) window.clearTimeout(routeEndTimerRef.current);

      routeTransSeqRef.current += 1;
      setRouteTrans({ active: true, seq: routeTransSeqRef.current, destination: target });

      routeSwapTimerRef.current = window.setTimeout(() => {
        if (opts?.fromPop) {
          setRoute(target);
        } else {
          pushRoute(target, opts?.replace);
        }
        opts?.onSwap?.();
      }, swapDelay);

      routeEndTimerRef.current = window.setTimeout(() => {
        setRouteTrans((prev) => ({ ...prev, active: false }));
      }, totalMs);
    },
    [pushRoute, setRoute],
  );

  // Wire browser Back/Forward through the falling-pieces transition
  useEffect(() => {
    const onPopState = () => {
      const next = normalizeRoute(window.location.pathname);
      setPlayModalOpen(false);
      navigateWithTransition(next, { fromPop: true });
    };
    window.addEventListener('popstate', onPopState);
  return () => window.removeEventListener('popstate', onPopState);
  }, [navigateWithTransition]);

  const resetBoardState = useCallback(() => {
    clearEndTimers();
    chessRef.current.reset();
    animSeqRef.current = 0;
    loggedGameRef.current = false;
    setLastMove(null);
    setOrthoSelectedSq(null);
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
    setPlayModalOpen(false);
    setGuidanceOn(false);
    if (route === '/') {
      resetBoardState();
      setGameMode('solo');
      rerender();
      return;
    }
    navigateWithTransition('/', {
      onSwap: () => {
        resetBoardState();
        setGameMode('solo');
        rerender();
      },
    });
  }, [route, navigateWithTransition, resetBoardState]);

  const handleClearAllData = useCallback(() => {
    clearAllAppData();
    setPrefs(DEFAULT_PREFS);
    setSoundMuted(!DEFAULT_PREFS.soundEnabled);
    setFxConfig(cloneFxConfig(DEFAULT_FX_CONFIG));
    setDraftFx(cloneFxConfig(DEFAULT_FX_CONFIG));
    setSkin(DEFAULT_SKIN);
    setDraftSkin(DEFAULT_SKIN);
    applyThemeId(DEFAULT_SKIN.themeId);
    setGameLogs([]);
    setStreaks(EMPTY_STREAKS);
    setPvpHistory([]);
    setSkinLabOpen(false);
    setLogsOpen(false);
    setPlayModalOpen(false);
    returnToMenu();
  }, [returnToMenu]);

  const handleContinueEndScreen = useCallback(() => {
    if (!activeEnd || endClosing) return;
    setEndClosing(true);
    if (endCloseTimerRef.current) window.clearTimeout(endCloseTimerRef.current);
    const wasPreview = Boolean(activeEnd.isPreview);
    const wasPvp = Boolean(activeEnd.pvpSummary);
    const transitionMs = (activeEnd.isPreview ? draftFx : fxConfig).ends[activeEnd.phase].transitionMs;
    endCloseTimerRef.current = window.setTimeout(() => {
      setEndClosing(false);
      setActiveEnd(null);
      if (!wasPreview && !wasPvp) {
        returnToMenu();
      }
    }, transitionMs);
  }, [activeEnd, endClosing, draftFx, fxConfig, returnToMenu]);

  const handlePreviewEndFromSkinLab = useCallback(
    (phase: EndEffectKey) => {
      clearEndTimers();
      setEndClosing(false);
      setScreenFX(null);
      playGameOverSound(phase);
      // Do NOT save or close Skin Lab: EndScreen edits `draftFx` in memory,
      // and closing preview returns straight back to Skin Lab with unsaved changes intact!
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
    setPlayModalOpen(false);
    setNudgePlay(false);
    navigateWithTransition('/solo', {
      onSwap: () => {
        if (chessRef.current.isGameOver()) {
          resetBoardState();
        }
        setGameMode('solo');
        rerender();
      },
    });
  };

  const handleOpenBrawl = () => {
    navigateWithTransition('/brawl');
  };

  const handlePlayPvp = () => {
    setPlayModalOpen(false);
    setNudgePlay(false);
    navigateWithTransition('/pvp');
  };

  const handleNewGame = () => {
    playStartSound();
    resetBoardState();
    pushRoute('/solo', true);
    rerender();
  };

  const handleResign = () => {
    clearEndTimers();
    const winnerCode = status.turn === 'w' ? 'b' : 'w';
    const capSummary = computeCaptured(chessRef.current);
    const totalMoves = Math.ceil(moveHistory.length / 2);

    playGameOverSound('defeat');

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
    setOrthoSelectedSq(null);
    if (flipDelayTimerRef.current) {
      window.clearTimeout(flipDelayTimerRef.current);
      flipDelayTimerRef.current = null;
    }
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
          if (flipDelayTimerRef.current) window.clearTimeout(flipDelayTimerRef.current);
          const nextTurn = nextStatus.turn;
          flipDelayTimerRef.current = window.setTimeout(() => {
            setFlipped(nextTurn === 'b');
            flipDelayTimerRef.current = null;
          }, _wasDragged ? 220 : 300);
        }
        lastMoveWasDragRef.current = _wasDragged;

        // Check if Stockfish ALREADY cached the exact analysis for fenBefore (instant 0ms!)
        const cachedBefore = stockfishEngine.getCachedAnalysis(fenBefore);
        const playedUci = `${result.from}${result.to}${result.promotion ?? ''}`;
        const instantSfHit =
          cachedBefore?.moves.find((m) => m.uci === playedUci) ?? null;

        // Play crisp board audio right away (zero perceived lag!)
        if (nextStatus.isGameOver) {
          playGameOverSound(nextStatus.isDraw ? 'draw' : 'victory');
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
  const themeFx = THEME_FX_PALETTES[activeThemeId];

  const getThemedGradeColors = (grade: string): { bg: string; text: string } => {
    if (grade === 'best') return { bg: themeFx.bestBg, text: themeFx.bestText };
    if (grade === 'excellent') return { bg: themeFx.excBg, text: themeFx.excText };
    if (grade === 'good') return { bg: themeFx.goodBg, text: themeFx.goodText };
    if (grade === 'miss') return { bg: themeFx.missBg, text: themeFx.missText };
    if (grade === 'blunder') return { bg: themeFx.blunderBg, text: themeFx.blunderText };
    return { bg: 'transparent', text: 'inherit' };
  };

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

  const handleBootDone = useCallback(() => setBootDone(true), []);

  const orthoPieces = useMemo<OrthoBoardPiece[]>(() => {
    const out: OrthoBoardPiece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (!cell) continue;
        out.push({ square: cell.square, type: cell.type, color: cell.color });
      }
    }
    return out;
  }, [board]);

  const orthoLegalTargets = useMemo(() => {
    if (!isBoardInteractive || !orthoSelectedSq) return [];
    return getLegalMoves(orthoSelectedSq).map((m) => ({
      sq: m.to,
      isCapture: Boolean(m.captured || m.flags.includes('e')),
    }));
  }, [isBoardInteractive, orthoSelectedSq, getLegalMoves, moveHistory.length]);

  const handleOrthoSquareClick = useCallback(
    (sq: Square) => {
      if (!hasStarted) {
        handleInteractBeforePlay();
        return;
      }
      if (!isBoardInteractive) return;
      if (orthoSelectedSq && orthoSelectedSq !== sq) {
        const legal = getLegalMoves(orthoSelectedSq);
        const match = legal.find((m) => m.to === sq);
        if (match) {
          const ok = handleMove(
            orthoSelectedSq,
            sq,
            match.flags.includes('p') ? 'q' : undefined,
            false,
          );
          if (ok) {
            setOrthoSelectedSq(null);
            return;
          }
        }
      }
      const p = chessRef.current.get(sq);
      if (p && p.color === status.turn) {
        setOrthoSelectedSq((prev) => (prev === sq ? null : sq));
      } else {
        setOrthoSelectedSq(null);
      }
    },
    [hasStarted, isBoardInteractive, orthoSelectedSq, getLegalMoves, handleMove, status.turn, handleInteractBeforePlay],
  );

  const canOrthoDrag = useCallback(
    (sq: Square) => {
      if (!isBoardInteractive) return false;
      const p = chessRef.current.get(sq);
      return Boolean(p && p.color === status.turn);
    },
    [isBoardInteractive, status.turn],
  );

  const handleOrthoPieceDrop = useCallback(
    (from: Square, to: Square): boolean => {
      if (!isBoardInteractive) return false;
      const legal = getLegalMoves(from);
      const match = legal.find((m) => m.to === to);
      if (!match) return false;
      const ok = handleMove(from, to, match.flags.includes('p') ? 'q' : undefined, true);
      if (ok) {
        setOrthoSelectedSq(null);
        return true;
      }
      return false;
    },
    [isBoardInteractive, getLegalMoves, handleMove],
  );

  return (
    <PieceSetProvider value={activePieceSetId}>
    <main className="app-viewport">
      {/* Startup boot animation */}
      {!bootDone && (
        <BootScreen
          onDone={handleBootDone}
          wordmark={
            <>
              Chess Ma<FaintedXX className="fainted-xx fainted-xx-boot" />
            </>
          }
        />
      )}

      {/* Clean theme-aware route transition */}
      <RouteTransition
        active={routeTrans.active}
        seq={routeTrans.seq}
        destination={routeTrans.destination}
      />

      {/* Subtle fixed build version at top-left */}
      <div className="build-version-tag" aria-label="Build version">
        version v.1
      </div>

      {/* Full-screen dramatic FX layer (always renders during live Settings preview) */}
      {(prefs.specialEffects || previewFxOverride !== null) && (
        <ScreenFX
          effect={screenFX}
          season={season}
          fxConfig={previewFxOverride ?? fxConfig}
          themeId={activeThemeId}
          pieceSetId={activePieceSetId}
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
        brawlSummary={activeEnd?.brawlSummary}
        pvpSummary={activeEnd?.pvpSummary}
        season={season}
        streaks={streaks}
        fxConfig={activeEnd?.isPreview ? draftFx : fxConfig}
        whiteScore={activeEnd?.whiteScore ?? captured.whiteScore}
        blackScore={activeEnd?.blackScore ?? captured.blackScore}
        onUpdateFx={activeEnd?.isPreview ? setDraftFx : undefined}
        onContinue={handleContinueEndScreen}
      />

      {/* Skin Lab modal (main menu only, draft-first with explicit Save) */}
      <SkinLabModal
        open={skinLabOpen && !activeEnd?.isPreview}
        activeTab={skinLabTab}
        selectedEffect={skinLabEffect}
        draftConfig={draftFx}
        draftThemeId={draftSkin.themeId}
        draftPieceSetId={draftSkin.pieceSetId}
        isDirty={isSkinLabDirty}
        onTabChange={setSkinLabTab}
        onSelectEffect={setSkinLabEffect}
        onDraftChange={setDraftFx}
        onSelectTheme={(themeId) => setDraftSkin((prev) => ({ ...prev, themeId }))}
        onSelectPieceSet={(pieceSetId) => setDraftSkin((prev) => ({ ...prev, pieceSetId }))}
        onPreviewMove={handlePreviewMoveFromSkinLab}
        onPreviewEnd={handlePreviewEndFromSkinLab}
        onSave={handleSaveSkinLab}
        onCancel={handleCancelSkinLab}
      />

      {/* Play Mode popup (Solo / Vs Player) */}
      <PlayModeModal
        open={playModalOpen}
        onSelectSolo={handlePlaySolo}
        onSelectPvp={handlePlayPvp}
        onClose={() => setPlayModalOpen(false)}
      />

      {/* Clean core Settings modal (Sound, Special Effects, Move Guidance, Move Paths, Danger) */}
      <SettingsModal
        open={settingsOpen}
        prefs={prefs}
        onSave={handleSavePrefs}
        onClearAllData={handleClearAllData}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Google Auth Profile Modal */}
      <ProfileModal
        open={profileOpen}
        streaks={streaks}
        onClose={() => setProfileOpen(false)}
      />

      {/* Game Logs popup (previous game scores, winners & streaks) */}
      <GameLogsModal
        open={logsOpen}
        logs={gameLogs}
        streaks={streaks}
        onClear={() => setGameLogs(clearGameLogs())}
        onClose={() => setLogsOpen(false)}
      />

      {inPvp ? (
        <PvpView
          themeId={activeThemeId}
          pieceSetId={activePieceSetId}
          showPaths={prefs.showPaths}
          season={season}
          streaks={streaks}
          fxConfig={fxConfig}
          onQuickSkinChange={(next) => {
            const updated: SkinSelection = {
              themeId: next.themeId ?? skin.themeId,
              pieceSetId: next.pieceSetId ?? skin.pieceSetId,
            };
            setSkin(updated);
            setDraftSkin(updated);
            saveSkinSelection(updated);
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
          onOpenSkinLab={(tab) => openSkinLab(tab)}
          onExitToMenu={returnToMenu}
          onPlayingChange={setPvpPlaying}
          onTriggerFx={(payload) => triggerFX(payload)}
          onMatchEnd={(info) => {
            const matchResult: 'win' | 'loss' | 'draw' =
              info.phase === 'victory' ? 'win' : info.phase === 'defeat' ? 'loss' : 'draw';
            const nextStreaks = recordMatchResult(matchResult);
            setStreaks(nextStreaks);
            void syncStats(nextStreaks);
            setPvpHistory(
              appendPvpHistory({
                result: matchResult,
                opponentName: info.opponentName,
                myScore: info.myScore,
                oppScore: info.oppScore,
                timeLabel: info.pvpSummary.timeLabel,
                reason: info.subtitle,
              }),
            );
          }}
        />
      ) : inBrawl ? (
        <BrawlView
          themeId={activeThemeId}
          pieceSetId={activePieceSetId}
          showPaths={prefs.showPaths}
          onOpenSettings={() => setSettingsOpen(true)}
          onExitToMenu={returnToMenu}
          onPlayingChange={setBrawlPlaying}
          onRunEnd={({ outcome, reason, subtitle, score, captures, wave, bestScore, isNewBest }) => {
            // Brawl mode NEVER affects the main Win/Loss streak counter!
            setEndClosing(false);
            setActiveEnd({
              phase: outcome,
              reason,
              movesCount: captures,
              subtitle,
              brawlSummary: { score, captures, wave, bestScore, isNewBest },
              whiteScore: score,
              blackScore: captures,
            });
          }}
        />
      ) : (
      <div
        className={[
          'app-stage',
          hasStarted ? 'stage-solo-fullscreen' : '',
          stageShake === 'heavy' ? 'stage-shake-heavy' : '',
          stageShake === 'soft' ? 'stage-shake-soft' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{
          ['--shake-scale' as string]: String(activeShakeScale),
        }}
      >
        {hasStarted ? (
          <div className="solo-hud-shell">
            {/* Minimal Floating Top HUD Bar (Compact Trays Left, Live Grade Center, Moves+Settings Right) */}
            <header className="solo-hud-top">
              <div className="solo-trays-group" aria-label="Player scores">
                <FallenPile
                  owner={topOwner}
                  score={topOwner === 'w' ? captured.whiteScore : captured.blackScore}
                  advantage={topOwner === 'w' ? captured.whiteAdvantage : captured.blackAdvantage}
                  position="top"
                  isActiveTurn={status.turn === topOwner && !status.isGameOver}
                  isGameOver={status.isGameOver}
                />
                <FallenPile
                  owner={bottomOwner}
                  score={bottomOwner === 'w' ? captured.whiteScore : captured.blackScore}
                  advantage={bottomOwner === 'w' ? captured.whiteAdvantage : captured.blackAdvantage}
                  position="bottom"
                  isActiveTurn={status.turn === bottomOwner && !status.isGameOver}
                  isGameOver={status.isGameOver}
                />
              </div>

              <div className="solo-hud-center">
                {status.isGameOver || status.inCheck ? (
                  <div
                    className={`solo-grade-pill${status.inCheck && !status.isGameOver ? ' is-check' : ''}`}
                    style={{
                      backgroundColor: status.isGameOver ? themeFx.excBg : themeFx.checkBg,
                      color: status.isGameOver ? themeFx.excText : themeFx.checkText,
                    }}
                  >
                    <span className="solo-grade-label">{status.isGameOver ? status.headline : 'Check!'}</span>
                  </div>
                ) : (
                  prefs.moveGuidance &&
                  latestEval &&
                  latestEval.grade !== 'default' && (
                    <div
                      key={`grade-pill-${lastMove?.animSeq}-${latestEval.grade}`}
                      className="solo-grade-pill"
                      style={{
                        backgroundColor: getThemedGradeColors(latestEval.grade).bg,
                        color: getThemedGradeColors(latestEval.grade).text,
                      }}
                    >
                      {latestEval.badge && <span className="solo-grade-badge">{latestEval.badge}</span>}
                      <span className="solo-grade-label">{latestEval.label}</span>
                    </div>
                  )
                )}
              </div>

              <div className="solo-hud-right">
                <div className="moves-popover-anchor">
                  <button
                    type="button"
                    className={`icon-btn solo-moves-btn${movesOpen ? ' btn-guidance-active' : ''}`}
                    onClick={() => setMovesOpen((o) => !o)}
                    aria-expanded={movesOpen}
                    aria-label="Toggle move list"
                    title="Moves"
                  >
                    <svg viewBox="0 0 24 24" className="icon-svg" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="8" y1="6" x2="21" y2="6" />
                      <line x1="8" y1="12" x2="21" y2="12" />
                      <line x1="8" y1="18" x2="21" y2="18" />
                      <line x1="3" y1="6" x2="3.01" y2="6" />
                      <line x1="3" y1="12" x2="3.01" y2="12" />
                      <line x1="3" y1="18" x2="3.01" y2="18" />
                    </svg>
                    {moveRows.length > 0 && <span className="solo-moves-count">{moveRows.length}</span>}
                  </button>

                  {movesOpen && (
                    <div className="solo-moves-popover" aria-label="Move history">
                      {moveRows.length === 0 ? (
                        <div className="moves-empty">No moves yet</div>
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
                                          backgroundColor: getThemedGradeColors(row.whiteEval.grade).bg,
                                          color: getThemedGradeColors(row.whiteEval.grade).text,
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
                                          backgroundColor: getThemedGradeColors(row.blackEval.grade).bg,
                                          color: getThemedGradeColors(row.blackEval.grade).text,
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
                  )}
                </div>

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
            </header>

            {/* Full-Viewport Centered Dominant Orthographic 3D Board */}
            <section className="solo-board-hero" aria-label="Chess board">
              <Ortho3DBoard
                pieces={orthoPieces}
                themeId={activeThemeId}
                pieceSetId={activePieceSetId}
                flipped={flipped}
                cameraAngle={cameraAngle}
                selectedSquare={orthoSelectedSq}
                legalTargets={orthoLegalTargets}
                lastFrom={lastMove?.from ?? null}
                lastTo={lastMove?.to ?? null}
                checkedSquare={status.checkedSquare}
                checkmateSquare={status.isCheckmate ? status.checkedSquare : null}
                showPaths={prefs.showPaths}
                hintMoves={guidanceOn && gameMode === 'solo' && prefs.showPaths ? hintMoves : []}
                anim={
                  lastMove && lastMove.shouldAnimate
                    ? {
                        from: lastMove.from,
                        to: lastMove.to,
                        seq: lastMove.animSeq,
                        isCapture: lastMove.isCapture,
                        wasDragged: lastMoveWasDragRef.current,
                      }
                    : undefined
                }
                canDragPiece={canOrthoDrag}
                onSquareClick={handleOrthoSquareClick}
                onPieceDrop={handleOrthoPieceDrop}
              />
            </section>

            {/* Compact Floating Bottom Action Dock */}
            <footer className="solo-hud-bottom">
              {status.isGameOver ? (
                <div className="solo-dock-pill">
                  <button type="button" className="btn-play btn-dock-primary" onClick={handleNewGame}>
                    Play Again
                  </button>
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
                  <button type="button" className="btn-secondary btn-dock-text" onClick={returnToMenu}>
                    Menu
                  </button>
                </div>
              ) : (
                <div className="solo-dock-pill">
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
                    className={`btn-icon-action btn-angle-toggle${cameraAngle === 'front' ? ' btn-guidance-active' : ''}`}
                    onClick={() => setCameraAngle((a) => (a === 'iso' ? 'front' : 'iso'))}
                    aria-pressed={cameraAngle === 'front'}
                    aria-label={cameraAngle === 'front' ? 'Angled view' : 'Flat view'}
                    title={cameraAngle === 'front' ? 'Angled view' : 'Flat view'}
                  >
                    <svg viewBox="0 0 24 24" className="action-icon-svg" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                      <circle cx="12" cy="13" r="4" />
                    </svg>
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
                  <span className="solo-dock-sep" aria-hidden="true" />
                  <ActionButton
                    className="btn-secondary btn-dock-text"
                    title="New game"
                    confirm={{
                      title: 'Start fresh?',
                      message: 'This resets your current game.',
                      confirmLabel: 'New Game',
                      variant: 'green',
                    }}
                    onAction={handleNewGame}
                  >
                    New
                  </ActionButton>
                  <ActionButton
                    className="btn-secondary btn-dock-text btn-dock-resign"
                    title="Resign"
                    confirm={{
                      title: 'Resign now?',
                      message: 'You will lose this game.',
                      confirmLabel: 'Resign',
                      variant: 'red',
                    }}
                    onAction={handleResign}
                  >
                    Resign
                  </ActionButton>
                </div>
              )}
            </footer>
          </div>
        ) : (
        <>
        {/* Main Menu Centered 3D Board (strictly isometric, non-zoomable!) */}
        <section className="board-column" aria-label="Chess board">
          <Ortho3DBoard
            pieces={orthoPieces}
            themeId={activeThemeId}
            pieceSetId={activePieceSetId}
            flipped={false}
            cameraAngle="iso"
            allowZoom={false}
            autoRotate
            selectedSquare={null}
            legalTargets={[]}
            lastFrom={null}
            lastTo={null}
            checkedSquare={null}
            checkmateSquare={null}
            showPaths={false}
            hintMoves={[]}
            onSquareClick={handleInteractBeforePlay}
          />
        </section>

        {/* Main Menu Side Controls */}
        <aside className="side-column">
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
                className={`btn-play btn-with-icon${nudgePlay ? ' btn-nudge' : ''}`}
                onClick={() => setPlayModalOpen(true)}
                onAnimationEnd={() => setNudgePlay(false)}
              >
                <svg viewBox="0 0 24 24" className="mode-btn-svg" fill="currentColor" aria-hidden="true">
                  <path d="M7 4.8v14.4c0 1.2 1.3 1.9 2.3 1.3l11.2-7.2c.9-.6.9-2 0-2.6L9.3 3.5C8.3 2.9 7 3.6 7 4.8z" />
                </svg>
                <span>Play</span>
              </button>

              <button
                type="button"
                className="btn-brawl btn-with-icon"
                onClick={handleOpenBrawl}
              >
                <svg viewBox="0 0 24 24" className="mode-btn-svg" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5" />
                  <line x1="13" y1="19" x2="19" y2="13" />
                  <line x1="16" y1="16" x2="20" y2="20" />
                  <line x1="19" y1="21" x2="21" y2="19" />
                  <polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5" />
                  <line x1="5" y1="14" x2="9" y2="18" />
                  <line x1="7" y1="17" x2="4" y2="20" />
                  <line x1="3" y1="19" x2="5" y2="21" />
                </svg>
                <span>Brawl</span>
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
                  onClick={() => openSkinLab('themes')}
                  aria-label="Open Skin Lab"
                  title="Skin Lab"
                >
                  <svg viewBox="0 0 24 24" className="utility-svg" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                    <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                    <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                    <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
                  </svg>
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
            </div>
          </div>
        </aside>
        </>
        )}
      </div>
      )}

      {/* Main Menu Top-Right Profile / Google Sign-In Pill */}
      {!hasStarted && !inBrawl && !inPvp && (
        <button
          type="button"
          className="menu-profile-pill"
          onClick={() => setProfileOpen(true)}
          aria-label={profile ? `Open profile ${profile.displayName}` : 'Sign in with Google'}
        >
          {profile?.avatarUrl ? (
            <img src={profile.avatarUrl} alt="" className="menu-profile-avatar" />
          ) : (
            <span className="menu-profile-avatar menu-profile-fallback" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="icon-svg" fill="currentColor">
                <path d="M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zm0 2.2c-4 0-7.5 2-7.5 4.8v1.2h15V19c0-2.8-3.5-4.8-7.5-4.8z" />
              </svg>
            </span>
          )}
          <span className="menu-profile-copy">
            <span className="menu-profile-name">{profile ? profile.displayName : 'Sign In'}</span>
            {profile?.handle && <span className="menu-profile-handle">@{profile.handle}</span>}
          </span>
        </button>
      )}

      {/* 7-Match PvP Streak & History Meter (main menu only) */}
      {!hasStarted && !inBrawl && !inPvp && (
        <CornerStreakBadge
          streaks={streaks}
          pvpHistory={pvpHistory}
          ready={bootDone && !routeTrans.active}
        />
      )}
    </main>
    <Analytics />
    </PieceSetProvider>
  );
}
