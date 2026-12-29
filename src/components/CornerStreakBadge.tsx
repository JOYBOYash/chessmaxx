import React, { useEffect, useState } from 'react';
import type { PvpMatchEntry } from '../utils/pvpHistory';
import type { StreakStats } from '../utils/streaks';
import { CrownIcon, SkullIcon, TrophyIcon } from './StatIcons';

interface CornerStreakBadgeProps {
  streaks: StreakStats;
  pvpHistory: PvpMatchEntry[];
  /** True once boot screen / page transition finishes so the user watches the number transform live. */
  ready?: boolean;
}

const LAST_SHOWN_KEY = 'chess-maxx-last-shown-streak';
const TOTAL_HISTORY_SLOTS = 4;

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

const HistoryHex: React.FC<{
  kind: 'win' | 'loss' | 'draw' | 'empty';
}> = ({ kind }) => (
  <svg viewBox="0 0 28 30" className="sh-hex-svg" aria-hidden="true">
    <polygon points="14,1.5 26,8.5 26,21.5 14,28.5 2,21.5 2,8.5" className="sh-hex-shape" />
    {kind === 'win' && (
      <path
        d="M8.5 15.5l3.6 3.6 7.4-7.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
    {kind === 'loss' && (
      <path
        d="M9.5 10.5l9 9M18.5 10.5l-9 9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    )}
    {kind === 'draw' && (
      <line
        x1="8.5"
        y1="15"
        x2="19.5"
        y2="15"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    )}
    {kind === 'empty' && (
      <circle cx="14" cy="15" r="2" fill="currentColor" opacity="0.35" />
    )}
  </svg>
);

/**
 * Original sleek slanted bottom-right streak banner, extended cleanly with a
 * compact 7-match PvP history hex strip underneath.
 */
export const CornerStreakBadge: React.FC<CornerStreakBadgeProps> = ({
  streaks,
  pvpHistory,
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

  // Display oldest -> newest across the 4 hex slots so rightmost played hex is the latest match
  const recentFour = pvpHistory.slice(0, TOTAL_HISTORY_SLOTS).reverse();
  const activeIdx = recentFour.length > 0 ? recentFour.length - 1 : -1;

  const historySlots = Array.from({ length: TOTAL_HISTORY_SLOTS }, (_, i) => {
    const entry = recentFour[i] ?? null;
    return {
      index: i,
      entry,
      kind: (entry ? entry.result : 'empty') as 'win' | 'loss' | 'draw' | 'empty',
      isLatest: i === activeIdx,
    };
  });

  return (
    <div
      className={`streak-banner ${modeCls} ${digitTier}${rollState.active ? ' banner-level-up' : ''}`}
      aria-label={ariaText}
    >
      <div className="streak-banner-surface streak-banner-extended">
        {mode === 'idle' ? (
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
              <span className="corner-stat-item stat-trophy" aria-label={`Best streak: ${streaks.bestWinStreak}`}>
                <TrophyIcon className="corner-stat-svg" />
                <span className="corner-stat-count">{streaks.bestWinStreak}</span>
              </span>
            </div>
          </>
        )}

        {/* Clean 4-match hexagonal history strip (no separator lines) */}
        <div className="streak-history-strip" role="list" aria-label="Last 4 PvP matches">
          {historySlots.map((slot) => {
            const tip = slot.entry
              ? `${slot.entry.result.toUpperCase()} vs ${slot.entry.opponentName} (${slot.entry.myScore}-${slot.entry.oppScore}) · ${slot.entry.timeLabel}`
              : `Match ${slot.index + 1}`;
            return (
              <span
                key={slot.index}
                role="listitem"
                title={tip}
                className={[
                  'sh-hex-slot',
                  `sh-${slot.kind}`,
                  slot.isLatest ? 'sh-latest' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <HistoryHex kind={slot.kind} />
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};
