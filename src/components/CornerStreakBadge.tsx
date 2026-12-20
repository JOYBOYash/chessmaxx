import React, { useEffect, useState } from 'react';
import type { StreakStats } from '../utils/streaks';
import { CrownIcon, SkullIcon, TrophyIcon } from './StatIcons';

interface CornerStreakBadgeProps {
  streaks: StreakStats;
  /** True once boot screen / page transition finishes so the user watches the number transform live. */
  ready?: boolean;
}

const LAST_SHOWN_KEY = 'chess-maxx-last-shown-streak';

interface ShownSnapshot {
  mode: 'win' | 'loss' | 'idle';
  count: number;
}

function readLastShown(): ShownSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_SHOWN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ShownSnapshot>;
    if (
      (parsed.mode === 'win' || parsed.mode === 'loss' || parsed.mode === 'idle') &&
      typeof parsed.count === 'number'
    ) {
      return { mode: parsed.mode, count: parsed.count };
    }
    return null;
  } catch {
    return null;
  }
}

function writeLastShown(snap: ShownSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_SHOWN_KEY, JSON.stringify(snap));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Sleek slanted bottom-right streak banner (main menu only).
 * - With no active streak / pre-match data: cleanly stacks Wins, Losses, and Best vertically (no giant 0).
 * - When a win/loss streak increases: transforms the previous number into the new one live in front of the user.
 */
export const CornerStreakBadge: React.FC<CornerStreakBadgeProps> = ({
  streaks,
  ready = true,
}) => {
  const isWin = streaks.currentWinStreak > 0;
  const isLoss = streaks.currentLoseStreak > 0;
  const mode: 'win' | 'loss' | 'idle' = isWin ? 'win' : isLoss ? 'loss' : 'idle';
  const count = isWin
    ? streaks.currentWinStreak
    : isLoss
      ? streaks.currentLoseStreak
      : 0;

  const [rollState, setRollState] = useState<{
    active: boolean;
    from: number;
    to: number;
    seq: number;
  }>({ active: false, from: count, to: count, seq: 0 });

  useEffect(() => {
    if (!ready) return;
    if (mode === 'idle') {
      writeLastShown({ mode: 'idle', count: 0 });
      return;
    }

    const prev = readLastShown();
    const shouldAnimate =
      prev !== null &&
      ((prev.mode === mode && count > prev.count) ||
        (prev.mode !== mode && count >= 1));

    if (shouldAnimate) {
      const fromVal = prev.mode === mode ? prev.count : 0;
      const startTimer = window.setTimeout(() => {
        setRollState((curr) => ({
          active: true,
          from: fromVal,
          to: count,
          seq: curr.seq + 1,
        }));
        writeLastShown({ mode, count });
      }, 260);

      const settleTimer = window.setTimeout(() => {
        setRollState((curr) => ({ ...curr, active: false, from: count, to: count }));
      }, 1250);

      return () => {
        window.clearTimeout(startTimer);
        window.clearTimeout(settleTimer);
      };
    }

    writeLastShown({ mode, count });
  }, [ready, mode, count]);

  const modeCls = isWin ? 'banner-win' : isLoss ? 'banner-loss' : 'banner-idle';
  const countStr = String(count);
  const digitTier =
    countStr.length >= 4
      ? 'digits-4'
      : countStr.length === 3
        ? 'digits-3'
        : countStr.length === 2
          ? 'digits-2'
          : 'digits-1';

  const ariaText = isWin
    ? `Win streak ${count}, Losses ${streaks.totalLosses}, Best ${streaks.bestWinStreak}`
    : isLoss
      ? `Loss streak ${count}, Wins ${streaks.totalWins}, Best ${streaks.bestWinStreak}`
      : `Wins ${streaks.totalWins}, Losses ${streaks.totalLosses}, Best ${streaks.bestWinStreak}`;

  const glyphClass = isLoss ? 'streak-loss-glyph' : 'streak-banner-number';

  return (
    <div
      className={`streak-banner ${modeCls} ${digitTier}${rollState.active ? ' banner-level-up' : ''}`}
      aria-label={ariaText}
      title={`${streaks.totalWins} Wins · ${streaks.totalLosses} Losses${streaks.bestWinStreak > 0 ? ` · Best ${streaks.bestWinStreak}` : ''}`}
    >
      <div className="streak-banner-surface">
        {mode === 'idle' ? (
          /* Clean 3-row vertical stack when there is no active streak / no pre-match data */
          <div className="streak-banner-stacked">
            <span className="corner-stat-item stat-crown" aria-label={`Wins: ${streaks.totalWins}`}>
              <CrownIcon className="corner-stat-svg" />
              <span className="corner-stat-count">{streaks.totalWins}</span>
            </span>
            <span className="corner-stat-item stat-skull" aria-label={`Losses: ${streaks.totalLosses}`}>
              <SkullIcon className="corner-stat-svg" />
              <span className="corner-stat-count">{streaks.totalLosses}</span>
            </span>
            <span className="corner-stat-item stat-trophy" aria-label={`Best streak: ${streaks.bestWinStreak}`}>
              <TrophyIcon className="corner-stat-svg" />
              <span className="corner-stat-count">{streaks.bestWinStreak}</span>
            </span>
          </div>
        ) : (
          <>
            {/* Hero row: live transforming streak number + matching Skull / Crown */}
            <div className="streak-banner-hero">
              <div className="streak-roll-slot" aria-live="polite">
                {rollState.active ? (
                  <div key={rollState.seq} className="streak-roll-pair">
                    <span className={`${glyphClass} streak-roll-old`} aria-hidden="true">
                      {rollState.from}
                    </span>
                    <span className={`${glyphClass} streak-roll-new`}>
                      {rollState.to}
                    </span>
                  </div>
                ) : (
                  <span className={glyphClass}>{countStr}</span>
                )}
              </div>

              {isLoss && <SkullIcon className="streak-hero-icon hero-skull" />}
              {isWin && <CrownIcon className="streak-hero-icon hero-crown" />}
            </div>

            {/* Clean secondary stats strip tucked neatly below the hero & drips */}
            <div className="streak-banner-stats">
              {isLoss ? (
                <span className="corner-stat-item stat-crown" aria-label={`Wins: ${streaks.totalWins}`}>
                  <CrownIcon className="corner-stat-svg" />
                  <span className="corner-stat-count">{streaks.totalWins}</span>
                </span>
              ) : (
                <span className="corner-stat-item stat-skull" aria-label={`Losses: ${streaks.totalLosses}`}>
                  <SkullIcon className="corner-stat-svg" />
                  <span className="corner-stat-count">{streaks.totalLosses}</span>
                </span>
              )}
              <span className="streak-stat-divider" aria-hidden="true" />
              <span className="corner-stat-item stat-trophy" aria-label={`Best streak: ${streaks.bestWinStreak}`}>
                <TrophyIcon className="corner-stat-svg" />
                <span className="corner-stat-count">{streaks.bestWinStreak}</span>
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
