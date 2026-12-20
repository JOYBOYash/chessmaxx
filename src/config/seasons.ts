/**
 * Modular Seasonal Theme & FX Registry for Chess Maxx.
 *
 * Adding a new seasonal event (e.g. Christmas, Halloween, Lunar New Year) only requires:
 *   1. Adding a `[data-theme="<themeId>"]` token override in `src/styles/theme.css`.
 *   2. Registering a `SeasonConfig` entry with a date `window` in `SEASONS` below.
 * When the date falls outside every season window, `resolveActiveSeason()` automatically
 * resets the app back to `DEFAULT_SEASON` ("duolingo-meadow").
 */

export interface SeasonFXPalette {
  best: string[];
  excellent: string[];
  good: string[];
  victory: string[];
  defeatAccent: string;
  defeatDeep: string;
  drawAccent: string;
}

export interface SeasonConfig {
  id: string;
  themeId: string;
  label: string;
  /** Inclusive calendar window in "MM-DD" format; supports wrapping across year-end. */
  window?: { start: string; end: string };
  fx: SeasonFXPalette;
  endCopy: {
    victory: string;
    defeat: string;
    draw: string;
  };
}

export const DEFAULT_SEASON: SeasonConfig = {
  id: 'default',
  themeId: 'classic-sunrise',
  label: 'Classic Sunrise',
  fx: {
    best: ['#1cb0f6', '#5ad6ff', '#a8ecff', '#ffffff', '#ffe033'],
    excellent: ['#f5b400', '#ffd84d', '#fff0a6', '#ffffff'],
    good: ['#58cc02', '#8ee642', '#d2f7ab'],
    victory: ['#1cb0f6', '#f5b400', '#58cc02', '#ffffff', '#67d4ff'],
    defeatAccent: '#e6192e',
    defeatDeep: '#70040f',
    drawAccent: '#f5b400',
  },
  endCopy: {
    victory: 'VICTORY',
    defeat: 'DEFEAT',
    draw: 'DRAW',
  },
};

/**
 * Future seasonal definitions live here cleanly. Example entries are kept inactive
 * until ready to launch so the app always stays cleanly on DEFAULT_SEASON.
 */
export const SEASONS: SeasonConfig[] = [
  // Example templates (add `window: { start: '10-20', end: '11-02' }` to activate automatically):
  // {
  //   id: 'halloween',
  //   themeId: 'halloween-night',
  //   label: 'Spooky Season',
  //   window: { start: '10-20', end: '11-02' },
  //   fx: { ... },
  //   endCopy: { victory: 'VICTORY', defeat: 'HAUNTED', draw: 'STALEMATE' },
  // },
  // {
  //   id: 'christmas',
  //   themeId: 'winter-wonder',
  //   label: 'Winter Season',
  //   window: { start: '12-15', end: '01-05' },
  //   fx: { ... },
  //   endCopy: { victory: 'VICTORY', defeat: 'FROZEN', draw: 'DRAW' },
  // },
];

function mmdd(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}-${d}`;
}

function isWithinWindow(current: string, start: string, end: string): boolean {
  if (start <= end) {
    return current >= start && current <= end;
  }
  // Handles year-wrap windows like Dec 15 through Jan 05
  return current >= start || current <= end;
}

export function resolveActiveSeason(now: Date = new Date()): SeasonConfig {
  const today = mmdd(now);
  for (const season of SEASONS) {
    if (season.window && isWithinWindow(today, season.window.start, season.window.end)) {
      return season;
    }
  }
  return DEFAULT_SEASON;
}

export function applyActiveSeasonTheme(season: SeasonConfig = resolveActiveSeason()): SeasonConfig {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', season.themeId);
    document.documentElement.setAttribute('data-season', season.id);
  }
  return season;
}
