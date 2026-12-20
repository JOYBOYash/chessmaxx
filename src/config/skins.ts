export type ThemeId = 'classic-sunrise' | 'modern-midnight' | 'christmas-vibe';
export type PieceSetId = 'classic' | 'hohoho' | 'driftwood';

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
    swatch: ['#f6f3e8', '#84c458', '#b6d645', '#f6e784'],
    lipColor: '#b8c7ad',
  },
  {
    id: 'modern-midnight',
    name: 'Modern Midnight',
    swatch: ['#d8e3f2', '#344969', '#3d74a8', '#8ec2f0'],
    lipColor: '#141e2e',
  },
  {
    id: 'christmas-vibe',
    name: 'Christmas Vibe',
    swatch: ['#fbf4e6', '#215e3d', '#c9383c', '#f4d36a'],
    lipColor: '#153b27',
  },
];

export const PIECE_SETS: PieceSetMeta[] = [
  { id: 'classic', name: 'Classic' },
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
  return value === 'classic-sunrise' || value === 'modern-midnight' || value === 'christmas-vibe';
}

export function isPieceSetId(value: unknown): value is PieceSetId {
  return value === 'classic' || value === 'hohoho' || value === 'driftwood';
}

export function loadSkinSelection(): SkinSelection {
  if (typeof window === 'undefined') return DEFAULT_SKIN;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SKIN;
    const parsed = JSON.parse(raw) as Partial<SkinSelection>;
    return {
      themeId: isThemeId(parsed.themeId) ? parsed.themeId : DEFAULT_THEME_ID,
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
