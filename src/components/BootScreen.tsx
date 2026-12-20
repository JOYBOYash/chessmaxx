import React, { useEffect, useState } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import { ChessPiece } from './ChessPiece';

interface BootScreenProps {
  onDone: () => void;
  wordmark: React.ReactNode;
}

const BOOT_FALLERS: Array<{
  type: PieceSymbol;
  color: Color;
  left: string;
  delay: string;
  duration: string;
  rot: string;
  size: number;
}> = [
  { type: 'n', color: 'w', left: '10%', delay: '0s', duration: '2.8s', rot: '-24deg', size: 64 },
  { type: 'r', color: 'b', left: '24%', delay: '0.5s', duration: '3.1s', rot: '22deg', size: 58 },
  { type: 'b', color: 'w', left: '40%', delay: '1.1s', duration: '2.9s', rot: '-18deg', size: 56 },
  { type: 'q', color: 'b', left: '62%', delay: '0.3s', duration: '3.2s', rot: '26deg', size: 68 },
  { type: 'k', color: 'w', left: '78%', delay: '0.9s', duration: '3s', rot: '-20deg', size: 66 },
  { type: 'p', color: 'b', left: '90%', delay: '1.4s', duration: '2.7s', rot: '28deg', size: 52 },
];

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
      <div className="build-version-tag">version v.a.1</div>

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

      {/* Smooth falling chess pieces using the active piece set & theme */}
      <div className="boot-fallers" aria-hidden="true">
        {BOOT_FALLERS.map((p, idx) => (
          <div
            key={idx}
            className="boot-faller"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              animationDuration: p.duration,
              ['--fall-rot' as string]: p.rot,
            }}
          >
            <ChessPiece type={p.type} color={p.color} className="boot-faller-svg" />
          </div>
        ))}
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
