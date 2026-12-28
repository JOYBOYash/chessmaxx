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
  | 'driftwood'
  | 'circus';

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
    swatch: ['#f7f0d9', '#7fa866', '#2e4a38', '#d97236'],
    lipColor: '#1a2e22',
  },
  {
    id: 'modern-midnight',
    name: 'Modern Midnight',
    swatch: ['#dbe6f5', '#2d4c7c', '#0a1426', '#38bdf8'],
    lipColor: '#060c18',
  },
  {
    id: 'anime',
    name: 'Anime',
    swatch: ['#ffeaf1', '#a84e79', '#2d142c', '#ff7aa2'],
    lipColor: '#1c0b1c',
  },
  {
    id: 'manga',
    name: 'Manga',
    swatch: ['#ffffff', '#17191f', '#8d96a6', '#07080a'],
    lipColor: '#040507',
  },
  {
    id: 'cartoon',
    name: 'Cartoon',
    swatch: ['#fff5d6', '#e07b39', '#1e4d6b', '#ffd02a'],
    lipColor: '#112e42',
  },
  {
    id: 'synth-neon',
    name: 'Synth Neon',
    swatch: ['#3b2a66', '#70266e', '#22d3ee', '#ff2e93'],
    lipColor: '#0c0417',
  },
  {
    id: 'iceland-tactics',
    name: 'Iceland Tactics',
    swatch: ['#ded8c9', '#9e9788', '#cf3232', '#5c8fb0'],
    lipColor: '#1b2224',
  },
  {
    id: 'christmas-vibe',
    name: 'Christmas Vibe',
    swatch: ['#faf0d7', '#1f633e', '#3b0d12', '#f5c238'],
    lipColor: '#24070a',
  },
];

export const PIECE_SETS: PieceSetMeta[] = [
  { id: 'classic', name: 'Classic' },
  { id: 'anime', name: 'Anime' },
  { id: 'manga', name: 'Manga' },
  { id: 'cartoon', name: 'Cartoon' },
  { id: 'hohoho', name: 'Hohoho' },
  { id: 'driftwood', name: 'Driftwood' },
  { id: 'circus', name: 'Circus' },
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
    value === 'driftwood' ||
    value === 'circus'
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
