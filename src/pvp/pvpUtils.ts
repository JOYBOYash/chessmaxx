import type { Color } from 'chess.js';
import type { ColorPreference, PvpRoomState, TimeControlId, TimeControlPreset } from './types';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PLAYER_ID_KEY = 'chess-maxx-pvp-player-id';
const PLAYER_NAME_KEY = 'chess-maxx-pvp-player-name';
const AUTO_FLIP_KEY = 'chess-maxx-pvp-auto-flip';

export const TIME_CONTROLS: TimeControlPreset[] = [
  { id: 'untimed', label: 'Untimed', subLabel: 'Relaxed', baseMs: 0, incrementMs: 0 },
  { id: '3+0', label: '3 min', subLabel: 'Blitz', baseMs: 3 * 60_000, incrementMs: 0 },
  { id: '3+2', label: '3+2', subLabel: '+2s', baseMs: 3 * 60_000, incrementMs: 2_000 },
  { id: '5+0', label: '5 min', subLabel: 'Standard', baseMs: 5 * 60_000, incrementMs: 0 },
  { id: '5+3', label: '5+3', subLabel: '+3s', baseMs: 5 * 60_000, incrementMs: 3_000 },
  { id: '10+0', label: '10 min', subLabel: 'Rapid', baseMs: 10 * 60_000, incrementMs: 0 },
  { id: '10+5', label: '10+5', subLabel: '+5s', baseMs: 10 * 60_000, incrementMs: 5_000 },
];

export function getTimeControlPreset(id: TimeControlId): TimeControlPreset {
  return TIME_CONTROLS.find((t) => t.id === id) ?? TIME_CONTROLS[3];
}

export function generateRoomCode(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
  }
  return out;
}

export function sanitizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6);
}

export const PLAYER_NAME_MAX = 8;

/**
 * Allows only English letters (A-Z, a-z) and `_`, `*`, `-`, `@` up to 8 characters.
 */
export function sanitizePlayerName(raw: string): string {
  return raw.replace(/[^A-Za-z_*@-]/g, '').slice(0, PLAYER_NAME_MAX);
}

export function resolveHostColor(pref: ColorPreference): Color {
  if (pref === 'white') return 'w';
  if (pref === 'black') return 'b';
  return Math.random() < 0.5 ? 'w' : 'b';
}

/**
 * Per-tab session ID so opening two browser tabs lets one host and one join
 * the same room seamlessly during testing.
 */
export function getOrCreatePlayerId(): string {
  if (typeof window === 'undefined') return 'player-ssr';
  try {
    const existing = window.sessionStorage.getItem(PLAYER_ID_KEY);
    if (existing) return existing;
    const id = `p-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
    window.sessionStorage.setItem(PLAYER_ID_KEY, id);
    return id;
  } catch {
    return `p-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function loadPlayerName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return sanitizePlayerName(window.localStorage.getItem(PLAYER_NAME_KEY) ?? '');
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLAYER_NAME_KEY, sanitizePlayerName(name));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPvpAutoFlip(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(AUTO_FLIP_KEY) === '1';
  } catch {
    return false;
  }
}

export function savePvpAutoFlip(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTO_FLIP_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage quota errors
  }
}

export function formatClock(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  if (clamped < 10_000) {
    const sec = Math.floor(clamped / 1000);
    const tenths = Math.floor((clamped % 1000) / 100);
    return `0:0${sec}.${tenths}`;
  }
  const totalSec = Math.ceil(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function computeLiveClocks(
  room: PvpRoomState,
  nowMs: number,
): { whiteMs: number; blackMs: number; activeExpired: boolean } {
  if (room.baseMs <= 0) {
    return { whiteMs: 0, blackMs: 0, activeExpired: false };
  }
  let whiteMs = room.whiteTimeMs;
  let blackMs = room.blackTimeMs;
  if (room.status === 'playing' && room.turnStartedAt !== null) {
    const elapsed = Math.max(0, nowMs - room.turnStartedAt);
    if (room.turn === 'w') {
      whiteMs = Math.max(0, room.whiteTimeMs - elapsed);
    } else {
      blackMs = Math.max(0, room.blackTimeMs - elapsed);
    }
  }
  const activeExpired =
    room.status === 'playing' &&
    ((room.turn === 'w' && whiteMs <= 0) || (room.turn === 'b' && blackMs <= 0));
  return { whiteMs, blackMs, activeExpired };
}

export function readRoomCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('room');
    if (!raw) return null;
    const cleaned = sanitizeRoomCode(raw);
    return cleaned.length === 6 ? cleaned : null;
  } catch {
    return null;
  }
}

export function buildInviteUrl(code: string): string {
  if (typeof window === 'undefined') return `/pvp?room=${code}`;
  return `${window.location.origin}/pvp?room=${code}`;
}

export function isRoomExpired(room: PvpRoomState): boolean {
  if (room.status === 'finished') return true;
  if (!room.host.connected) return true;
  if (room.guest && !room.guest.connected) return true;
  return false;
}

export function isPlayerLeft(room: PvpRoomState, playerId: string): boolean {
  if (room.host.id === playerId) return !room.host.connected;
  if (room.guest?.id === playerId) return !room.guest.connected;
  return false;
}

export function hasOtherPlayerLeft(room: PvpRoomState, playerId: string): boolean {
  if (room.host.id === playerId) return Boolean(room.guest && !room.guest.connected);
  if (room.guest?.id === playerId) return !room.host.connected;
  return false;
}

/**
 * Produces the expired room state when either player leaves the room.
 * Leaves room tombstoned as finished + connected:false so the 6-letter code
 * cannot be joined or reused again.
 */
export function buildExpiredRoomState(
  room: PvpRoomState,
  playerId: string,
  now = Date.now(),
): PvpRoomState {
  const isHost = room.host.id === playerId;
  const isGuest = room.guest?.id === playerId;
  const wasPlaying = room.status === 'playing';
  const leavingColor: Color | null = isHost
    ? room.hostColor
    : isGuest
      ? room.hostColor === 'w'
        ? 'b'
        : 'w'
      : null;
  const otherColor: Color | null = leavingColor
    ? leavingColor === 'w'
      ? 'b'
      : 'w'
    : null;

  return {
    ...room,
    status: 'finished',
    host: isHost ? { ...room.host, connected: false } : room.host,
    guest: isGuest && room.guest ? { ...room.guest, connected: false } : room.guest,
    turnStartedAt: null,
    drawOffer: null,
    winner: wasPlaying && room.guest && otherColor ? otherColor : room.winner,
    endReason: wasPlaying && room.guest ? 'resign' : room.endReason,
    rematchVotes: { host: false, guest: false },
    updatedAt: now,
  };
}

export function buildInitialRoomState(params: {
  code: string;
  hostId: string;
  hostName: string;
  hostColor: Color;
  timeControl: TimeControlId;
  now?: number;
}): PvpRoomState {
  const preset = getTimeControlPreset(params.timeControl);
  const now = params.now ?? Date.now();
  return {
    code: params.code,
    status: 'waiting',
    seq: 1,
    timeControl: preset.id,
    baseMs: preset.baseMs,
    incrementMs: preset.incrementMs,
    hostColor: params.hostColor,
    host: { id: params.hostId, name: params.hostName, connected: true },
    guest: null,
    fen: START_FEN,
    moves: [],
    turn: 'w',
    whiteTimeMs: preset.baseMs,
    blackTimeMs: preset.baseMs,
    turnStartedAt: null,
    drawOffer: null,
    winner: null,
    endReason: null,
    rematchVotes: { host: false, guest: false },
    createdAt: now,
    updatedAt: now,
  };
}
