export interface GameLogEntry {
  id: string;
  winner: 'w' | 'b' | 'draw';
  reason: string;
  whiteScore: number;
  blackScore: number;
  moves: number;
  timestamp: number;
}

const STORAGE_KEY = 'chess-maxx-game-logs';
const MAX_LOGS = 50;

export function loadGameLogs(): GameLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as GameLogEntry[];
  } catch {
    return [];
  }
}

export function appendGameLog(entry: Omit<GameLogEntry, 'id' | 'timestamp'>): GameLogEntry[] {
  const nextEntry: GameLogEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
  };
  const updated = [nextEntry, ...loadGameLogs()].slice(0, MAX_LOGS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  }
  return updated;
}

export function clearGameLogs(): GameLogEntry[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return [];
}
