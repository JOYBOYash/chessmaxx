import React, { useMemo } from 'react';
import { DEFAULT_SEASON, type SeasonConfig } from '../config/seasons';
import type { PieceSetId, ThemeId } from '../config/skins';
import { THEME_FX_PALETTES } from '../three/orthoThemes';
import {
  DEFAULT_FX_CONFIG,
  type FxConfig,
  type MoveEffectKey,
} from '../utils/fxConfig';
import type { MoveGrade } from '../utils/moveEvaluator';

export interface ScreenFXTrigger {
  key: number;
  grade?: MoveGrade;
  isCheck?: boolean;
  isCheckmate?: boolean;
  isCapture?: boolean;
}

interface ScreenFXProps {
  effect: ScreenFXTrigger | null;
  season?: SeasonConfig;
  fxConfig?: FxConfig;
  themeId?: ThemeId;
  pieceSetId?: PieceSetId;
}

export function resolveMoveEffectKey(
  effect: Omit<ScreenFXTrigger, 'key'> | null,
): MoveEffectKey | null {
  if (!effect) return null;
  if (effect.isCheckmate) return 'checkmate';
  if (effect.grade === 'blunder') return 'blunder';
  if (effect.grade === 'best') return 'best';
  if (effect.grade === 'excellent') return 'excellent';
  if (effect.grade === 'good') return 'good';
  if (effect.grade === 'miss') return 'miss';
  if (effect.isCheck) return 'check';
  return null;
}

/**
 * Full-viewport dopamine FX overlay (always `pointer-events: none`),
 * fully color-matched to the active ThemeId across washes, stamps, and sparks!
 */
