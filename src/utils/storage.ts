const APP_STORAGE_KEYS = [
  'chess-maxx-prefs',
  'chess-maxx-fx-config',
  'chess-maxx-fx-config-v2',
  'chess-maxx-fx-config-v3',
  'chess-maxx-skin',
  'chess-maxx-game-logs',
  'chess-maxx-streaks',
  'chess-maxx-last-shown-streak',
  'chess-maxx-brawl-records',
  'chess-maxx-pvp-history',
  'chess-maxx-pvp-player-name',
  'chess-maxx-pvp-auto-flip',
];

/**
 * Removes every Chess Maxx key from localStorage cleanly without touching
 * unrelated site data.
 */
export function clearAllAppData(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of APP_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}
