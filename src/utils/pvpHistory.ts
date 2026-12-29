export interface PvpMatchEntry {
  id: string;
  result: 'win' | 'loss' | 'draw';
  opponentName: string;
  myScore: number;
  oppScore: number;
  timeLabel: string;
  reason: string;
  at: number;
}

const STORAGE_KEY = 'chess-maxx-pvp-history';
const MAX_HISTORY = 21;

export function loadPvpHistory(): PvpMatchEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PvpMatchEntry =>
        item &&
        typeof item.id === 'string' &&
        (item.result === 'win' || item.result === 'loss' || item.result === 'draw') &&
        typeof item.opponentName === 'string',
    );
  } catch {
    return [];
  }
}

/**
 * Prepends the newest PvP match entry and returns the updated history list
 * (newest first; the main-menu meter reads the most recent 7 matches).
 */
export function appendPvpHistory(entry: Omit<PvpMatchEntry, 'id' | 'at'>): PvpMatchEntry[] {
  const existing = loadPvpHistory();
  const nextEntry: PvpMatchEntry = {
    ...entry,
    id: `pvp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: Date.now(),
  };
  const updated = [nextEntry, ...existing].slice(0, MAX_HISTORY);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
  }
  return updated;
}

export function clearPvpHistory(): PvpMatchEntry[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return [];
}
