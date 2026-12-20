import React from 'react';
import type { StreakStats } from '../utils/streaks';
import { CrownIcon, SkullIcon, TrophyIcon } from './StatIcons';

interface CornerStreakBadgeProps {
  streaks: StreakStats;
}

/**
 * Sleek slanted bottom-right streak banner (main menu only).
 * Auto-expands horizontally leftwards and adapts typography cleanly for
 * 1-digit, 2-digit, and 3+ digit win/loss streaks without clutter or clipping.
 */
export const CornerStreakBadge: React.FC<CornerStreakBadgeProps> = ({ streaks }) => {
  const isWin = streaks.currentWinStreak > 0;
  const isLoss = streaks.currentLoseStreak > 0;
  const count = isWin
    ? streaks.currentWinStreak
    : isLoss
      ? streaks.currentLoseStreak
      : 0;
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

  return (
    <div
      className={`streak-banner ${modeCls} ${digitTier}`}
      aria-label={ariaText}
      title={`${streaks.totalWins} Wins · ${streaks.totalLosses} Losses${streaks.bestWinStreak > 0 ? ` · Best ${streaks.bestWinStreak}` : ''}`}
    >
      {/* Top/left glowing accent rail */}
      <div className="streak-banner-surface">
        {/* Hero row: responsive number + matching full-height Skull / Crown */}
        <div className="streak-banner-hero">
          <span className={isLoss ? 'streak-loss-glyph' : 'streak-banner-number'}>
            {countStr}
          </span>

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
          ) : isWin ? (
            <span className="corner-stat-item stat-skull" aria-label={`Losses: ${streaks.totalLosses}`}>
              <SkullIcon className="corner-stat-svg" />
              <span className="corner-stat-count">{streaks.totalLosses}</span>
            </span>
          ) : (
            <>
              <span className="corner-stat-item stat-crown" aria-label={`Wins: ${streaks.totalWins}`}>
                <CrownIcon className="corner-stat-svg" />
                <span className="corner-stat-count">{streaks.totalWins}</span>
              </span>
              <span className="corner-stat-item stat-skull" aria-label={`Losses: ${streaks.totalLosses}`}>
                <SkullIcon className="corner-stat-svg" />
                <span className="corner-stat-count">{streaks.totalLosses}</span>
              </span>
            </>
          )}
          <span className="streak-stat-divider" aria-hidden="true" />
          <span className="corner-stat-item stat-trophy" aria-label={`Best streak: ${streaks.bestWinStreak}`}>
            <TrophyIcon className="corner-stat-svg" />
            <span className="corner-stat-count">{streaks.bestWinStreak}</span>
          </span>
        </div>
      </div>
    </div>
  );
};
