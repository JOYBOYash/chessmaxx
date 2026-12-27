export type ThemeId =
  | 'classic-sunrise'
  | 'modern-midnight'
  | 'anime'
  | 'manga'
  | 'cartoon'
  | 'synth-neon'
  | 'iceland-tactics'
  | 'christmas-vibe';

export type PieceSetId =
  | 'classic'
  | 'anime'
  | 'manga'
  | 'cartoon'
  | 'hohoho'
  | 'driftwood';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  swatch: [string, string, string, string];
  lipColor: string;
}

export interface PieceSetMeta {
  id: PieceSetId;
  name: string;
}

export const DEFAULT_THEME_ID: ThemeId = 'classic-sunrise';
export const DEFAULT_PIECE_SET_ID: PieceSetId = 'classic';

export const THEMES: ThemeMeta[] = [
  {
    id: 'classic-sunrise',
    name: 'Classic Sunrise',
    swatch: ['#f6e7bd', '#c9ae72', '#2d5c50', '#d96348'],
    lipColor: '#1a332d',
  },
  {
    id: 'modern-midnight',
    name: 'Modern Midnight',
    swatch: ['#dce6f7', '#354f7a', '#132852', '#38bdf8'],
    lipColor: '#0a1428',
  },
  {
    id: 'anime',
    name: 'Anime',
    swatch: ['#eef4ff', '#6c7cc4', '#262145', '#ff6fa3'],
    lipColor: '#15122b',
  },
  {
    id: 'manga',
    name: 'Manga',
    swatch: ['#f5f7fa', '#1e222b', '#8d96a6', '#07080c'],
    lipColor: '#050608',
  },
  {
    id: 'cartoon',
    name: 'Cartoon',
    swatch: ['#fff4de', '#55a655', '#2a5a44', '#ffd02a'],
    lipColor: '#1a3a2b',
  },
  {
    id: 'synth-neon',
    name: 'Synth Neon',
    swatch: ['#3c8ea8', '#5b3078', '#ff4fa3', '#151829'],
    lipColor: '#090b14',
  },
  {
    id: 'iceland-tactics',
    name: 'Iceland Tactics',
    swatch: ['#dfd8c7', '#bdb49f', '#c93434', '#5c8fb0'],
    lipColor: '#22242a',
  },
  {
    id: 'christmas-vibe',
    name: 'Christmas Vibe',
    swatch: ['#fbf1dc', '#246842', '#6e1920', '#f5c238'],
    lipColor: '#2b0b0e',
  },
];

export const PIECE_SETS: PieceSetMeta[] = [
  { id: 'classic', name: 'Classic' },
  { id: 'anime', name: 'Anime' },
  { id: 'manga', name: 'Manga' },
  { id: 'cartoon', name: 'Cartoon' },
  { id: 'hohoho', name: 'Hohoho' },
  { id: 'driftwood', name: 'Driftwood' },
];

export interface SkinSelection {
  themeId: ThemeId;
  pieceSetId: PieceSetId;
}

export const DEFAULT_SKIN: SkinSelection = {
  themeId: DEFAULT_THEME_ID,
  pieceSetId: DEFAULT_PIECE_SET_ID,
};

const STORAGE_KEY = 'chess-maxx-skin';

export function isThemeId(value: unknown): value is ThemeId {
  return (
    value === 'classic-sunrise' ||
    value === 'modern-midnight' ||
    value === 'anime' ||
    value === 'manga' ||
    value === 'cartoon' ||
    value === 'christmas-vibe' ||
    value === 'synth-neon' ||
    value === 'iceland-tactics'
  );
}

export function isPieceSetId(value: unknown): value is PieceSetId {
  return (
    value === 'classic' ||
    value === 'anime' ||
    value === 'manga' ||
    value === 'cartoon' ||
    value === 'hohoho' ||
    value === 'driftwood'
  );
}

export function loadSkinSelection(): SkinSelection {
  if (typeof window === 'undefined') return DEFAULT_SKIN;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SKIN;
    const parsed = JSON.parse(raw) as { themeId?: string; pieceSetId?: string };
    const normalizedTheme = parsed.themeId === 'manga-ink' ? 'manga' : parsed.themeId;
    return {
      themeId: isThemeId(normalizedTheme) ? normalizedTheme : DEFAULT_THEME_ID,
      pieceSetId: isPieceSetId(parsed.pieceSetId) ? parsed.pieceSetId : DEFAULT_PIECE_SET_ID,
    };
  } catch {
    return DEFAULT_SKIN;
  }
}

export function saveSkinSelection(skin: SkinSelection): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(skin));
  } catch {
    // Ignore storage errors
  }
}

export function applyThemeId(themeId: ThemeId): void {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', themeId);
  }
}
