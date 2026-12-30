import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type Square } from 'chess.js';
import { PIECE_SETS, THEMES, type PieceSetId, type ThemeId } from '../config/skins';
import type { SeasonConfig } from '../config/seasons';
import type { FxConfig } from '../utils/fxConfig';
import type { StreakStats } from '../utils/streaks';
import type { CameraAngleMode, OrthoBoardPiece } from '../three/OrthoBoardEngine';
import { THEME_FX_PALETTES } from '../three/orthoThemes';
import { playGameOverSound, playStartSound } from '../sound';
import { computeCaptured, getGameStatus } from '../utils/gameHelpers';
import type { EndReason } from '../utils/endQuotes';
import { getPvpTransport } from '../pvp/pvpService';
import {
  START_FEN,
  TIME_CONTROLS,
  buildInviteUrl,
  computeLiveClocks,
  formatClock,
  getOrCreatePlayerId,
  getTimeControlPreset,
  hasOtherPlayerLeft,
  isPlayerLeft,
  loadPlayerName,
  loadPvpAutoFlip,
  readRoomCodeFromUrl,
  sanitizePlayerName,
  sanitizeRoomCode,
  savePlayerName,
  savePvpAutoFlip,
} from '../pvp/pvpUtils';
import type { ColorPreference, PvpRoomState, TimeControlId } from '../pvp/types';
import { ActionButton } from './ActionButton';
import { PieceIcon } from './PieceIcon';
import { EndScreen, type EndPhase, type PvpEndSummary } from './EndScreen';
import { Ortho3DBoard } from './Ortho3DBoard';
import type { ScreenFXTrigger } from './ScreenFX';
import { CrownIcon } from './StatIcons';
import { DEFAULT_BLACK_AVATAR, DEFAULT_WHITE_AVATAR } from '../config/avatars';
import { useAuth } from '../context/AuthContext';

export interface PvpMatchEndInfo {
  phase: EndPhase;
  reason: EndReason;
  movesCount: number;
  subtitle: string;
  whiteScore: number;
  blackScore: number;
  opponentName: string;
  myScore: number;
  oppScore: number;
  pvpSummary: PvpEndSummary;
}

interface PvpViewProps {
  themeId: ThemeId;
  pieceSetId: PieceSetId;
  showPaths: boolean;
  season: SeasonConfig;
  streaks: StreakStats;
  fxConfig: FxConfig;
  onQuickSkinChange?: (next: { themeId?: ThemeId; pieceSetId?: PieceSetId }) => void;
  onOpenSettings: () => void;
  onOpenProfile?: () => void;
  onOpenSkinLab?: (tab: 'themes' | 'sets') => void;
  onExitToMenu: () => void;
  onPlayingChange?: (playing: boolean) => void;
  onTriggerFx?: (payload: Omit<ScreenFXTrigger, 'key'>) => void;
  onMatchEnd: (info: PvpMatchEndInfo) => void;
}

function replayMoves(room: PvpRoomState): Chess {
  const chess = new Chess(START_FEN);
  for (const mv of room.moves) {
    try {
      chess.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
    } catch {
      chess.load(room.fen);
      break;
    }
  }
  return chess;
}

function setRoomQueryParam(code: string | null): void {
  if (typeof window === 'undefined') return;
  const nextUrl = code ? `/pvp?room=${encodeURIComponent(code)}` : '/pvp';
  const cur = `${window.location.pathname}${window.location.search}`;
  if (cur !== nextUrl) {
    window.history.replaceState({ route: '/pvp' }, '', nextUrl);
  }
}

function getPreviewPieces(): OrthoBoardPiece[] {
  const chess = new Chess();
  const board = chess.board();
  const out: OrthoBoardPiece[] = [];
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const cell = board[r][f];
      if (cell) out.push({ square: cell.square, type: cell.type, color: cell.color });
    }
  }
  return out;
}

const PREVIEW_PIECES = getPreviewPieces();

