import type {
  CreateRoomParams,
  JoinRoomParams,
  PvpRoomState,
  PvpTransport,
  PvpTransportResult,
} from './types';
import {
  buildExpiredRoomState,
  buildInitialRoomState,
  generateRoomCode,
  isPlayerLeft,
  isRoomExpired,
  resolveHostColor,
  sanitizePlayerName,
  sanitizeRoomCode,
} from './pvpUtils';

const ROOM_STORAGE_PREFIX = 'chess-maxx-pvp-room:';
const CHANNEL_NAME = 'chess-maxx-pvp-sync';

function readStoredRoom(code: string): PvpRoomState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${ROOM_STORAGE_PREFIX}${code}`);
    if (!raw) return null;
    return JSON.parse(raw) as PvpRoomState;
  } catch {
    return null;
  }
}

function writeStoredRoom(room: PvpRoomState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${ROOM_STORAGE_PREFIX}${room.code}`, JSON.stringify(room));
  } catch {
    // Ignore storage quota errors
  }
}

function postChannelUpdate(room: PvpRoomState): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.postMessage({ type: 'room-update', room });
    ch.close();
  } catch {
    // Ignore if BroadcastChannel is unavailable
  }
}

/**
 * Zero-setup local transport backed by localStorage + BroadcastChannel.
 * Lets two browser tabs on the same device host and play a real-time room
 * while Supabase keys are not yet configured.
 */
export function createLocalPreviewTransport(): PvpTransport {
  return {
    kind: 'local-preview',
    isConfigured: false,

    async createRoom(params: CreateRoomParams): Promise<PvpTransportResult<PvpRoomState>> {
      const playerName = sanitizePlayerName(params.playerName) || 'Host';
      let code = generateRoomCode();
      for (let i = 0; i < 6 && readStoredRoom(code); i++) {
        code = generateRoomCode();
      }
      const room = buildInitialRoomState({
        code,
        hostId: params.playerId,
        hostName: playerName,
        hostColor: resolveHostColor(params.colorPref),
        timeControl: params.timeControl,
      });
      room.host = {
        ...room.host,
        avatarUrl: params.avatarUrl ?? null,
        handle: params.handle ?? null,
        streak: params.streak ?? 0,
      };
      writeStoredRoom(room);
      postChannelUpdate(room);
      return { ok: true, data: room };
    },

    async joinRoom(params: JoinRoomParams): Promise<PvpTransportResult<PvpRoomState>> {
      const code = sanitizeRoomCode(params.code);
      if (code.length !== 6) {
        return { ok: false, error: 'Enter a 6-letter room code.' };
      }
      const existing = readStoredRoom(code);
      if (!existing) {
        return { ok: false, error: 'Room not found. Check the code and try again.' };
      }
      if (isRoomExpired(existing)) {
        return { ok: false, error: 'This room code expired.' };
      }
      if (existing.status !== 'waiting' || existing.guest !== null) {
        return { ok: false, error: 'This code was already used.' };
      }
      if (existing.host.id === params.playerId) {
        return { ok: false, error: 'You already opened this room.' };
      }
      const playerName = sanitizePlayerName(params.playerName) || 'Guest';
      const now = Date.now();
      const updated: PvpRoomState = {
        ...existing,
        guest: {
          id: params.playerId,
          name: playerName,
          connected: true,
          avatarUrl: params.avatarUrl ?? null,
          handle: params.handle ?? null,
          streak: params.streak ?? 0,
        },
        status: 'playing',
        turnStartedAt: existing.baseMs > 0 ? now : null,
        seq: existing.seq + 1,
        updatedAt: now,
      };
      writeStoredRoom(updated);
      postChannelUpdate(updated);
      return { ok: true, data: updated };
    },

    async getRoom(code: string): Promise<PvpTransportResult<PvpRoomState>> {
      const clean = sanitizeRoomCode(code);
      const room = readStoredRoom(clean);
      if (!room) return { ok: false, error: 'Room not found.' };
      return { ok: true, data: room };
    },

    async updateRoom(
      next: PvpRoomState,
      expectedSeq: number,
    ): Promise<PvpTransportResult<PvpRoomState>> {
      const current = readStoredRoom(next.code);
      if (!current) return { ok: false, error: 'Room not found.' };
      if (current.seq !== expectedSeq) {
        return { ok: false, conflict: true, data: current, error: 'Out of sync.' };
      }
      const stamped: PvpRoomState = {
        ...next,
        seq: expectedSeq + 1,
        updatedAt: Date.now(),
      };
      writeStoredRoom(stamped);
      postChannelUpdate(stamped);
      return { ok: true, data: stamped };
    },

    async expireRoom(
      room: PvpRoomState,
      playerId: string,
    ): Promise<PvpTransportResult<PvpRoomState>> {
      const current = readStoredRoom(room.code);
      if (!current) return { ok: true, data: room };
      if (isPlayerLeft(current, playerId)) return { ok: true, data: current };
      const stamped: PvpRoomState = {
        ...buildExpiredRoomState(current, playerId),
        seq: current.seq + 1,
      };
      writeStoredRoom(stamped);
      postChannelUpdate(stamped);
      return { ok: true, data: stamped };
    },

    expireRoomBeacon(room: PvpRoomState, playerId: string): void {
      const current = readStoredRoom(room.code);
      if (!current || isPlayerLeft(current, playerId)) return;
      const stamped: PvpRoomState = {
        ...buildExpiredRoomState(current, playerId),
        seq: current.seq + 1,
      };
      writeStoredRoom(stamped);
      postChannelUpdate(stamped);
    },

    subscribeRoom(code, onUpdate, onStatus) {
      const clean = sanitizeRoomCode(code);
      onStatus?.(true);

      const handleRoom = (room: PvpRoomState | null) => {
        if (!room || room.code !== clean) return;
        onUpdate(room);
      };

      let channel: BroadcastChannel | null = null;
      if (typeof BroadcastChannel !== 'undefined') {
        try {
          channel = new BroadcastChannel(CHANNEL_NAME);
          channel.onmessage = (ev) => {
            if (ev.data?.type === 'room-update') {
              handleRoom(ev.data.room as PvpRoomState);
            }
          };
        } catch {
          channel = null;
        }
      }

      const onStorage = (ev: StorageEvent) => {
        if (ev.key !== `${ROOM_STORAGE_PREFIX}${clean}` || !ev.newValue) return;
        try {
          handleRoom(JSON.parse(ev.newValue) as PvpRoomState);
        } catch {
          // Ignore malformed payloads
        }
      };
      window.addEventListener('storage', onStorage);

      return () => {
        window.removeEventListener('storage', onStorage);
        channel?.close();
      };
    },
  };
}
