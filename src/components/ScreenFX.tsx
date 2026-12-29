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

/**
 * Maps chess events to dramatic full-screen comic-arcade effects.
 * Best and Good moves intentionally return null (no overlay).
 */
export function resolveMoveEffectKey(
  effect: Omit<ScreenFXTrigger, 'key'> | null,
): MoveEffectKey | null {
  if (!effect) return null;
  if (effect.isCheckmate) return 'checkmate';
  if (effect.grade === 'blunder') return 'blunder';
  if (effect.grade === 'excellent') return 'excellent';
  if (effect.grade === 'miss') return 'miss';
  if (effect.isCheck) return 'check';
  return null;
}

/**
 * Theme-reactive comic-arcade full-screen FX overlay (pointer-events: none):
 * - check:     Crisscrossing diagonal WARNING caution tape + jagged horned burst
 * - excellent: Full radial comic speed-lines + halftone gleaming starburst + star glints
 * - miss:      Diagonal brush slash ribbons + ink smoke silhouette
 * - blunder:   Sharp jagged flame clash SVG burst + electric bolt + crimson shock
 * - checkmate: Explosive K.O. ink-spike starburst + shockwave ring + flying rubble shards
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

  const isManga = themeId === 'manga';

  // Determine theme-matched comic accents for each of the 5 active effects
  const palette = useMemo(() => {
    if (effectKey === 'excellent') {
      return {
        primary: themeFx.excBg,
        secondary: themeFx.sparksExc[0],
        tertiary: themeFx.sparksBest[0],
        text: isManga ? '#ffffff' : themeFx.excBg,
        ink: isManga ? '#09090b' : '#110d1b',
        wash: themeFx.washExc,
        sparks: themeFx.sparksExc,
      };
    }
    if (effectKey === 'checkmate') {
      return {
        primary: themeFx.bestBg,
        secondary: themeFx.excBg,
        tertiary: themeFx.sparksBest[0],
        text: isManga ? '#ffffff' : themeFx.sparksBest[0],
        ink: isManga ? '#09090b' : '#100a19',
        wash: themeFx.washMate,
        sparks: [...themeFx.sparksBest, ...themeFx.sparksExc],
      };
    }
    if (effectKey === 'blunder') {
      return {
        primary: themeFx.blunderBg,
        secondary: themeFx.missBg,
        tertiary: themeFx.checkBg,
        text: themeFx.blunderText,
        ink: '#0d0912',
        wash: themeFx.washBlunder,
        sparks: [themeFx.blunderBg, themeFx.missBg, '#ffffff'],
      };
    }
    if (effectKey === 'check') {
      return {
        primary: themeFx.missBg,
        secondary: themeFx.blunderBg,
        tertiary: themeFx.checkBg,
        text: themeFx.checkText,
        ink: '#120d0e',
        wash: themeFx.washBlunder,
        sparks: [themeFx.missBg, themeFx.blunderBg],
      };
    }
    // miss
    return {
      primary: themeFx.missBg,
      secondary: themeFx.excBg,
      tertiary: themeFx.checkBg,
      text: themeFx.missText,
      ink: '#120e16',
      wash: themeFx.washMiss,
      sparks: [themeFx.missBg, '#ffffff'],
    };
  }, [effectKey, themeFx, isManga]);

  const shards = useMemo(() => {
    if (!effect || !effectKey || !cfg) return [];
    const hasSparks =
      effectKey === 'excellent' || effectKey === 'checkmate';
    if (!hasSparks || cfg.sparkCount <= 0) return [];
    const count = Math.min(48, Math.max(0, Math.round(cfg.sparkCount)));
    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 107 + effect.key * 37) % 1000;
      const angle = ((i / Math.max(1, count)) * 360 + (seed % 20)) * (Math.PI / 180);
      const dist = effectKey === 'checkmate' ? 28 + (seed % 34) : 22 + (seed % 28);
      const size = (effectKey === 'checkmate' ? 9 + (seed % 11) : 10 + (seed % 12)) * cfg.sparkSizeScale;
      return {
        id: `${effect.key}-sh-${i}`,
        color: palette.sparks[i % palette.sparks.length],
        tx: `${Math.cos(angle) * dist}vw`,
        ty: `${Math.sin(angle) * dist}vh`,
        size: `${size}px`,
        rot: `${(seed % 360) - 180}deg`,
        delay: `${Math.round((seed % 130) * cfg.durationScale)}ms`,
        dur: `${Math.round((effectKey === 'checkmate' ? 760 : 880) * cfg.durationScale)}ms`,
        isStar: effectKey === 'excellent' || i % 2 === 0,
      };
    });
  }, [effect, effectKey, cfg, palette.sparks]);

  if (!effect || !effectKey || !cfg) return null;

  const labelText = cfg.label.trim() || effectKey.toUpperCase();
  const tapeRepeat = `${labelText}  •  ${labelText}  •  ${labelText}  •  ${labelText}  •  ${labelText}  •  `;

  return (
    <div
      key={`sfx-${effect.key}`}
      className={`screen-fx-root fx-comic-root fx-kind-${effectKey} fx-theme-${themeId} fx-set-${pieceSetId}`}
      aria-hidden="true"
      style={{
        ['--fx-primary' as string]: palette.primary,
        ['--fx-secondary' as string]: palette.secondary,
        ['--fx-tertiary' as string]: palette.tertiary,
        ['--fx-text' as string]: palette.text,
        ['--fx-ink' as string]: palette.ink,
        ['--fx-wash-opacity' as string]: String(Math.min(1, cfg.washIntensity)),
        ['--fx-dur-scale' as string]: String(cfg.durationScale),
        ['--fx-stamp-scale' as string]: String(cfg.stampScale),
        ['--fx-stamp-top' as string]: `${cfg.stampTopPercent}%`,
      }}
    >
      {/* Vignette wash */}
      <div
        className="fx-wash"
        style={{
          background: `radial-gradient(circle at center, transparent 18%, ${palette.wash} 100%)`,
        }}
      />

      {/* EXCELLENT: Spinning comic starburst speed-lines! */}
      {effectKey === 'excellent' && (
        <div className="fxc-radial-burst" />
      )}

      {/* CHECK: Crisscrossing diagonal caution warning tape ribbons! */}
      {effectKey === 'check' && (
        <div className="fxc-tape-layer">
          <div className="fxc-tape fxc-tape-a">
            <span>{tapeRepeat}{tapeRepeat}</span>
          </div>
          <div className="fxc-tape fxc-tape-b">
            <span>{tapeRepeat}{tapeRepeat}</span>
          </div>
        </div>
      )}

      {/* CHECKMATE: Expanding comic shockwave ring! */}
      {effectKey === 'checkmate' && (
        <div className="fxc-shockwave-ring" />
      )}

      {/* Flying comic glints / rubble shards */}
      {shards.length > 0 && (
        <div className="fxc-shards-layer">
          {shards.map((s) => (
            <span
              key={s.id}
              className={`fxc-shard${s.isStar ? ' is-star' : ' is-chunk'}`}
              style={{
                width: s.size,
                height: s.size,
                backgroundColor: s.isStar ? undefined : s.color,
                color: s.color,
                animationDelay: s.delay,
                animationDuration: s.dur,
                ['--tx' as string]: s.tx,
                ['--ty' as string]: s.ty,
                ['--rot' as string]: s.rot,
              }}
            />
          ))}
        </div>
      )}

      {/* Centered Hero Kinetic Impact Banner (clean Persona/SF6-inspired slashes, zero jagged spikes!) */}
      <div className={`fxc-stage-anchor fxc-anchor-${effectKey}`}>
        {/* EXCELLENT: Clean twin beveled shimmer bar + star gleam flare */}
        {effectKey === 'excellent' && (
          <div className="fxc-banner fxc-banner-excellent" aria-hidden="true">
            <span className="fxc-bar-shadow" />
            <span className="fxc-bar-main" />
            <span className="fxc-bar-glint" />
            <span className="fxc-accent-line fxc-line-top" />
            <span className="fxc-accent-line fxc-line-bot" />
          </div>
        )}

        {/* CHECKMATE: Championship double-skewed impact slash + razor beam + glowing edge bars */}
        {effectKey === 'checkmate' && (
          <div className="fxc-banner fxc-banner-checkmate" aria-hidden="true">
            <span className="fxc-cm-blade fxc-cm-blade-a" />
            <span className="fxc-cm-blade fxc-cm-blade-b" />
            <span className="fxc-cm-strip" />
            <span className="fxc-cm-halftone" />
            <span className="fxc-cm-laser" />
          </div>
        )}

        {/* BLUNDER: Cracked split crimson impact banner + lightning fissure SVG */}
        {effectKey === 'blunder' && (
          <div className="fxc-banner fxc-banner-blunder" aria-hidden="true">
            <span className="fxc-bl-shard fxc-bl-left" />
            <span className="fxc-bl-shard fxc-bl-right" />
            <span className="fxc-bl-stripe" />
            <svg className="fxc-bl-crack-svg" viewBox="0 0 640 200" preserveAspectRatio="none">
              <polyline
                points="332,0 314,48 340,86 298,132 324,200"
                fill="none"
                stroke="#ffffff"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.92"
              />
              <polyline
                points="318,74 268,94 242,84"
                fill="none"
                stroke={palette.secondary}
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.82"
              />
              <polyline
                points="322,126 376,108 408,120"
                fill="none"
                stroke={palette.secondary}
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.82"
              />
            </svg>
          </div>
        )}

        {/* CHECK: Tactical angled hazard bar flanked by animated chevrons */}
        {effectKey === 'check' && (
          <div className="fxc-banner fxc-banner-check" aria-hidden="true">
            <span className="fxc-ck-plate" />
            <span className="fxc-ck-band" />
            <span className="fxc-ck-chevrons fxc-ck-left">
              <i /><i /><i />
            </span>
            <span className="fxc-ck-chevrons fxc-ck-right">
              <i /><i /><i />
            </span>
          </div>
        )}

        {/* MISS: Sweeping kinetic diagonal brush ribbon + parallel echo streaks */}
        {effectKey === 'miss' && (
          <div className="fxc-banner fxc-banner-miss" aria-hidden="true">
            <span className="fxc-ms-echo fxc-ms-echo-a" />
            <span className="fxc-ms-ribbon" />
            <span className="fxc-ms-echo fxc-ms-echo-b" />
          </div>
        )}

        {/* Dual-layer Hero Typography (stroke strictly behind fill so letters stay razor sharp!) */}
        <div className={`fxc-title fxc-title-${effectKey}`} aria-label={labelText}>
          <span className="fxc-txt-stroke" aria-hidden="true">{labelText}</span>
          <span className="fxc-txt-fill">{labelText}</span>
        </div>
      </div>
    </div>
  );
};
