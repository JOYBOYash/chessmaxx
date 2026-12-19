import React, { useMemo } from 'react';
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
}

/**
 * Escalating full-viewport dopamine FX overlay (always `pointer-events: none`):
 * - Best (Blue):      HEAVIEST burst (42 sparks + light sweep + aurora wash + punch stamp)
 * - Excellent (Gold): Heavy golden spark shower (28 sparks + gleam + warm wash + stamp)
 * - Good (Green):     Pleasant light green burst (12 sparks + soft pulse + stamp)
 * - Miss (Yellow):    Quick yellow warning flash + stamp
 * - Blunder (Red):    Full-screen blood-red pulsing wash + bold crimson stamp
 * - Default:          Nothing happens!
 * - Checkmate:        Massive celebration confetti & spark shower
 */
export const ScreenFX: React.FC<ScreenFXProps> = ({ effect }) => {
  const particles = useMemo(() => {
    if (!effect) return [];
    const g = effect.grade;
    const isPositive =
      g === 'good' || g === 'excellent' || g === 'best' || Boolean(effect.isCheckmate);
    if (!isPositive) return [];

    // Escalating particle count: better move = bigger dopamine hit!
    const count = effect.isCheckmate
      ? 48
      : g === 'best'
        ? 40
        : g === 'excellent'
          ? 26
          : 12;

    const palette = effect.isCheckmate
      ? ['#1cb0f6', '#f5b400', '#58cc02', '#ffffff', '#67d4ff']
      : g === 'best'
        ? ['#1cb0f6', '#5ad6ff', '#a8ecff', '#ffffff', '#ffe033']
        : g === 'excellent'
          ? ['#f5b400', '#ffd84d', '#fff0a6', '#ffffff']
          : ['#58cc02', '#8ee642', '#d2f7ab'];

    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 97 + effect.key * 31) % 1000;
      const angle = ((i / count) * 360 + (seed % 18)) * (Math.PI / 180);
      const dist = g === 'good' ? 14 + (seed % 20) : g === 'excellent' ? 20 + (seed % 32) : 26 + (seed % 44);
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist;
      const startX = 20 + ((i * 29 + effect.key * 17) % 60);
      const startY = 18 + ((i * 43 + effect.key * 23) % 64);
      const baseSize = g === 'good' ? 6 : g === 'excellent' ? 8 : 9;
      const size = baseSize + (seed % 9);
      const delay = seed % 160;
      const dur = g === 'good' ? 640 + (seed % 260) : 780 + (seed % 460);
      const rot = ((seed % 360) - 180) * 1.8;
      const isDiamond = i % 2 === 0 && g !== 'good';
      return {
        id: `${effect.key}-${i}`,
        color: palette[i % palette.length],
        left: `${startX}vw`,
        top: `${startY}vh`,
        tx: `${tx}vw`,
        ty: `${ty}vh`,
        size: `${size}px`,
        delay: `${delay}ms`,
        dur: `${dur}ms`,
        rot: `${rot}deg`,
        isDiamond,
      };
    });
  }, [effect]);

  if (!effect) return null;

  const g = effect.grade;
  const isBlunder = g === 'blunder';
  const isMiss = g === 'miss';
  const isBest = g === 'best' && !effect.isCheckmate;
  const isExcellent = g === 'excellent';
  const isGood = g === 'good';
  const isCheckmate = Boolean(effect.isCheckmate);
  const isCheckOnly = Boolean(effect.isCheck && !isBlunder && !isCheckmate);

  // Default move with no check/mate does nothing at all
  if (!isBlunder && !isMiss && !isBest && !isExcellent && !isGood && !isCheckmate && !isCheckOnly) {
    return null;
  }

  const stamp = isCheckmate
    ? { text: 'CHECKMATE!', cls: 'fx-stamp-mate' }
    : isBlunder
      ? { text: 'BLUNDER!!', cls: 'fx-stamp-blunder' }
      : isBest
        ? { text: 'BEST MOVE!', cls: 'fx-stamp-best' }
        : isExcellent
          ? { text: 'EXCELLENT!', cls: 'fx-stamp-excellent' }
          : isGood
            ? { text: 'GOOD', cls: 'fx-stamp-good' }
            : isMiss
              ? { text: 'MISS!', cls: 'fx-stamp-miss' }
              : null;

  return (
    <div key={`sfx-${effect.key}`} className="screen-fx-root" aria-hidden="true">
      {isBlunder && <div className="fx-wash fx-wash-blunder" />}
      {isMiss && <div className="fx-wash fx-wash-miss" />}
      {isBest && <div className="fx-wash fx-wash-best" />}
      {isExcellent && <div className="fx-wash fx-wash-excellent" />}
      {isGood && <div className="fx-wash fx-wash-good" />}
      {isCheckOnly && <div className="fx-wash fx-wash-check" />}
      {isCheckmate && <div className="fx-wash fx-wash-mate" />}

      {(isBest || isExcellent || isCheckmate) && <div className="fx-light-sweep" />}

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

      {stamp && (
        <div className={`fx-stamp ${stamp.cls}`}>
          <span>{stamp.text}</span>
        </div>
      )}
    </div>
  );
};
