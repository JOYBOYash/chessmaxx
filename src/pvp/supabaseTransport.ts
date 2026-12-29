import type { Color } from 'chess.js';
import type { EndReason } from '../utils/endQuotes';
import type {
  CreateRoomParams,
  JoinRoomParams,
  PvpDrawOffer,
  PvpMoveEntry,
  PvpPlayerSlot,
  PvpRematchVotes,
  PvpRoomState,
  PvpRoomStatus,
  PvpTransport,
  PvpTransportResult,
  TimeControlId,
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

interface PvpRoomRow {
  code: string;
  status: PvpRoomStatus;
  seq: number;
  time_control: TimeControlId;
  base_ms: number;
  increment_ms: number;
  host_color: Color;
  host: PvpPlayerSlot;
  guest: PvpPlayerSlot | null;
  fen: string;
  moves: PvpMoveEntry[];
  turn: Color;
  white_time_ms: number;
  black_time_ms: number;
  turn_started_at: number | null;
  draw_offer: PvpDrawOffer | null;
  winner: Color | null;
  end_reason: EndReason | null;
  rematch_votes: PvpRematchVotes;
  created_at: number;
  updated_at: number;
}

function rowToState(row: PvpRoomRow): PvpRoomState {
  return {
    code: row.code,
    status: row.status,
    seq: Number(row.seq),
    timeControl: row.time_control,
    baseMs: Number(row.base_ms),
    incrementMs: Number(row.increment_ms),
    hostColor: row.host_color,
    host: row.host,
    guest: row.guest ?? null,
    fen: row.fen,
    moves: Array.isArray(row.moves) ? row.moves : [],
    turn: row.turn,
    whiteTimeMs: Number(row.white_time_ms),
    blackTimeMs: Number(row.black_time_ms),
    turnStartedAt: row.turn_started_at !== null && row.turn_started_at !== undefined
      ? Number(row.turn_started_at)
      : null,
    drawOffer: row.draw_offer ?? null,
    winner: row.winner ?? null,
    endReason: row.end_reason ?? null,
    rematchVotes: row.rematch_votes ?? { host: false, guest: false },
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
  };
}

function stateToRow(state: PvpRoomState): PvpRoomRow {
  return {
    code: state.code,
    status: state.status,
    seq: state.seq,
    time_control: state.timeControl,
    base_ms: state.baseMs,
    increment_ms: state.incrementMs,
    host_color: state.hostColor,
    host: state.host,
    guest: state.guest,
    fen: state.fen,
    moves: state.moves,
    turn: state.turn,
    white_time_ms: Math.max(0, Math.round(state.whiteTimeMs)),
    black_time_ms: Math.max(0, Math.round(state.blackTimeMs)),
    turn_started_at: state.turnStartedAt !== null ? Math.round(state.turnStartedAt) : null,
    draw_offer: state.drawOffer,
    winner: state.winner,
    end_reason: state.endReason,
    rematch_votes: state.rematchVotes,
    created_at: Math.round(state.createdAt),
    updated_at: Math.round(state.updatedAt),
  };
}

/**
 * Zero-dependency Supabase Postgres REST + Realtime WebSocket transport.
 * Uses optimistic concurrency (`eq.seq`) on writes plus a light 2.5s poll fallback
 * so rooms remain rock-solid even across strict proxies and mobile networks.
 */
export function createSupabaseTransport(url: string, anonKey: string): PvpTransport {
  const cleanUrl = url.replace(/\/+$/, '');
  const restBase = `${cleanUrl}/rest/v1/pvp_rooms`;
  const wsUrl =
    `${cleanUrl.replace(/^http/i, 'ws')}/realtime/v1/websocket` +
    `?apikey=${encodeURIComponent(anonKey)}&vsn=1.0.0`;

  const headers = (extra?: Record<string, string>): Record<string, string> => ({
    apikey: anonKey,
    Authorization: `Bearer ${anonKey}`,
    'Content-Type': 'application/json',
    ...extra,
  });

  const getRoom = async (code: string): Promise<PvpTransportResult<PvpRoomState>> => {
    const clean = sanitizeRoomCode(code);
    try {
      const res = await fetch(`${restBase}?code=eq.${encodeURIComponent(clean)}&select=*`, {
        method: 'GET',
        headers: headers(),
      });
      if (!res.ok) {
        return { ok: false, error: 'Could not reach game server.' };
      }
      const rows = (await res.json()) as PvpRoomRow[];
      if (!rows.length) {
        return { ok: false, error: 'Room not found. Check the code and try again.' };
      }
      return { ok: true, data: rowToState(rows[0]) };
    } catch {
      return { ok: false, error: 'Network error. Check your connection.' };
    }
  };

  const updateRoom = async (
    next: PvpRoomState,
    expectedSeq: number,
    keepalive = false,
  ): Promise<PvpTransportResult<PvpRoomState>> => {
    const stamped: PvpRoomState = {
      ...next,
      seq: expectedSeq + 1,
      updatedAt: Date.now(),
    };
    try {
      const res = await fetch(
        `${restBase}?code=eq.${encodeURIComponent(next.code)}&seq=eq.${expectedSeq}`,
        {
          method: 'PATCH',
          headers: headers({ Prefer: 'return=representation' }),
          body: JSON.stringify(stateToRow(stamped)),
          keepalive,
        },
      );
      if (!res.ok) {
        return { ok: false, error: 'Could not save move. Try again.' };
      }
      const rows = (await res.json()) as PvpRoomRow[];
      if (!rows.length) {
        const latest = await getRoom(next.code);
        return { ok: false, conflict: true, data: latest.data, error: 'Room updated.' };
      }
      return { ok: true, data: rowToState(rows[0]) };
    } catch {
      return { ok: false, error: 'Network error while syncing move.' };
    }
  };

  const expireRoom = async (
    room: PvpRoomState,
    playerId: string,
  ): Promise<PvpTransportResult<PvpRoomState>> => {
    if (isPlayerLeft(room, playerId)) {
      return { ok: true, data: room };
    }
    const expired = buildExpiredRoomState(room, playerId);
    const first = await updateRoom(expired, room.seq, true);
    if (first.ok || !first.conflict || !first.data) {
      return first;
    }
    // Concurrent move/rematch bumped seq: re-apply expiry onto the newest row once.
    if (isPlayerLeft(first.data, playerId)) {
      return { ok: true, data: first.data };
    }
    const retryExpired = buildExpiredRoomState(first.data, playerId);
    return updateRoom(retryExpired, first.data.seq, true);
  };

  const expireRoomBeacon = (room: PvpRoomState, playerId: string): void => {
    if (isPlayerLeft(room, playerId)) return;
    const stamped: PvpRoomState = {
      ...buildExpiredRoomState(room, playerId),
      seq: room.seq + 1,
    };
    try {
      void fetch(
        `${restBase}?code=eq.${encodeURIComponent(room.code)}&seq=eq.${room.seq}`,
        {
          method: 'PATCH',
          headers: headers(),
          body: JSON.stringify(stateToRow(stamped)),
          keepalive: true,
        },
      );
    } catch {
      // Best-effort beacon on tab close / reload
    }
  };

  return {
    kind: 'supabase',
    isConfigured: true,

    async createRoom(params: CreateRoomParams): Promise<PvpTransportResult<PvpRoomState>> {
      const playerName = sanitizePlayerName(params.playerName) || 'Host';
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = generateRoomCode();
        const initial = buildInitialRoomState({
          code,
          hostId: params.playerId,
          hostName: playerName,
          hostColor: resolveHostColor(params.colorPref),
          timeControl: params.timeControl,
        });
        initial.host = {
          ...initial.host,
          avatarUrl: params.avatarUrl ?? null,
          handle: params.handle ?? null,
          streak: params.streak ?? 0,
        };
        try {
          const res = await fetch(restBase, {
            method: 'POST',
            headers: headers({ Prefer: 'return=representation' }),
            body: JSON.stringify(stateToRow(initial)),
          });
          if (res.status === 409) continue; // Rare room-code collision, retry
          if (!res.ok) {
            return { ok: false, error: 'Could not create room. Check Supabase schema.' };
          }
          const rows = (await res.json()) as PvpRoomRow[];
          return { ok: true, data: rows.length ? rowToState(rows[0]) : initial };
        } catch {
          return { ok: false, error: 'Network error while creating room.' };
        }
      }
      return { ok: false, error: 'Could not pick a free room code. Try again.' };
    },

    async joinRoom(params: JoinRoomParams): Promise<PvpTransportResult<PvpRoomState>> {
      const code = sanitizeRoomCode(params.code);
      if (code.length !== 6) {
        return { ok: false, error: 'Enter a 6-letter room code.' };
      }
      const existingRes = await getRoom(code);
      if (!existingRes.ok || !existingRes.data) {
        return existingRes;
      }
      const existing = existingRes.data;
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
      const joined = await updateRoom(
        {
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
        },
        existing.seq,
      );
      if (!joined.ok && joined.conflict) {
        return { ok: false, conflict: true, error: 'This code was already used.' };
      }
      return joined;
    },

    getRoom,
    updateRoom,
    expireRoom,
    expireRoomBeacon,

    subscribeRoom(code, onUpdate, onStatus) {
      const clean = sanitizeRoomCode(code);
      const topic = `realtime:public:pvp_rooms:code=eq.${clean}`;
      let closed = false;
      let ws: WebSocket | null = null;
      let hbTimer: number | null = null;
      let reconnectTimer: number | null = null;
      let lastSeenSeq = 0;

      const emitIfNewer = (room: PvpRoomState) => {
        if (closed || room.code !== clean) return;
        if (room.seq < lastSeenSeq) return;
        lastSeenSeq = room.seq;
        onUpdate(room);
      };

      const connectWs = () => {
        if (closed || typeof WebSocket === 'undefined') return;
        try {
          ws = new WebSocket(wsUrl);
        } catch {
          onStatus?.(false);
          return;
        }

        ws.onopen = () => {
          if (closed || !ws) return;
          onStatus?.(true);
          ws.send(
            JSON.stringify({
              topic,
              event: 'phx_join',
              payload: {
                config: {
                  postgres_changes: [
                    {
                      event: '*',
                      schema: 'public',
                      table: 'pvp_rooms',
                      filter: `code=eq.${clean}`,
                    },
                  ],
                },
              },
              ref: '1',
            }),
          );
          if (hbTimer) window.clearInterval(hbTimer);
          hbTimer = window.setInterval(() => {
            if (ws && ws.readyState === WebSocket.OPEN) {
              ws.send(
                JSON.stringify({
                  topic: 'phoenix',
                  event: 'heartbeat',
                  payload: {},
                  ref: String(Date.now()),
                }),
              );
            }
          }, 25_000);
        };

        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(String(ev.data)) as {
              event?: string;
              payload?: { data?: { record?: PvpRoomRow } };
            };
            const record = msg.payload?.data?.record;
            if (record && record.code === clean) {
              emitIfNewer(rowToState(record));
            }
          } catch {
            // Ignore non-JSON or unrelated frames
          }
        };

        ws.onclose = () => {
          if (hbTimer) {
            window.clearInterval(hbTimer);
            hbTimer = null;
          }
          if (!closed) {
            onStatus?.(false);
            reconnectTimer = window.setTimeout(connectWs, 2500);
          }
        };

        ws.onerror = () => {
          onStatus?.(false);
        };
      };

      connectWs();

      // Safety fallback poll guarantees sync even if corporate/mobile proxies block WebSockets
      const pollTimer = window.setInterval(async () => {
        if (closed) return;
        const res = await getRoom(clean);
        if (res.ok && res.data) {
          emitIfNewer(res.data);
        }
      }, 2_500);

      return () => {
        closed = true;
        window.clearInterval(pollTimer);
        if (hbTimer) window.clearInterval(hbTimer);
        if (reconnectTimer) window.clearTimeout(reconnectTimer);
        if (ws) {
          try {
            ws.close();
          } catch {
            // Ignore close errors
          }
        }
      };
    },
  };
}
