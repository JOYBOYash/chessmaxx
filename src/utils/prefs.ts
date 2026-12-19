export interface GamePrefs {
  specialEffects: boolean;
  moveGuidance: boolean;
  soundEnabled: boolean;
}

const STORAGE_KEY = 'chess-maxx-prefs';

export const DEFAULT_PREFS: GamePrefs = {
  specialEffects: true,
  moveGuidance: true,
  soundEnabled: true,
};

export function loadPrefs(): GamePrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<GamePrefs>;
    return {
      specialEffects:
        typeof parsed.specialEffects === 'boolean'
          ? parsed.specialEffects
          : DEFAULT_PREFS.specialEffects,
      moveGuidance:
        typeof parsed.moveGuidance === 'boolean'
          ? parsed.moveGuidance
          : DEFAULT_PREFS.moveGuidance,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_PREFS.soundEnabled,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: GamePrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}
