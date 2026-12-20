export interface StreakStats {
  currentWinStreak: number;
  currentLoseStreak: number;
  bestWinStreak: number;
  totalWins: number;
  totalLosses: number;
  totalDraws: number;
  lastResult: 'win' | 'loss' | 'draw' | null;
}

const STORAGE_KEY = 'chess-maxx-streaks';

export const EMPTY_STREAKS: StreakStats = {
  currentWinStreak: 0,
  currentLoseStreak: 0,
  bestWinStreak: 0,
  totalWins: 0,
  totalLosses: 0,
  totalDraws: 0,
  lastResult: null,
};

export function loadStreaks(): StreakStats {
  if (typeof window === 'undefined') return EMPTY_STREAKS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STREAKS;
    const p = JSON.parse(raw) as Partial<StreakStats>;
    return {
      currentWinStreak: typeof p.currentWinStreak === 'number' ? p.currentWinStreak : 0,
      currentLoseStreak: typeof p.currentLoseStreak === 'number' ? p.currentLoseStreak : 0,
      bestWinStreak: typeof p.bestWinStreak === 'number' ? p.bestWinStreak : 0,
      totalWins: typeof p.totalWins === 'number' ? p.totalWins : 0,
      totalLosses: typeof p.totalLosses === 'number' ? p.totalLosses : 0,
      totalDraws: typeof p.totalDraws === 'number' ? p.totalDraws : 0,
      lastResult: p.lastResult === 'win' || p.lastResult === 'loss' || p.lastResult === 'draw' ? p.lastResult : null,
    };
  } catch {
    return EMPTY_STREAKS;
  }
}

export function recordMatchResult(result: 'win' | 'loss' | 'draw'): StreakStats {
  const prev = loadStreaks();
  let next: StreakStats;

  if (result === 'win') {
    const winStreak = prev.currentWinStreak + 1;
    next = {
      ...prev,
      currentWinStreak: winStreak,
      currentLoseStreak: 0,
      bestWinStreak: Math.max(prev.bestWinStreak, winStreak),
      totalWins: prev.totalWins + 1,
      lastResult: 'win',
    };
  } else if (result === 'loss') {
    next = {
      ...prev,
      currentWinStreak: 0,
      currentLoseStreak: prev.currentLoseStreak + 1,
      totalLosses: prev.totalLosses + 1,
      lastResult: 'loss',
    };
  } else {
    next = {
      ...prev,
      currentWinStreak: 0,
      currentLoseStreak: 0,
      totalDraws: prev.totalDraws + 1,
      lastResult: 'draw',
    };
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota/privacy errors
    }
  }
  return next;
}
