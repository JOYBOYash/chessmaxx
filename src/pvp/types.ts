import type { Color, PieceSymbol, Square } from 'chess.js';
import type { EndReason } from '../utils/endQuotes';

export type TimeControlId =
  | 'untimed'
  | '3+0'
  | '3+2'
  | '5+0'
  | '5+3'
  | '10+0'
  | '10+5';

export interface TimeControlPreset {
  id: TimeControlId;
  label: string;
  subLabel: string;
  baseMs: number;
  incrementMs: number;
}

export type ColorPreference = 'white' | 'black' | 'random';

export type PvpRoomStatus = 'waiting' | 'playing' | 'finished';

export interface PvpPlayerSlot {
  id: string;
  name: string;
  connected: boolean;
  avatarUrl?: string | null;
  handle?: string | null;
  streak?: number;
}

export interface PvpMoveEntry {
  from: Square;
  to: Square;
  promotion?: PieceSymbol;
  san: string;
  by: Color;
  at: number;
}

export interface PvpDrawOffer {
  from: Color;
  at: number;
}

export interface PvpRematchVotes {
  host: boolean;
  guest: boolean;
}

export interface PvpRoomState {
  code: string;
  status: PvpRoomStatus;
  seq: number;
  timeControl: TimeControlId;
  baseMs: number;
  incrementMs: number;
  hostColor: Color;
  host: PvpPlayerSlot;
  guest: PvpPlayerSlot | null;
  fen: string;
  moves: PvpMoveEntry[];
  turn: Color;
  whiteTimeMs: number;
  blackTimeMs: number;
  turnStartedAt: number | null;
  drawOffer: PvpDrawOffer | null;
  winner: Color | null;
  endReason: EndReason | null;
  rematchVotes: PvpRematchVotes;
  createdAt: number;
  updatedAt: number;
}

export interface CreateRoomParams {
  playerId: string;
  playerName: string;
  avatarUrl?: string | null;
  handle?: string | null;
  streak?: number;
  colorPref: ColorPreference;
  timeControl: TimeControlId;
}

export interface JoinRoomParams {
  code: string;
  playerId: string;
  playerName: string;
  avatarUrl?: string | null;
  handle?: string | null;
  streak?: number;
}

export interface PvpTransportResult<T> {
  ok: boolean;
  data?: T;
  conflict?: boolean;
  error?: string;
}

export type PvpTransportKind = 'supabase' | 'local-preview';

export interface PvpTransport {
  kind: PvpTransportKind;
  isConfigured: boolean;
  createRoom: (params: CreateRoomParams) => Promise<PvpTransportResult<PvpRoomState>>;
  joinRoom: (params: JoinRoomParams) => Promise<PvpTransportResult<PvpRoomState>>;
  getRoom: (code: string) => Promise<PvpTransportResult<PvpRoomState>>;
  updateRoom: (
    next: PvpRoomState,
    expectedSeq: number,
  ) => Promise<PvpTransportResult<PvpRoomState>>;
  expireRoom: (
    room: PvpRoomState,
    playerId: string,
  ) => Promise<PvpTransportResult<PvpRoomState>>;
  expireRoomBeacon: (room: PvpRoomState, playerId: string) => void;
  subscribeRoom: (
    code: string,
    onUpdate: (room: PvpRoomState) => void,
    onStatus?: (connected: boolean) => void,
  ) => () => void;
}
