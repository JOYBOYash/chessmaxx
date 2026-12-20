export type MoveEffectKey =
  | 'best'
  | 'excellent'
  | 'good'
  | 'miss'
  | 'blunder'
  | 'check'
  | 'checkmate';

export type EndEffectKey = 'victory' | 'defeat' | 'draw';

export type EffectKey = MoveEffectKey | EndEffectKey;

export interface MoveEffectConfig {
  label: string;
  stampScale: number;
  stampTopPercent: number;
  washIntensity: number;
  durationScale: number;
  shakeScale: number;
  sparkCount: number;
  sparkSizeScale: number;
}

export interface EndEffectConfig {
  label: string;
  titleScale: number;
  transitionMs: number;
  bloodDripLengthScale: number;
  bloodDripSpeed: number;
  raysOpacity: number;
  sparkCount: number;
  sparkSizeScale: number;
}

export interface FxConfig {
  moves: Record<MoveEffectKey, MoveEffectConfig>;
  ends: Record<EndEffectKey, EndEffectConfig>;
}

export const MOVE_EFFECT_KEYS: MoveEffectKey[] = [
  'best',
  'excellent',
  'good',
  'miss',
  'blunder',
  'check',
  'checkmate',
];

export const END_EFFECT_KEYS: EndEffectKey[] = ['victory', 'defeat', 'draw'];

export const EFFECT_META: Record<
  EffectKey,
  { name: string; colorClass: string; hasSparks?: boolean; hasText?: boolean }
> = {
  best: { name: 'Best', colorClass: 'prev-best', hasSparks: true, hasText: true },
  excellent: { name: 'Excellent', colorClass: 'prev-exc', hasSparks: true, hasText: true },
  good: { name: 'Good', colorClass: 'prev-good', hasSparks: true, hasText: true },
  miss: { name: 'Miss', colorClass: 'prev-miss', hasSparks: false, hasText: true },
  blunder: { name: 'Blunder', colorClass: 'prev-blunder', hasSparks: false, hasText: true },
  check: { name: 'Check', colorClass: 'prev-check', hasSparks: false, hasText: true },
  checkmate: { name: 'Checkmate', colorClass: 'prev-mate', hasSparks: true, hasText: true },
  victory: { name: 'Victory', colorClass: 'prev-good', hasSparks: true, hasText: true },
  defeat: { name: 'Defeat', colorClass: 'prev-blunder', hasSparks: false, hasText: true },
  draw: { name: 'Draw', colorClass: 'prev-exc', hasSparks: false, hasText: true },
};

const STORAGE_KEY = 'chess-maxx-fx-config-v2';

export const DEFAULT_FX_CONFIG: FxConfig = {
  moves: {
    best: {
      label: 'BEST MOVE!',
      stampScale: 1,
      stampTopPercent: 14,
      washIntensity: 1,
      durationScale: 1,
      shakeScale: 0,
      sparkCount: 40,
      sparkSizeScale: 1,
    },
    excellent: {
      label: 'EXCELLENT!',
      stampScale: 1,
      stampTopPercent: 14,
      washIntensity: 1,
      durationScale: 1,
      shakeScale: 0,
      sparkCount: 26,
      sparkSizeScale: 1,
    },
    good: {
      label: 'GOOD',
      stampScale: 0.95,
      stampTopPercent: 14,
      washIntensity: 0.9,
      durationScale: 1,
      shakeScale: 0,
      sparkCount: 12,
      sparkSizeScale: 1,
    },
    miss: {
      label: 'MISS!',
      stampScale: 1,
      stampTopPercent: 14,
      washIntensity: 1,
      durationScale: 1,
      shakeScale: 1,
      sparkCount: 0,
      sparkSizeScale: 1,
    },
    blunder: {
      label: 'BLUNDER!!',
      stampScale: 1.05,
      stampTopPercent: 14,
      washIntensity: 1,
      durationScale: 1,
      shakeScale: 1.2,
      sparkCount: 0,
      sparkSizeScale: 1,
    },
    check: {
      label: 'CHECK!',
      stampScale: 0.9,
      stampTopPercent: 14,
      washIntensity: 1,
      durationScale: 1,
      shakeScale: 1,
      sparkCount: 0,
      sparkSizeScale: 1,
    },
    checkmate: {
      label: 'CHECKMATE!',
      stampScale: 1.1,
      stampTopPercent: 42,
      washIntensity: 1,
      durationScale: 1,
      shakeScale: 1.2,
      sparkCount: 48,
      sparkSizeScale: 1,
    },
  },
  ends: {
    victory: {
      label: 'VICTORY',
      titleScale: 1,
      transitionMs: 420,
      bloodDripLengthScale: 1,
      bloodDripSpeed: 1,
      raysOpacity: 1,
      sparkCount: 34,
      sparkSizeScale: 1,
    },
    defeat: {
      label: 'DEFEAT',
      titleScale: 1,
      transitionMs: 420,
      bloodDripLengthScale: 1,
      bloodDripSpeed: 1,
      raysOpacity: 0,
      sparkCount: 0,
      sparkSizeScale: 1,
    },
    draw: {
      label: 'DRAW',
      titleScale: 1,
      transitionMs: 420,
      bloodDripLengthScale: 1,
      bloodDripSpeed: 1,
      raysOpacity: 0,
      sparkCount: 0,
      sparkSizeScale: 1,
    },
  },
};

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function sanitizeLabel(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  return val.slice(0, 26);
}

