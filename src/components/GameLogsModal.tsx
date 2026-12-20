import React, { useEffect } from 'react';
import type { GameLogEntry } from '../utils/gameLogs';
import type { StreakStats } from '../utils/streaks';
import { ActionButton } from './ActionButton';
import { CrownIcon, SkullIcon, TrophyIcon } from './StatIcons';

interface GameLogsModalProps {
  open: boolean;
  logs: GameLogEntry[];
  streaks?: StreakStats;
  onClear: () => void;
  onClose: () => void;
}

function formatWhen(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const GameLogsModal: React.FC<GameLogsModalProps> = ({
  open,
  logs,
  streaks,
  onClear,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-card logs-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logs-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-header">
          <h2 id="logs-title" className="modal-title">
            Game Logs
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close game logs"
          >
            <svg viewBox="0 0 24 24" className="icon-svg" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </svg>
          </button>
        </div>

        {streaks && (streaks.totalWins > 0 || streaks.totalLosses > 0 || streaks.totalDraws > 0) && (
          <div className="logs-stats-bar" aria-label="Match streak summary">
            <span className="logs-stat-item logs-item-crown" aria-label={`Wins: ${streaks.totalWins}`} title="Wins">
              <CrownIcon className="logs-stat-icon" />
              <span className="logs-stat-val">{streaks.totalWins}</span>
            </span>
            <span className="logs-stat-divider" aria-hidden="true" />
            <span className="logs-stat-item logs-item-skull" aria-label={`Losses: ${streaks.totalLosses}`} title="Losses">
              <SkullIcon className="logs-stat-icon" />
              <span className="logs-stat-val">{streaks.totalLosses}</span>
            </span>
            <span className="logs-stat-divider" aria-hidden="true" />
            <span className="logs-stat-item logs-item-trophy" aria-label={`Best streak: ${streaks.bestWinStreak}`} title="Best Streak">
              <TrophyIcon className="logs-stat-icon" />
              <span className="logs-stat-val">{streaks.bestWinStreak}</span>
            </span>
          </div>
        )}

        <div className="logs-body">
          {logs.length === 0 ? (
            <div className="logs-empty">
              No finished games yet. Complete a match to see the scores and winner here!
            </div>
          ) : (
            <div className="logs-list">
              {logs.map((entry) => {
                const winnerLabel =
                  entry.winner === 'w'
                    ? 'White Won'
                    : entry.winner === 'b'
                      ? 'Black Won'
                      : 'Draw';
                const winnerCls =
                  entry.winner === 'w'
                    ? 'log-badge-white'
                    : entry.winner === 'b'
                      ? 'log-badge-black'
                      : 'log-badge-draw';

                return (
                  <div key={entry.id} className="log-row">
                    <div className="log-left">
                      <span className={`log-winner-badge ${winnerCls}`}>{winnerLabel}</span>
                      <span className="log-meta">
                        {entry.reason} · {formatWhen(entry.timestamp)}
                      </span>
                    </div>

                    <div className="log-scores" aria-label={`White ${entry.whiteScore}, Black ${entry.blackScore}`}>
                      <span className={`log-score-chip chip-white${entry.winner === 'w' ? ' chip-win' : ''}`}>
                        <span className="score-side-dot dot-white" />×{entry.whiteScore}
                      </span>
                      <span className={`log-score-chip chip-black${entry.winner === 'b' ? ' chip-win' : ''}`}>
                        <span className="score-side-dot dot-black" />×{entry.blackScore}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="modal-actions">
          {logs.length > 0 && (
            <ActionButton
              className="btn-secondary modal-btn btn-quit"
              confirm={{
                title: 'Clear game logs?',
                message: 'All saved match history will be permanently removed.',
                confirmLabel: 'Clear Logs',
                variant: 'red',
              }}
              onAction={onClear}
            >
              Clear
            </ActionButton>
          )}
          <button type="button" className="btn-play-solid modal-btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