export const ScreenFX: React.FC<ScreenFXProps> = ({
  effect,
  season = DEFAULT_SEASON,
  fxConfig = DEFAULT_FX_CONFIG,
  themeId = 'classic-sunrise',
  pieceSetId = 'classic',
}) => {
  const effectKey = resolveMoveEffectKey(effect);
  const cfg = effectKey ? fxConfig.moves[effectKey] : null;
  const themeFx = THEME_FX_PALETTES[themeId];
  void season;

  const particles = useMemo(() => {
    if (!effect || !effectKey || !cfg) return [];
    const hasSparks =
      effectKey === 'best' ||
      effectKey === 'excellent' ||
      effectKey === 'good' ||
      effectKey === 'checkmate';
    if (!hasSparks || cfg.sparkCount <= 0) return [];

    const count = Math.max(0, Math.round(cfg.sparkCount));
    const palette =
      effectKey === 'checkmate'
        ? [...themeFx.sparksBest, ...themeFx.sparksExc]
        : effectKey === 'best'
          ? themeFx.sparksBest
          : effectKey === 'excellent'
            ? themeFx.sparksExc
            : themeFx.sparksGood;

    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 97 + effect.key * 31) % 1000;
      const angle = ((i / Math.max(1, count)) * 360 + (seed % 18)) * (Math.PI / 180);
      const dist =
        effectKey === 'good'
          ? 14 + (seed % 20)
          : effectKey === 'excellent'
            ? 20 + (seed % 32)
            : 26 + (seed % 44);
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist;
      const startX = 20 + ((i * 29 + effect.key * 17) % 60);
      const startY = 18 + ((i * 43 + effect.key * 23) % 64);
      const baseSize = effectKey === 'good' ? 6 : effectKey === 'excellent' ? 8 : 9;
      const size = (baseSize + (seed % 9)) * cfg.sparkSizeScale;
      const delay = (seed % 160) * cfg.durationScale;
      const dur =
        (effectKey === 'good' ? 640 + (seed % 260) : 780 + (seed % 460)) *
        cfg.durationScale;
      const rot = ((seed % 360) - 180) * 1.8;
      const isDiamond = i % 2 === 0 && effectKey !== 'good';
      return {
        id: `${effect.key}-${i}`,
        color: palette[i % palette.length],
        left: `${startX}vw`,
        top: `${startY}vh`,
        tx: `${tx}vw`,
        ty: `${ty}vh`,
        size: `${size}px`,
        delay: `${Math.round(delay)}ms`,
        dur: `${Math.round(dur)}ms`,
        rot: `${rot}deg`,
        isDiamond,
      };
    });
  }, [effect, effectKey, cfg, themeFx]);

  if (!effect || !effectKey || !cfg) return null;

  const washBg =
    effectKey === 'checkmate'
      ? `radial-gradient(circle at center, transparent 15%, ${themeFx.washMate} 100%)`
      : effectKey === 'blunder'
        ? `radial-gradient(circle at center, rgba(0,0,0,0.08) 12%, ${themeFx.washBlunder} 100%)`
        : effectKey === 'best'
          ? `radial-gradient(circle at center, transparent 22%, ${themeFx.washBest} 100%)`
          : effectKey === 'excellent'
            ? `radial-gradient(circle at center, transparent 22%, ${themeFx.washExc} 100%)`
            : effectKey === 'good'
              ? `radial-gradient(circle at center, transparent 32%, ${themeFx.washGood} 100%)`
              : effectKey === 'miss'
                ? `radial-gradient(circle at center, transparent 25%, ${themeFx.washMiss} 100%)`
                : `radial-gradient(circle at center, transparent 25%, ${themeFx.washBlunder} 100%)`;

  const stampBg =
    effectKey === 'checkmate'
      ? themeFx.excBg
      : effectKey === 'blunder'
        ? themeFx.blunderBg
        : effectKey === 'best'
          ? themeFx.bestBg
          : effectKey === 'excellent'
            ? themeFx.excBg
            : effectKey === 'good'
              ? themeFx.goodBg
              : effectKey === 'miss'
                ? themeFx.missBg
                : themeFx.checkBg;

  const stampText =
    effectKey === 'checkmate'
      ? themeFx.excText
      : effectKey === 'blunder'
        ? themeFx.blunderText
        : effectKey === 'best'
          ? themeFx.bestText
          : effectKey === 'excellent'
            ? themeFx.excText
            : effectKey === 'good'
              ? themeFx.goodText
              : effectKey === 'miss'
                ? themeFx.missText
                : themeFx.checkText;

  const labelText = cfg.label.trim();

  return (
    <div
      key={`sfx-${effect.key}`}
      className={`screen-fx-root fx-theme-${themeId} fx-set-${pieceSetId}`}
      aria-hidden="true"
      style={{
        ['--fx-wash-opacity' as string]: String(Math.min(1, cfg.washIntensity)),
        ['--fx-wash-filter' as string]:
          cfg.washIntensity > 1 ? `saturate(${cfg.washIntensity})` : 'none',
        ['--fx-dur-scale' as string]: String(cfg.durationScale),
        ['--fx-stamp-scale' as string]: String(cfg.stampScale),
        ['--fx-stamp-top' as string]: `${cfg.stampTopPercent}%`,
      }}
    >
      <div className="fx-wash" style={{ background: washBg }} />

      {(effectKey === 'best' || effectKey === 'excellent' || effectKey === 'checkmate') && (
        <div className="fx-light-sweep" />
      )}

      {particles.length > 0 && (
        <div className="fx-sparks-layer">
          {particles.map((pt) => (
            <span
              key={pt.id}
              className={`fx-spark${pt.isDiamond ? ' fx-spark-diamond' : ''}`}
              style={{
                left: pt.left,
                top: pt.top,
                width: pt.size,
                height: pt.size,
                backgroundColor: pt.color,
                animationDelay: pt.delay,
                animationDuration: pt.dur,
                ['--tx' as string]: pt.tx,
                ['--ty' as string]: pt.ty,
                ['--rot' as string]: pt.rot,
              }}
            />
          ))}
        </div>
      )}

      {labelText && (
        <div
          className="fx-stamp"
          style={{
            backgroundColor: stampBg,
            color: stampText,
          }}
        >
          <span>{labelText}</span>
        </div>
      )}
    </div>
  );
};