export function isEndEffectKey(key: EffectKey): key is EndEffectKey {
  return key === 'victory' || key === 'defeat' || key === 'draw';
}

function cloneMove(m: MoveEffectConfig): MoveEffectConfig {
  return { ...m };
}

function cloneEnd(e: EndEffectConfig): EndEffectConfig {
  return { ...e };
}

export function cloneFxConfig(cfg: FxConfig): FxConfig {
  const moves = {} as Record<MoveEffectKey, MoveEffectConfig>;
  for (const k of MOVE_EFFECT_KEYS) moves[k] = cloneMove(cfg.moves[k]);
  const ends = {} as Record<EndEffectKey, EndEffectConfig>;
  for (const k of END_EFFECT_KEYS) ends[k] = cloneEnd(cfg.ends[k]);
  return { moves, ends };
}

export function loadFxConfig(): FxConfig {
  const base = cloneFxConfig(DEFAULT_FX_CONFIG);
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<FxConfig>;

    if (parsed.moves) {
      for (const k of MOVE_EFFECT_KEYS) {
        const src = parsed.moves[k];
        if (!src) continue;
        const def = DEFAULT_FX_CONFIG.moves[k];
        base.moves[k] = {
          label: sanitizeLabel(src.label, def.label),
          stampScale: clampNum(src.stampScale, def.stampScale, 0.5, 1.8),
          stampTopPercent: clampNum(src.stampTopPercent, def.stampTopPercent, 6, 60),
          washIntensity: clampNum(src.washIntensity, def.washIntensity, 0, 1.5),
          durationScale: clampNum(src.durationScale, def.durationScale, 0.5, 2.0),
          shakeScale: clampNum(src.shakeScale, def.shakeScale, 0, 2.5),
          sparkCount: Math.round(clampNum(src.sparkCount, def.sparkCount, 0, 80)),
          sparkSizeScale: clampNum(src.sparkSizeScale, def.sparkSizeScale, 0.5, 2.5),
        };
      }
    }

    if (parsed.ends) {
      for (const k of END_EFFECT_KEYS) {
        const src = parsed.ends[k];
        if (!src) continue;
        const def = DEFAULT_FX_CONFIG.ends[k];
        base.ends[k] = {
          label: sanitizeLabel(src.label, def.label),
          titleScale: clampNum(src.titleScale, def.titleScale, 0.5, 1.6),
          transitionMs: Math.round(clampNum(src.transitionMs, def.transitionMs, 150, 1200)),
          bloodDripLengthScale: clampNum(src.bloodDripLengthScale, def.bloodDripLengthScale, 0.4, 2.2),
          bloodDripSpeed: clampNum(src.bloodDripSpeed, def.bloodDripSpeed, 0.4, 2.5),
          raysOpacity: clampNum(src.raysOpacity, def.raysOpacity, 0, 2.0),
          sparkCount: Math.round(clampNum(src.sparkCount, def.sparkCount, 0, 80)),
          sparkSizeScale: clampNum(src.sparkSizeScale, def.sparkSizeScale, 0.5, 2.2),
        };
      }
    }

    return base;
  } catch {
    return base;
  }
}

export function saveFxConfig(config: FxConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function resetSingleEffect(config: FxConfig, key: EffectKey): FxConfig {
  const next = cloneFxConfig(config);
  if (isEndEffectKey(key)) {
    next.ends[key] = cloneEnd(DEFAULT_FX_CONFIG.ends[key]);
  } else {
    next.moves[key] = cloneMove(DEFAULT_FX_CONFIG.moves[key]);
  }
  return next;
}