export const PvpView: React.FC<PvpViewProps> = ({
  themeId,
  pieceSetId,
  showPaths,
  season,
  streaks,
  fxConfig,
  onQuickSkinChange,
  onOpenSettings,
  onOpenProfile,
  onOpenSkinLab,
  onExitToMenu,
  onPlayingChange,
  onTriggerFx,
  onMatchEnd,
}) => {
  const transport = useMemo(() => getPvpTransport(), []);
  const playerId = useMemo(() => getOrCreatePlayerId(), []);
  const initialUrlCode = useMemo(() => readRoomCodeFromUrl(), []);
  const { profile } = useAuth();

  const [lobbyTab, setLobbyTab] = useState<'create' | 'join'>(initialUrlCode ? 'join' : 'create');
  const [displayName, setDisplayName] = useState<string>(() => profile?.displayName || loadPlayerName());

  useEffect(() => {
    if (profile?.displayName) setDisplayName(profile.displayName);
  }, [profile?.displayName]);
  const [colorPref, setColorPref] = useState<ColorPreference>('random');
  const [timeControl, setTimeControl] = useState<TimeControlId>('5+0');
  const [joinCode, setJoinCode] = useState<string>(() => initialUrlCode ?? '');
  const [autoFlip, setAutoFlip] = useState<boolean>(() => loadPvpAutoFlip());
  const [busy, setBusy] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [syncConnected, setSyncConnected] = useState(true);
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);

  const [room, setRoom] = useState<PvpRoomState | null>(null);
  const [selectedSq, setSelectedSq] = useState<Square | null>(null);
  const [manualFlip, setManualFlip] = useState(false);
  const [cameraAngle, setCameraAngle] = useState<CameraAngleMode>('iso');
  const [movesOpen, setMovesOpen] = useState(false);
  const [showVsIntro, setShowVsIntro] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lastAnim, setLastAnim] = useState<{
    from: Square;
    to: Square;
    seq: number;
    isCapture: boolean;
    wasDragged: boolean;
  } | null>(null);

  const animSeqRef = useRef(0);
  const prevMoveCountRef = useRef(0);
  const prevStatusRef = useRef<PvpRoomState['status'] | null>(null);
  const reportedFinishRef = useRef<string | null>(null);
  const timeoutClaimedSeqRef = useRef<number | null>(null);
  const vsTimerRef = useRef<number | null>(null);
  const movesEndRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<PvpRoomState | null>(null);
  const expiredRoomCodeRef = useRef<string | null>(null);
  const finishedAtRef = useRef<{ key: string; at: number } | null>(null);

  const themeFx = THEME_FX_PALETTES[themeId];

  const isHost = Boolean(room && room.host.id === playerId);
  const isGuest = Boolean(room && room.guest?.id === playerId);
  const myColor: Color | null = useMemo(() => {
    if (!room) return null;
    if (isHost) return room.hostColor;
    if (isGuest) return room.hostColor === 'w' ? 'b' : 'w';
    return null;
  }, [room, isHost, isGuest]);

  const chess = useMemo(() => {
    if (!room) return new Chess();
    return replayMoves(room);
  }, [room?.code, room?.moves.length, room?.fen]);

  const status = useMemo(() => getGameStatus(chess), [chess]);
  const captured = useMemo(() => computeCaptured(chess), [chess]);

  const triggerVsIntro = useCallback(() => {
    if (vsTimerRef.current) window.clearTimeout(vsTimerRef.current);
    setShowVsIntro(true);
    vsTimerRef.current = window.setTimeout(() => {
      setShowVsIntro(false);
      vsTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  const expireRoomOnce = useCallback(
    (curRoom: PvpRoomState | null, mode: 'async' | 'beacon') => {
      if (!curRoom) return;
      if (expiredRoomCodeRef.current === curRoom.code) return;
      if (isPlayerLeft(curRoom, playerId)) {
        expiredRoomCodeRef.current = curRoom.code;
        return;
      }
      expiredRoomCodeRef.current = curRoom.code;
      roomRef.current = null;
      if (mode === 'beacon') {
        transport.expireRoomBeacon(curRoom, playerId);
      } else {
        void transport.expireRoom(curRoom, playerId);
      }
    },
    [transport, playerId],
  );

  useEffect(() => {
    const onPageHide = () => expireRoomOnce(roomRef.current, 'beacon');
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      expireRoomOnce(roomRef.current, 'beacon');
      if (vsTimerRef.current) window.clearTimeout(vsTimerRef.current);
    };
  }, [expireRoomOnce]);

  useEffect(() => {
    onPlayingChange?.(Boolean(room && room.status === 'playing'));
    return () => onPlayingChange?.(false);
  }, [room?.status, onPlayingChange]);

  const handleToggleAutoFlip = () => {
    setAutoFlip((prev) => {
      const next = !prev;
      savePvpAutoFlip(next);
      setManualFlip(false);
      return next;
    });
  };

  useEffect(() => {
    if (!room?.code) return;
    const unsub = transport.subscribeRoom(
      room.code,
      (incoming) => {
        setRoom((prev) => {
          if (prev && prev.code === incoming.code && incoming.seq < prev.seq) {
            return prev;
          }
          return incoming;
        });
      },
      (connected) => setSyncConnected(connected),
    );
    return unsub;
  }, [room?.code, transport]);

  useEffect(() => {
    if (!room) {
      prevMoveCountRef.current = 0;
      prevStatusRef.current = null;
      reportedFinishRef.current = null;
      setShowVsIntro(false);
      return;
    }

    const prevStatus = prevStatusRef.current;
    const prevMoves = prevMoveCountRef.current;

    if (prevStatus === 'waiting' && room.status === 'playing') {
      playStartSound();
      triggerVsIntro();
      setManualFlip(false);
      setSelectedSq(null);
    }

    if (prevStatus === 'finished' && room.status === 'playing') {
      playStartSound();
      triggerVsIntro();
      reportedFinishRef.current = null;
      timeoutClaimedSeqRef.current = null;
      setManualFlip(false);
      setSelectedSq(null);
      setLastAnim(null);
    }

    if (room.moves.length > prevMoves && room.moves.length > 0) {
      const newest = room.moves[room.moves.length - 1];
      if (newest.by !== myColor) {
        animSeqRef.current += 1;
        setLastAnim({
          from: newest.from,
          to: newest.to,
          seq: animSeqRef.current,
          isCapture: newest.san.includes('x'),
          wasDragged: false,
        });
        if (status.isCheckmate) {
          onTriggerFx?.({ isCheckmate: true });
        } else if (status.inCheck) {
          onTriggerFx?.({ isCheck: true });
        }
      }
      setSelectedSq(null);
    }

    if (room.status === 'finished' && myColor) {
      const finishKey = `${room.code}:${room.moves.length}:${room.endReason ?? 'done'}:${room.winner ?? 'd'}`;
      if (reportedFinishRef.current !== finishKey) {
        reportedFinishRef.current = finishKey;
        const phase: EndPhase =
          room.winner === null ? 'draw' : room.winner === myColor ? 'victory' : 'defeat';
        playGameOverSound(phase);
        const whiteName =
          room.hostColor === 'w' ? room.host.name : room.guest?.name ?? 'White';
        const blackName =
          room.hostColor === 'b' ? room.host.name : room.guest?.name ?? 'Black';
        const opponentName = myColor === 'w' ? blackName : whiteName;
        const myScore = myColor === 'w' ? captured.whiteScore : captured.blackScore;
        const oppScore = myColor === 'w' ? captured.blackScore : captured.whiteScore;
        const preset = getTimeControlPreset(room.timeControl);
        onMatchEnd({
          phase,
          reason: room.endReason ?? (phase === 'draw' ? 'draw' : 'checkmate'),
          movesCount: Math.ceil(room.moves.length / 2),
          subtitle:
            room.endReason === 'timeout'
              ? 'Time out'
              : room.endReason === 'agreement'
                ? 'Draw agreed'
                : room.endReason === 'resign'
                  ? phase === 'victory'
                    ? 'Other player resigned'
                    : 'You resigned'
                  : phase === 'draw'
                    ? 'Tie game'
                    : 'Checkmate',
          whiteScore: captured.whiteScore,
          blackScore: captured.blackScore,
          opponentName,
          myScore,
          oppScore,
          pvpSummary: {
            whiteName,
            blackName,
            timeLabel: preset.label,
            movesCount: Math.ceil(room.moves.length / 2),
          },
        });
      }
    }

    prevStatusRef.current = room.status;
    prevMoveCountRef.current = room.moves.length;
  }, [
    room,
    myColor,
    status.inCheck,
    status.isCheckmate,
    captured.whiteScore,
    captured.blackScore,
    onMatchEnd,
    onTriggerFx,
    triggerVsIntro,
  ]);

  useEffect(() => {
    if (!room || room.status !== 'playing' || room.baseMs <= 0) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 120);
    return () => window.clearInterval(id);
  }, [room?.code, room?.status, room?.baseMs, room?.turnStartedAt]);

  const liveClocks = useMemo(
    () => (room ? computeLiveClocks(room, nowMs) : { whiteMs: 0, blackMs: 0, activeExpired: false }),
    [room, nowMs],
  );

  useEffect(() => {
    if (!room || room.status !== 'playing' || room.baseMs <= 0 || !myColor) return;
    if (!liveClocks.activeExpired || timeoutClaimedSeqRef.current === room.seq) return;

    const elapsed = room.turnStartedAt !== null ? nowMs - room.turnStartedAt : 0;
    const remainingAtStart = room.turn === 'w' ? room.whiteTimeMs : room.blackTimeMs;
    const overdueMs = elapsed - remainingAtStart;
    const shouldClaim = room.turn === myColor || overdueMs >= 1500;
    if (!shouldClaim) return;

    timeoutClaimedSeqRef.current = room.seq;
    const winner: Color = room.turn === 'w' ? 'b' : 'w';
    const next: PvpRoomState = {
      ...room,
      status: 'finished',
      whiteTimeMs: room.turn === 'w' ? 0 : liveClocks.whiteMs,
      blackTimeMs: room.turn === 'b' ? 0 : liveClocks.blackMs,
      turnStartedAt: null,
      drawOffer: null,
      winner,
      endReason: 'timeout',
    };
    void transport.updateRoom(next, room.seq).then((res) => {
      if (res.data) setRoom(res.data);
    });
  }, [room, liveClocks, myColor, nowMs, transport]);

  useEffect(() => {
    if (movesOpen) {
      movesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [movesOpen, room?.moves.length]);

  const pushRoomState = useCallback(
    async (baseRoom: PvpRoomState, nextRoom: PvpRoomState) => {
      setRoom(nextRoom);
      const res = await transport.updateRoom(nextRoom, baseRoom.seq);
      if (res.ok && res.data) {
        setRoom(res.data);
        return true;
      }
      if (res.data) setRoom(res.data);
      else setRoom(baseRoom);
      return false;
    },
    [transport],
  );

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const name = sanitizePlayerName(displayName) || 'Player1';
    savePlayerName(name);
    setDisplayName(name);
    setLobbyError(null);
    setBusy(true);
    const myStreak = streaks.currentWinStreak > 0 ? streaks.currentWinStreak : 0;
    const res = await transport.createRoom({
      playerId,
      playerName: name,
      avatarUrl: profile?.avatarUrl ?? null,
      handle: profile?.handle ?? null,
      streak: myStreak,
      colorPref,
      timeControl,
    });
    setBusy(false);
    if (!res.ok || !res.data) {
      setLobbyError(res.error ?? 'Could not create room.');
      return;
    }
    expiredRoomCodeRef.current = null;
    finishedAtRef.current = null;
    setRoomQueryParam(res.data.code);
    setRoom(res.data);
    prevStatusRef.current = res.data.status;
    prevMoveCountRef.current = res.data.moves.length;
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleaned = sanitizeRoomCode(joinCode);
    if (cleaned.length !== 6) {
      setLobbyError('Enter a 6-letter room code.');
      return;
    }
    const name = sanitizePlayerName(displayName) || 'Player2';
    savePlayerName(name);
    setDisplayName(name);
    setLobbyError(null);
    setBusy(true);
    const myStreak = streaks.currentWinStreak > 0 ? streaks.currentWinStreak : 0;
    const res = await transport.joinRoom({
      code: cleaned,
      playerId,
      playerName: name,
      avatarUrl: profile?.avatarUrl ?? null,
      handle: profile?.handle ?? null,
      streak: myStreak,
    });
    setBusy(false);
    if (!res.ok || !res.data) {
      setLobbyError(res.error ?? 'Could not join room.');
      if (readRoomCodeFromUrl() === cleaned) {
        setRoomQueryParam(null);
      }
      return;
    }
    expiredRoomCodeRef.current = null;
    finishedAtRef.current = null;
    setRoomQueryParam(res.data.code);
    setRoom(res.data);
    if (res.data.status === 'playing') {
      playStartSound();
      triggerVsIntro();
    }
    prevStatusRef.current = res.data.status;
    prevMoveCountRef.current = res.data.moves.length;
  };

  const handleCopy = async (kind: 'code' | 'link', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey((cur) => (cur === kind ? null : cur)), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  const handleLeaveRoom = () => {
    expireRoomOnce(roomRef.current ?? room, 'async');
    setRoom(null);
    setSelectedSq(null);
    setMovesOpen(false);
    setManualFlip(false);
    setShowVsIntro(false);
    setRoomQueryParam(null);
  };

  const handleExitToMenu = () => {
    expireRoomOnce(roomRef.current ?? room, 'async');
    setRoomQueryParam(null);
    onExitToMenu();
  };

  const executeMove = useCallback(
    (from: Square, to: Square, wasDragged: boolean): boolean => {
      if (!room || room.status !== 'playing' || !myColor || room.turn !== myColor) {
        return false;
      }
      const scratch = replayMoves(room);
      const legal = scratch.moves({ square: from, verbose: true });
      const match = legal.find((m) => m.to === to);
      if (!match) return false;

      const promotion = match.flags.includes('p') ? 'q' : undefined;
      const played = scratch.move({ from, to, promotion });
      if (!played) return false;

      const now = Date.now();
      let whiteTimeMs = room.whiteTimeMs;
      let blackTimeMs = room.blackTimeMs;
      if (room.baseMs > 0) {
        const elapsed = room.turnStartedAt !== null ? Math.max(0, now - room.turnStartedAt) : 0;
        if (myColor === 'w') {
          whiteTimeMs = Math.max(0, room.whiteTimeMs - elapsed) + room.incrementMs;
        } else {
          blackTimeMs = Math.max(0, room.blackTimeMs - elapsed) + room.incrementMs;
        }
      }

      const nextStatus = getGameStatus(scratch);
      const isOver = nextStatus.isGameOver;
      const winner: Color | null = nextStatus.isCheckmate ? myColor : null;
      const endReason: EndReason | null = nextStatus.isCheckmate
        ? 'checkmate'
        : nextStatus.isDraw
          ? 'draw'
          : null;

      animSeqRef.current += 1;
      setLastAnim({
        from,
        to,
        seq: animSeqRef.current,
        isCapture: Boolean(played.captured),
        wasDragged,
      });

      if (nextStatus.isCheckmate) {
        onTriggerFx?.({ isCheckmate: true });
      } else if (nextStatus.inCheck) {
        onTriggerFx?.({ isCheck: true });
      }

      const nextRoom: PvpRoomState = {
        ...room,
        status: isOver ? 'finished' : 'playing',
        fen: scratch.fen(),
        moves: [
          ...room.moves,
          {
            from,
            to,
            ...(promotion ? { promotion } : {}),
            san: played.san,
            by: myColor,
            at: now,
          },
        ],
        turn: scratch.turn(),
        whiteTimeMs,
        blackTimeMs,
        turnStartedAt: !isOver && room.baseMs > 0 ? now : null,
        drawOffer: null,
        winner,
        endReason,
        rematchVotes: { host: false, guest: false },
      };

      setSelectedSq(null);
      void pushRoomState(room, nextRoom);
      return true;
    },
    [room, myColor, onTriggerFx, pushRoomState],
  );

  const handleOfferDraw = () => {
    if (!room || room.status !== 'playing' || !myColor) return;
    if (room.drawOffer?.from === myColor) return;
    void pushRoomState(room, { ...room, drawOffer: { from: myColor, at: Date.now() } });
  };

  const handleRespondDraw = (accept: boolean) => {
    if (!room || room.status !== 'playing' || !room.drawOffer || !myColor) return;
    if (room.drawOffer.from === myColor) return;
    if (accept) {
      void pushRoomState(room, {
        ...room,
        status: 'finished',
        turnStartedAt: null,
        drawOffer: null,
        winner: null,
        endReason: 'agreement',
      });
    } else {
      void pushRoomState(room, { ...room, drawOffer: null });
    }
  };

  const handleResign = () => {
    if (!room || room.status !== 'playing' || !myColor) return;
    const winner: Color = myColor === 'w' ? 'b' : 'w';
    void pushRoomState(room, {
      ...room,
      status: 'finished',
      turnStartedAt: null,
      drawOffer: null,
      winner,
      endReason: 'resign',
    });
  };

  const handleRematch = () => {
    if (!room || room.status !== 'finished' || !room.guest) return;
    if (hasOtherPlayerLeft(room, playerId) || isPlayerLeft(room, playerId)) return;
    const nextVotes = {
      host: isHost ? true : room.rematchVotes.host,
      guest: isGuest ? true : room.rematchVotes.guest,
    };
    if (nextVotes.host && nextVotes.guest) {
      const now = Date.now();
      const swappedHostColor: Color = room.hostColor === 'w' ? 'b' : 'w';
      void pushRoomState(room, {
        ...room,
        status: 'playing',
        hostColor: swappedHostColor,
        fen: START_FEN,
        moves: [],
        turn: 'w',
        whiteTimeMs: room.baseMs,
        blackTimeMs: room.baseMs,
        turnStartedAt: room.baseMs > 0 ? now : null,
        drawOffer: null,
        winner: null,
        endReason: null,
        rematchVotes: { host: false, guest: false },
      });
    } else {
      void pushRoomState(room, { ...room, rematchVotes: nextVotes });
    }
  };

  const orthoPieces = useMemo<OrthoBoardPiece[]>(() => {
    const out: OrthoBoardPiece[] = [];
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (cell) out.push({ square: cell.square, type: cell.type, color: cell.color });
      }
    }
    return out;
  }, [chess]);

  const isBoardInteractive = Boolean(room && room.status === 'playing' && myColor && room.turn === myColor);

  const orthoLegalTargets = useMemo(() => {
    if (!isBoardInteractive || !selectedSq) return [];
    return chess.moves({ square: selectedSq, verbose: true }).map((m) => ({
      sq: m.to,
      isCapture: Boolean(m.captured || m.flags.includes('e')),
    }));
  }, [isBoardInteractive, selectedSq, chess]);

  const handleSquareClick = useCallback(
    (sq: Square) => {
      if (!isBoardInteractive || !myColor) return;
      if (selectedSq && selectedSq !== sq) {
        const ok = executeMove(selectedSq, sq, false);
        if (ok) return;
      }
      const p = chess.get(sq);
      if (p && p.color === myColor) {
        setSelectedSq((prev) => (prev === sq ? null : sq));
      } else {
        setSelectedSq(null);
      }
    },
    [isBoardInteractive, myColor, selectedSq, chess, executeMove],
  );

  const canDragPiece = useCallback(
    (sq: Square) => {
      if (!isBoardInteractive || !myColor) return false;
      const p = chess.get(sq);
      return Boolean(p && p.color === myColor);
    },
    [isBoardInteractive, myColor, chess],
  );

  const handlePieceDrop = useCallback(
    (from: Square, to: Square) => executeMove(from, to, true),
    [executeMove],
  );

  const moveRows = useMemo(() => {
    if (!room) return [];
    const rows: { num: number; white: string; black?: string }[] = [];
    for (let i = 0; i < room.moves.length; i += 2) {
      rows.push({
        num: i / 2 + 1,
        white: room.moves[i].san,
        black: room.moves[i + 1]?.san,
      });
    }
    return rows;
  }, [room?.moves]);

  // ── 1 & 2. MAIN-MENU-STYLE LOBBY & WAITING ROOM (Live 3D Board + Arrow Switchers) ──
  if (!room || room.status === 'waiting') {
    const preset = getTimeControlPreset(room ? room.timeControl : timeControl);
    const inviteUrl = room ? buildInviteUrl(room.code) : '';
    const themeIdx = Math.max(0, THEMES.findIndex((t) => t.id === themeId));
    const setIdx = Math.max(0, PIECE_SETS.findIndex((s) => s.id === pieceSetId));
    const activeTheme = THEMES[themeIdx] ?? THEMES[0];
    const activeSet = PIECE_SETS[setIdx] ?? PIECE_SETS[0];
    const cycleTheme = (dir: -1 | 1) => {
      const next = THEMES[(themeIdx + dir + THEMES.length) % THEMES.length];
      onQuickSkinChange?.({ themeId: next.id });
    };
    const cycleSet = (dir: -1 | 1) => {
      const next = PIECE_SETS[(setIdx + dir + PIECE_SETS.length) % PIECE_SETS.length];
      onQuickSkinChange?.({ pieceSetId: next.id });
    };

    return (
      <div className="app-stage pvp-lobby-stage">
        {/* Back button sits cleanly outside the card so the menu stays uncrowded */}
        <ActionButton
          className="pvp-back-floating"
          confirm={
            room
              ? {
                  title: 'Leave room?',
                  message: 'This code stops working once you leave.',
                  confirmLabel: 'Leave',
                  variant: 'red',
                }
              : undefined
          }
          onAction={room ? handleLeaveRoom : handleExitToMenu}
          aria-label={room ? 'Back to lobby' : 'Back to menu'}
          title={room ? 'Back' : 'Menu'}
        >
          <svg viewBox="0 0 24 24" className="icon-svg" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          <span>{room ? 'Back' : 'Menu'}</span>
        </ActionButton>

        {/* Same centered isometric non-zoomable 3D board + clean Board & Set arrow switchers below */}
        <section className="board-column pvp-board-col" aria-label="Chess board preview">
          <Ortho3DBoard
            pieces={PREVIEW_PIECES}
            themeId={themeId}
            pieceSetId={pieceSetId}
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
            onSquareClick={() => {}}
          />

          {onQuickSkinChange && (
            <div className="pvp-cycle-row" aria-label="Switch board theme and piece set">
              <div className="pvp-cycle-pill">
                <button
                  type="button"
                  className="pvp-cycle-arrow"
                  onClick={() => cycleTheme(-1)}
                  aria-label="Previous board theme"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
                </button>
                <span className="pvp-cycle-label" title={activeTheme.name}>
                  <span className="pvp-cycle-swatch" aria-hidden="true">
                    {activeTheme.swatch.map((c, idx) => (
                      <span key={idx} style={{ backgroundColor: c }} />
                    ))}
                  </span>
                  <span>{activeTheme.name}</span>
                </span>
                <button
                  type="button"
                  className="pvp-cycle-arrow"
                  onClick={() => cycleTheme(1)}
                  aria-label="Next board theme"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
                </button>
              </div>

              <div className="pvp-cycle-pill">
                <button
                  type="button"
                  className="pvp-cycle-arrow"
                  onClick={() => cycleSet(-1)}
                  aria-label="Previous piece set"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
                </button>
                <span className="pvp-cycle-label" title={activeSet.name}>
                  <PieceIcon type="n" color="w" pieceSet={activeSet.id} className="pvp-cycle-piece" />
                  <span>{activeSet.name}</span>
                </span>
                <button
                  type="button"
                  className="pvp-cycle-arrow"
                  onClick={() => cycleSet(1)}
                  aria-label="Next piece set"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Sleek Main-Menu-Matched Side Panel */}
        <aside className="side-column pvp-side-col">
          <div className="play-panel pvp-menu-panel">
            <div className="pvp-menu-header">
              <div className="pvp-menu-brand">
                <span className="brawl-mode-badge">VS PLAYER</span>
              </div>

              <div className="pvp-menu-actions">
                <span
                  className={`pvp-status-dot-pill${transport.isConfigured ? ' is-online' : ''}`}
                  title={
                    transport.isConfigured
                      ? 'Online play ready'
                      : 'Plays in browser tabs'
                  }
                >
                  <span className="pvp-dot" />
                  {transport.isConfigured ? 'Online' : 'Local'}
                </span>
                {onOpenProfile && (
                  <button
                    type="button"
                    className="icon-btn pvp-profile-icon-btn"
                    onClick={onOpenProfile}
                    aria-label="Open profile"
                    title={profile ? `@${profile.handle}` : 'Sign in'}
                  >
                    {profile?.avatarUrl ? (
                      <img src={profile.avatarUrl} alt="" className="pvp-header-avatar" />
                    ) : (
                      <svg viewBox="0 0 24 24" className="icon-svg" fill="currentColor" aria-hidden="true">
                        <path d="M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zm0 2.2c-4 0-7.5 2-7.5 4.8v1.2h15V19c0-2.8-3.5-4.8-7.5-4.8z" />
                      </svg>
                    )}
                  </button>
                )}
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

            {!room ? (
              <>
                <div className="skinlab-tabs pvp-tabs" role="tablist" aria-label="Room options">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lobbyTab === 'create'}
                    className={`settings-tab-btn${lobbyTab === 'create' ? ' tab-active' : ''}`}
                    onClick={() => {
                      setLobbyTab('create');
                      setLobbyError(null);
                    }}
                  >
                    Create
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lobbyTab === 'join'}
                    className={`settings-tab-btn${lobbyTab === 'join' ? ' tab-active' : ''}`}
                    onClick={() => {
                      setLobbyTab('join');
                      setLobbyError(null);
                    }}
                  >
                    Join
                  </button>
                </div>

                <div className="pvp-field">
                  <div className="pvp-label-row">
                    <label htmlFor="pvp-name-input" className="pvp-label">
                      Your name
                    </label>
                    <span className="pvp-name-hint">Up to 8 · A-Z _ * - @</span>
                  </div>
                  <input
                    id="pvp-name-input"
                    type="text"
                    className="pvp-input"
                    placeholder="Player_1"
                    value={displayName}
                    onChange={(e) => setDisplayName(sanitizePlayerName(e.target.value))}
                  />
                </div>

                {lobbyTab === 'create' ? (
                  <form className="pvp-form" onSubmit={handleCreateRoom}>
                    <div className="pvp-field">
                      <span className="pvp-label">Side</span>
                      <div className="pvp-color-grid" role="radiogroup" aria-label="Color preference">
                        {(['white', 'random', 'black'] as ColorPreference[]).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            role="radio"
                            aria-checked={colorPref === opt}
                            className={`pvp-choice-btn${colorPref === opt ? ' is-selected' : ''}`}
                            onClick={() => setColorPref(opt)}
                          >
                            {opt === 'random' ? (
                              <span className="pvp-random-dot" aria-hidden="true" />
                            ) : (
                              <PieceIcon
                                type="k"
                                color={opt === 'white' ? 'w' : 'b'}
                                useClassicStudio
                                className="pvp-color-piece"
                              />
                            )}
                            <span>{opt === 'white' ? 'White' : opt === 'black' ? 'Black' : 'Random'}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pvp-field">
                      <span className="pvp-label">Clock</span>
                      <div className="pvp-time-grid" role="radiogroup" aria-label="Time control">
                        {TIME_CONTROLS.map((tc) => (
                          <button
                            key={tc.id}
                            type="button"
                            role="radio"
                            aria-checked={timeControl === tc.id}
                            aria-label={tc.id === 'untimed' ? 'Untimed' : `${tc.label} ${tc.subLabel}`.trim()}
                            title={tc.id === 'untimed' ? 'Untimed' : undefined}
                            className={`pvp-time-btn${tc.id === 'untimed' ? ' is-untimed' : ''}${timeControl === tc.id ? ' is-selected' : ''}`}
                            onClick={() => setTimeControl(tc.id)}
                          >
                            <span className="pvp-time-main">{tc.label}</span>
                            {tc.subLabel && <span className="pvp-time-sub">{tc.subLabel}</span>}
                          </button>
                        ))}
                      </div>
                    </div>

                    {lobbyError && <p className="pvp-error">{lobbyError}</p>}

                    <button type="submit" className="btn-play pvp-submit-btn" disabled={busy}>
                      {busy ? 'Creating...' : 'Create Room'}
                    </button>
                  </form>
                ) : (
                  <form className="pvp-form" onSubmit={handleJoinRoom}>
                    <div className="pvp-field">
                      <label htmlFor="pvp-code-input" className="pvp-label">
                        Room code
                      </label>
                      <input
                        id="pvp-code-input"
                        type="text"
                        className="pvp-input pvp-code-input"
                        placeholder="ABC234"
                        maxLength={6}
                        autoCapitalize="characters"
                        value={joinCode}
                        onChange={(e) => setJoinCode(sanitizeRoomCode(e.target.value))}
                      />
                    </div>

                    {lobbyError && <p className="pvp-error">{lobbyError}</p>}

                    <button
                      type="submit"
                      className="btn-play pvp-submit-btn"
                      disabled={busy || joinCode.length !== 6}
                    >
                      {busy ? 'Joining...' : 'Join Room'}
                    </button>
                  </form>
                )}
              </>
            ) : (
              /* Clean Waiting Room inside the exact same side rail */
              <div className="pvp-wait-body">
                <div className="pvp-room-code-box">
                  <span className="pvp-room-code-label">{preset.label} · Share code</span>
                  <div className="pvp-room-code-val">{room.code}</div>
                  <div className="pvp-copy-row">
                    <button
                      type="button"
                      className="btn-secondary pvp-copy-btn"
                      onClick={() => handleCopy('code', room.code)}
                    >
                      {copiedKey === 'code' ? 'Copied!' : 'Copy Code'}
                    </button>
                    <button
                      type="button"
                      className="btn-play-solid pvp-copy-btn"
                      onClick={() => handleCopy('link', inviteUrl)}
                    >
                      {copiedKey === 'link' ? 'Copied!' : 'Copy Link'}
                    </button>
                  </div>
                </div>

                <div className="pvp-seats-list">
                  <div className="pvp-seat-row is-ready">
                    <PieceIcon type="k" color={room.hostColor} useClassicStudio className="pvp-seat-piece" />
                    <span className="pvp-seat-name">{room.host.name}</span>
                    <span className="pvp-seat-tag">{room.hostColor === 'w' ? 'White' : 'Black'}</span>
                  </div>

                  <div className="pvp-vs-divider" aria-hidden="true">
                    <span>VS</span>
                  </div>

                  <div className="pvp-seat-row is-waiting">
                    <PieceIcon
                      type="k"
                      color={room.hostColor === 'w' ? 'b' : 'w'}
                      useClassicStudio
                      className="pvp-seat-piece"
                    />
                    <span className="pvp-seat-name">Waiting for friend...</span>
                    <span className="pvp-wait-dot" aria-hidden="true" />
                  </div>
                </div>

                {!transport.isConfigured && (
                  <p className="pvp-helper-note">
                    Open the invite link in another tab to test right now.
                  </p>
                )}

                <ActionButton
                  className="btn-secondary pvp-leave-btn"
                  confirm={{
                    title: 'Leave room?',
                    message: 'Your room code will close.',
                    confirmLabel: 'Leave',
                    variant: 'red',
                  }}
                  onAction={handleLeaveRoom}
                >
                  Cancel Room
                </ActionButton>
              </div>
            )}
          </div>
        </aside>
      </div>
    );
  }

  // ── 3. LIVE MATCH (Full-Viewport 3D Board Matching Solo Aesthetic) ───────────
  const whitePlayer = room.hostColor === 'w' ? room.host : room.guest;
  const blackPlayer = room.hostColor === 'b' ? room.host : room.guest;
  const baseFlipped = autoFlip ? room.turn === 'b' : myColor === 'b';
  const flipped = manualFlip ? !baseFlipped : baseFlipped;

  const topColor: Color = flipped ? 'w' : 'b';
  const bottomColor: Color = flipped ? 'b' : 'w';
  const topPlayer = topColor === 'w' ? whitePlayer : blackPlayer;
  const bottomPlayer = bottomColor === 'w' ? whitePlayer : blackPlayer;
  const topScore = topColor === 'w' ? captured.whiteScore : captured.blackScore;
  const bottomScore = bottomColor === 'w' ? captured.whiteScore : captured.blackScore;
  const topAdv = topColor === 'w' ? captured.whiteAdvantage : captured.blackAdvantage;
  const bottomAdv = bottomColor === 'w' ? captured.whiteAdvantage : captured.blackAdvantage;
  const topClockMs = topColor === 'w' ? liveClocks.whiteMs : liveClocks.blackMs;
  const bottomClockMs = bottomColor === 'w' ? liveClocks.whiteMs : liveClocks.blackMs;

  const opponentOfferedDraw = Boolean(
    room.status === 'playing' && room.drawOffer && myColor && room.drawOffer.from !== myColor,
  );
  const iOfferedDraw = Boolean(
    room.status === 'playing' && room.drawOffer && myColor && room.drawOffer.from === myColor,
  );
  const myRematchVote = isHost ? room.rematchVotes.host : room.rematchVotes.guest;
  const lastMove = room.moves.length > 0 ? room.moves[room.moves.length - 1] : null;
  const showTimedClocks = room.baseMs > 0;
  const presetLabel = getTimeControlPreset(room.timeControl).label;

  // ── 3. UNIFIED DRAMATIC END SCREEN OVER FULL-BLEED FINAL 3D BOARD ──────────
  if (room.status === 'finished') {
    const phase: EndPhase =
      room.winner === null ? 'draw' : room.winner === myColor ? 'victory' : 'defeat';
    const victorName =
      room.winner === null
        ? null
        : room.winner === 'w'
          ? whitePlayer?.name ?? 'White'
          : blackPlayer?.name ?? 'Black';
    const otherLeft = hasOtherPlayerLeft(room, playerId);
    const finishTimeKey = `${room.code}:${room.moves.length}:${room.endReason ?? ''}`;
    if (!finishedAtRef.current || finishedAtRef.current.key !== finishTimeKey) {
      finishedAtRef.current = {
        key: finishTimeKey,
        at:
          room.moves.length > 0
            ? Math.max(room.updatedAt, room.moves[room.moves.length - 1].at)
            : room.updatedAt,
      };
    }
    const startedAt = room.moves.length > 0 ? room.moves[0].at : room.createdAt;
    const endedAt = finishedAtRef.current.at;
    const totalSec = Math.max(0, Math.round((endedAt - startedAt) / 1000));
    const durationLabel = `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;
    const opponentRematchVote = isHost ? room.rematchVotes.guest : room.rematchVotes.host;
    const rematchText = otherLeft
      ? 'Code Expired'
      : myRematchVote
        ? 'Waiting...'
        : opponentRematchVote
          ? 'Accept Rematch'
          : 'Rematch';
    const endSubtitle = otherLeft
      ? 'Other player left'
      : room.endReason === 'timeout'
        ? 'Time out'
        : room.endReason === 'agreement'
          ? 'Draw agreed'
          : room.endReason === 'resign'
            ? phase === 'victory'
              ? 'Other player resigned'
              : 'You resigned'
            : phase === 'draw'
              ? 'Tie game'
              : 'Checkmate';

    return (
      <div className="app-stage stage-solo-fullscreen">
        {/* Full-bleed 100vw x 100dvh final 3D position (zero square canvas corners!) */}
        <section className="solo-board-hero" aria-label="Final match position">
          <Ortho3DBoard
            pieces={orthoPieces}
            themeId={themeId}
            pieceSetId={pieceSetId}
            flipped={flipped}
            cameraAngle={cameraAngle}
            selectedSquare={null}
            legalTargets={[]}
            lastFrom={lastMove?.from ?? null}
            lastTo={lastMove?.to ?? null}
            checkedSquare={status.checkedSquare}
            checkmateSquare={status.isCheckmate ? status.checkedSquare : null}
            showPaths={false}
            hintMoves={[]}
            onSquareClick={() => {}}
          />
        </section>

        <EndScreen
          open
          phase={phase}
          reason={room.endReason ?? (phase === 'draw' ? 'draw' : 'checkmate')}
          movesCount={Math.ceil(room.moves.length / 2)}
          subtitle={endSubtitle}
          hasBoardBackdrop
          pvpSummary={{
            whiteName: whitePlayer?.name ?? 'White',
            blackName: blackPlayer?.name ?? 'Black',
            victorName,
            timeLabel: presetLabel,
            durationLabel,
            movesCount: Math.ceil(room.moves.length / 2),
          }}
          rematchLabel={rematchText}
          rematchDisabled={myRematchVote || otherLeft}
          onRematch={handleRematch}
          onNewGame={handleLeaveRoom}
          onMenu={handleExitToMenu}
          season={season}
          streaks={streaks}
          fxConfig={fxConfig}
          whiteScore={captured.whiteScore}
          blackScore={captured.blackScore}
          onContinue={otherLeft ? handleLeaveRoom : handleRematch}
        />
      </div>
    );
  }

  return (
    <div className="app-stage stage-solo-fullscreen">
      {/* Fixed-palette VS face-off (Nunito font, circular accents, tapered bolts, animated flame) */}
      {showVsIntro && (
        <div
          className="vsf-overlay"
          onClick={() => setShowVsIntro(false)}
          role="presentation"
          aria-label={`${whitePlayer?.name ?? 'White'} versus ${blackPlayer?.name ?? 'Black'}`}
        >
          {/* Home-screen dotted matrix + circular radar rings + soft ambient glow */}
          <div className="vsf-dots-bg" aria-hidden="true" />
          <div className="vsf-circles-bg" aria-hidden="true">
            <span className="vsf-ring vsf-ring-1" />
            <span className="vsf-ring vsf-ring-2" />
            <span className="vsf-ring vsf-ring-3" />
          </div>

          {/* Tapered electric-cyan lightning bolts (thick at edges -> thin razor tips into VS) */}
          <svg className="vsf-bolts-svg" viewBox="0 0 1280 720" preserveAspectRatio="none" aria-hidden="true">
            <polygon
              points="0,118 176,222 194,198 378,298 394,278 640,398 640,402 396,294 382,314 196,226 178,252 0,180"
              fill="#5ce6ff"
            />
            <polygon
              points="0,664 182,554 202,578 386,478 404,498 640,402 640,406 408,510 390,492 204,606 184,584 0,720"
              fill="#5ce6ff"
            />
            <polygon
              points="1280,118 1104,222 1086,198 902,298 886,278 640,398 640,402 884,294 898,314 1084,226 1102,252 1280,180"
              fill="#5ce6ff"
            />
            <polygon
              points="1280,664 1098,554 1078,578 894,478 876,498 640,402 640,406 872,510 890,492 1076,606 1096,584 1280,720"
              fill="#5ce6ff"
            />
          </svg>

          {/* Clean padded top row: circular avatar | title | circular avatar */}
          <div className="vsf-top-row">
            <div className="vsf-corner-pic vsf-corner-left">
              <img
                src={whitePlayer?.avatarUrl || DEFAULT_WHITE_AVATAR}
                alt=""
                className="vsf-corner-img"
              />
            </div>

            <div className="vsf-headline">
              {room.timeControl === 'untimed' ? 'Match Start' : `${presetLabel} Match`}
            </div>

            <div className="vsf-corner-pic vsf-corner-right">
              <img
                src={blackPlayer?.avatarUrl || DEFAULT_BLACK_AVATAR}
                alt=""
                className="vsf-corner-img"
              />
            </div>
          </div>

          {/* Anchored 3-column symmetric face-off grid */}
          <div className="vsf-stage-grid">
            <div className="vsf-player vsf-player-left">
              <div className="vsf-hex-frame hex-slate">
                <img
                  src={whitePlayer?.avatarUrl || DEFAULT_WHITE_AVATAR}
                  alt=""
                  className="vsf-hex-img"
                />
              </div>
              <div className="vsf-player-meta">
                <span className="vsf-player-name">{whitePlayer?.name ?? 'White'}</span>
                <span className="vsf-player-sub">
                  <span>{whitePlayer?.handle ? `@${whitePlayer.handle}` : 'White'}</span>
                  <span className="vsf-streak-badge">
                    <CrownIcon className="vsf-streak-svg" />
                    {whitePlayer?.streak ?? 0}
                  </span>
                </span>
              </div>
            </div>

            {/* Animated multi-tongue flame + Nunito VS emblem */}
            <div className="vsf-center-burst" aria-hidden="true">
              <span className="vsf-ember vsf-e1" />
              <span className="vsf-ember vsf-e2" />
              <span className="vsf-ember vsf-e3" />
              <span className="vsf-ember vsf-e4" />
              <svg viewBox="0 0 260 320" className="vsf-flame-svg">
                <path
                  className="vsf-flame-outer"
                  d="M130 18 C104 68 156 92 128 134 C102 102 70 128 84 166 C48 174 38 220 66 254 C92 288 168 292 198 250 C228 208 210 156 176 136 C194 102 178 60 152 44 C158 70 144 90 130 18Z"
                  fill="#ef5a24"
                />
                <path
                  className="vsf-flame-mid"
                  d="M132 76 C116 112 150 130 130 162 C112 142 92 162 100 188 C78 198 78 236 102 256 C126 274 166 266 178 236 C192 204 176 174 156 160 C166 136 154 108 132 76Z"
                  fill="#ff8a2b"
                />
                <ellipse
                  className="vsf-flame-core"
                  cx="130"
                  cy="222"
                  rx="36"
                  ry="42"
                  fill="#ffe066"
                  opacity="0.72"
                />
              </svg>
              <span className="vsf-vs-text">VS</span>
            </div>

            <div className="vsf-player vsf-player-right">
              <div className="vsf-player-meta vsf-meta-right">
                <span className="vsf-player-name">{blackPlayer?.name ?? 'Black'}</span>
                <span className="vsf-player-sub vsf-sub-right">
                  <span className="vsf-streak-badge">
                    <CrownIcon className="vsf-streak-svg" />
                    {blackPlayer?.streak ?? 0}
                  </span>
                  <span>{blackPlayer?.handle ? `@${blackPlayer.handle}` : 'Black'}</span>
                </span>
              </div>
              <div className="vsf-hex-frame hex-violet">
                <img
                  src={blackPlayer?.avatarUrl || DEFAULT_BLACK_AVATAR}
                  alt=""
                  className="vsf-hex-img"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="solo-hud-shell">
        <header className="solo-hud-top">
          <div className="solo-trays-group pvp-chips-group" aria-label="Players and clocks">
            {[
              {
                color: topColor,
                name: topPlayer?.name ?? 'Opponent',
                score: topScore,
                adv: topAdv,
                clockMs: topClockMs,
                active: room.status === 'playing' && room.turn === topColor,
              },
              {
                color: bottomColor,
                name: bottomPlayer?.name ?? 'You',
                score: bottomScore,
                adv: bottomAdv,
                clockMs: bottomClockMs,
                active: room.status === 'playing' && room.turn === bottomColor,
              },
            ].map((p) => (
              <div
                key={p.color}
                className={[
                  'pile-tray',
                  'pvp-player-chip',
                  p.color === 'w' ? 'pile-owner-white' : 'pile-owner-black',
                  p.active ? 'pile-turn-active' : room.status === 'playing' ? 'pile-turn-inactive' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <div className="pile-owner-emblem" aria-hidden="true">
                  <PieceIcon type="k" color={p.color} useClassicStudio className="pile-emblem-svg" />
                </div>
                <span className="pvp-chip-name">{p.name}</span>
                <div className={`tray-score-header${p.adv > 0 ? ' header-leading' : ''}`}>
                  <span className="tray-multiplier">
                    <span className="mult-sym">×</span>
                    <span className="mult-val">{p.score}</span>
                  </span>
                </div>
                {showTimedClocks && (
                  <span
                    className={`pvp-clock-val${p.active ? ' is-running' : ''}${p.clockMs < 20_000 ? ' is-low' : ''}`}
                  >
                    {formatClock(p.clockMs)}
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="solo-hud-center">
            {opponentOfferedDraw ? (
              <div className="pvp-draw-banner" role="alert">
                <span className="pvp-draw-text">Draw?</span>
                <button
                  type="button"
                  className="pvp-draw-accept"
                  onClick={() => handleRespondDraw(true)}
                >
                  Accept
                </button>
                <button
                  type="button"
                  className="pvp-draw-decline"
                  onClick={() => handleRespondDraw(false)}
                >
                  No
                </button>
              </div>
            ) : status.inCheck ? (
              <div
                className="solo-grade-pill is-check"
                style={{ backgroundColor: themeFx.checkBg, color: themeFx.checkText }}
              >
                <span className="solo-grade-label">Check!</span>
              </div>
            ) : iOfferedDraw ? (
              <div
                className="solo-grade-pill"
                style={{ backgroundColor: themeFx.bestBg, color: themeFx.bestText }}
              >
                <span className="solo-grade-label">Draw sent</span>
              </div>
            ) : (
              !syncConnected && (
                <div
                  className="solo-grade-pill"
                  style={{ backgroundColor: themeFx.missBg, color: themeFx.missText }}
                >
                  <span className="solo-grade-label">Reconnecting...</span>
                </div>
              )
            )}
          </div>

          <div className="solo-hud-right">
            <span className="pvp-room-mini-tag" title="Room code">
              {room.code}
            </span>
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
                      {moveRows.map((row, idx) => {
                        const isLastWhite = idx === moveRows.length - 1 && !row.black;
                        const isLastBlack = idx === moveRows.length - 1 && Boolean(row.black);
                        return (
                          <div className="move-row" key={row.num}>
                            <span className="move-num">{row.num}.</span>
                            <span className={`move-san${isLastWhite ? ' move-latest' : ''}`}>
                              <span>{row.white}</span>
                            </span>
                            <span className={`move-san${isLastBlack ? ' move-latest' : ''}`}>
                              {row.black && <span>{row.black}</span>}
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

            {onOpenSkinLab && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => onOpenSkinLab('themes')}
                aria-label="Switch board theme or pieces"
                title="Board & Pieces"
              >
                <svg viewBox="0 0 24 24" className="icon-svg" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                  <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                  <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                  <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                  <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
                </svg>
              </button>
            )}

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
        </header>

        <section className="solo-board-hero" aria-label="Chess board">
          <Ortho3DBoard
            pieces={orthoPieces}
            themeId={themeId}
            pieceSetId={pieceSetId}
            flipped={flipped}
            cameraAngle={cameraAngle}
            selectedSquare={selectedSq}
            legalTargets={orthoLegalTargets}
            lastFrom={lastMove?.from ?? null}
            lastTo={lastMove?.to ?? null}
            checkedSquare={status.checkedSquare}
            checkmateSquare={status.isCheckmate ? status.checkedSquare : null}
            showPaths={showPaths}
            hintMoves={[]}
            anim={lastAnim ?? undefined}
            canDragPiece={canDragPiece}
            onSquareClick={handleSquareClick}
            onPieceDrop={handlePieceDrop}
          />
        </section>

        <footer className="solo-hud-bottom">
            <div className="solo-dock-pill">
              <button
                type="button"
                className="btn-icon-action"
                onClick={() => setManualFlip((f) => !f)}
                aria-label="Flip board"
                title="Flip board"
              >
                <svg viewBox="0 0 24 24" className="action-icon-svg" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 2l4 4-4 4" />
                  <path d="M3 11V9a3 3 0 0 1 3-3h15" />
                  <path d="M7 22l-4-4 4-4" />
                  <path d="M21 13v2a3 3 0 0 1-3 3H3" />
                </svg>
              </button>
              <button
                type="button"
                className={`btn-icon-action btn-angle-toggle${cameraAngle === 'front' ? ' btn-guidance-active' : ''}`}
                onClick={() => setCameraAngle((a) => (a === 'iso' ? 'front' : 'iso'))}
                aria-pressed={cameraAngle === 'front'}
                aria-label={cameraAngle === 'front' ? 'Angled view' : 'Flat view'}
                title={cameraAngle === 'front' ? 'Angled view' : 'Flat view'}
              >
                <svg viewBox="0 0 24 24" className="action-icon-svg" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </button>
              <button
                type="button"
                className={`btn-icon-action${autoFlip ? ' btn-guidance-active' : ''}`}
                onClick={handleToggleAutoFlip}
                aria-pressed={autoFlip}
                aria-label={autoFlip ? 'Turn off auto-flip' : 'Turn on auto-flip'}
                title={autoFlip ? 'Auto-flip ON' : 'Auto-flip OFF'}
              >
                <svg viewBox="0 0 24 24" className="action-icon-svg" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <polyline points="21 3 21 9 15 9" />
                </svg>
              </button>
              <span className="solo-dock-sep" aria-hidden="true" />
              <ActionButton
                className="btn-secondary btn-dock-text"
                disabled={iOfferedDraw || opponentOfferedDraw}
                confirm={{
                  title: 'Offer a draw?',
                  message: 'The other player can accept or say no.',
                  confirmLabel: 'Offer Draw',
                  variant: 'green',
                }}
                onAction={handleOfferDraw}
              >
                {iOfferedDraw ? 'Sent' : 'Draw'}
              </ActionButton>
              <ActionButton
                className="btn-secondary btn-dock-text btn-dock-resign"
                confirm={{
                  title: 'Resign match?',
                  message: 'The other player wins.',
                  confirmLabel: 'Resign',
                  variant: 'red',
                }}
                onAction={handleResign}
              >
                Resign
              </ActionButton>
            </div>
        </footer>
      </div>
    </div>
  );
};
