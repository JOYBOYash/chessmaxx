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

      {/* Centered Hero Comic Splash */}
      <div className="fxc-stage-anchor">
        {/* BLUNDER: Jagged double-spiked flame clash plate + lightning bolt */}
        {effectKey === 'blunder' && (
          <svg className="fxc-plate-svg fxc-plate-clash" viewBox="0 0 640 240" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id={`fxc-bl-grad-${effect.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.primary} />
                <stop offset="100%" stopColor={palette.secondary} />
              </linearGradient>
              <pattern id={`fxc-bl-dots-${effect.key}`} width="10" height="10" patternUnits="userSpaceOnUse">
                <circle cx="5" cy="5" r="2.2" fill={palette.ink} opacity="0.22" />
              </pattern>
            </defs>
            <polygon
              points="18,46 92,84 128,18 190,74 260,34 320,66 392,16 446,72 528,28 548,86 626,42 560,132 618,176 526,184 484,228 422,180 342,226 290,176 218,224 176,178 96,214 102,164 22,160 88,120"
              fill={palette.ink}
            />
            <polygon
              points="48,66 108,96 142,40 198,88 262,56 320,82 384,38 438,88 510,50 532,98 594,64 538,132 582,164 510,168 474,202 418,164 344,202 292,162 224,198 184,162 118,188 122,152 54,148 108,120"
              fill={`url(#fxc-bl-grad-${effect.key})`}
            />
            <polygon
              points="48,66 108,96 142,40 198,88 262,56 320,82 384,38 438,88 510,50 532,98 594,64 538,132 582,164 510,168 474,202 418,164 344,202 292,162 224,198 184,162 118,188 122,152 54,148 108,120"
              fill={`url(#fxc-bl-dots-${effect.key})`}
            />
          </svg>
        )}

        {/* CHECKMATE: Razor-sharp comic K.O. spike burst */}
        {effectKey === 'checkmate' && (
          <svg className="fxc-plate-svg fxc-plate-ko" viewBox="0 0 680 280" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id={`fxc-ko-grad-${effect.key}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={palette.tertiary} />
                <stop offset="55%" stopColor={palette.primary} />
                <stop offset="100%" stopColor={palette.secondary} />
              </linearGradient>
              <pattern id={`fxc-ko-dots-${effect.key}`} width="11" height="11" patternUnits="userSpaceOnUse">
                <circle cx="4" cy="4" r="2.1" fill="#ffffff" opacity="0.24" />
              </pattern>
            </defs>
            <polygon
              points="20,92 146,112 104,26 226,96 296,10 344,88 456,14 446,96 588,36 534,116 664,104 548,164 636,226 496,204 476,270 374,208 294,266 250,202 126,250 156,184 18,196 130,148"
              fill={palette.ink}
            />
            <polygon
              points="64,108 168,124 134,54 236,112 298,38 344,104 434,42 428,112 544,64 504,128 612,120 518,162 586,206 476,188 462,240 374,190 302,238 262,188 164,222 186,170 68,178 158,144"
              fill={`url(#fxc-ko-grad-${effect.key})`}
            />
            <polygon
              points="64,108 168,124 134,54 236,112 298,38 344,104 434,42 428,112 544,64 504,128 612,120 518,162 586,206 476,188 462,240 374,190 302,238 262,188 164,222 186,170 68,178 158,144"
              fill={`url(#fxc-ko-dots-${effect.key})`}
            />
          </svg>
        )}

        {/* CHECK: Horned angular comic warning badge */}
        {effectKey === 'check' && (
          <svg className="fxc-plate-svg fxc-plate-check" viewBox="0 0 560 190" preserveAspectRatio="xMidYMid meet">
            <polygon
              points="16,136 90,62 66,18 176,56 280,14 384,56 494,18 470,62 544,136 446,144 378,176 280,152 182,176 114,144"
              fill={palette.ink}
            />
            <polygon
              points="46,124 114,66 104,40 190,68 280,34 370,68 456,40 446,66 514,124 432,130 370,156 280,136 190,156 128,130"
              fill={palette.secondary}
            />
          </svg>
        )}

        {/* MISS: Diagonal flame-tipped comic brush slash */}
        {effectKey === 'miss' && (
          <svg className="fxc-plate-svg fxc-plate-slash" viewBox="0 0 620 170" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id={`fxc-ms-grad-${effect.key}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor={palette.primary} />
                <stop offset="55%" stopColor={palette.secondary} />
                <stop offset="100%" stopColor={palette.tertiary} />
              </linearGradient>
            </defs>
            <polygon
              points="8,118 98,42 152,60 546,14 612,56 518,128 454,116 74,158"
              fill={palette.ink}
            />
            <polygon
              points="40,112 118,56 164,70 532,32 580,62 496,116 442,106 86,142"
              fill={`url(#fxc-ms-grad-${effect.key})`}
            />
          </svg>
        )}

        {/* Hero Typography */}
        <div className={`fxc-title fxc-title-${effectKey}`} data-text={labelText}>
          <span>{labelText}</span>
        </div>
      </div>
    </div>
  );
};
