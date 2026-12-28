import React, { useEffect, useState } from 'react';

interface BootScreenProps {
  onDone: () => void;
  wordmark: React.ReactNode;
}

export const BootScreen: React.FC<BootScreenProps> = ({ onDone, wordmark }) => {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const holdMs = reduced ? 900 : 3580;
    const fadeMs = reduced ? 240 : 420;

    const tLeave = window.setTimeout(() => setLeaving(true), holdMs);
    const tDone = window.setTimeout(() => onDone(), holdMs + fadeMs);

    return () => {
      window.clearTimeout(tLeave);
      window.clearTimeout(tDone);
    };
  }, [onDone]);

  return (
    <div
      className={`boot-screen${leaving ? ' boot-leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading Chess Maxx"
    >
      <div className="build-version-tag">version v.a.0</div>

      {/* Theme-matched ambient glow behind logo */}
      <div className="boot-ambient-orb" aria-hidden="true" />

      {/* Subtle ambient mini chessboard grid ripple */}
      <div className="boot-checker-glow" aria-hidden="true">
        {Array.from({ length: 16 }).map((_, i) => {
          const r = Math.floor(i / 4);
          const c = i % 4;
          const isDark = (r + c) % 2 === 1;
          return (
            <span
              key={i}
              className={`boot-tile${isDark ? ' tile-dark' : ''}`}
              style={{ animationDelay: `${(r + c) * 90}ms` }}
            />
          );
        })}
      </div>

      {/* Tactile centerpiece: breathing 3D logo badge + wordmark + 4s progress bar */}
      <div className="boot-center">
        <div className="boot-logo-badge">
          <img
            src="/logo_chessmaxx.svg"
            alt="Chess Maxx"
            className="boot-logo-img"
          />
        </div>
        <div className="boot-title">{wordmark}</div>
        <div className="boot-progress-track" aria-hidden="true">
          <div className="boot-progress-fill" />
        </div>
        <div className="boot-status-label">Setting up the board...</div>
      </div>
    </div>
  );
};
