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
  rot: string;
  size: number;
}> = [
  { type: 'n', color: 'w', left: '12%', delay: '0.05s', rot: '-22deg', size: 68 },
  { type: 'r', color: 'b', left: '28%', delay: '0.18s', rot: '18deg', size: 60 },
  { type: 'q', color: 'w', left: '72%', delay: '0.12s', rot: '26deg', size: 70 },
  { type: 'b', color: 'b', left: '86%', delay: '0.24s', rot: '-18deg', size: 62 },
];

export const BootScreen: React.FC<BootScreenProps> = ({ onDone, wordmark }) => {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const holdMs = reduced ? 420 : 1280;
    const fadeMs = reduced ? 180 : 380;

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

      {/* Subtle ambient mini chessboard grid glow */}
      <div className="boot-checker-glow" aria-hidden="true">
        {Array.from({ length: 16 }).map((_, i) => {
          const r = Math.floor(i / 4);
          const c = i % 4;
          const isDark = (r + c) % 2 === 1;
          return (
            <span
              key={i}
              className={`boot-tile${isDark ? ' tile-dark' : ''}`}
              style={{ animationDelay: `${(r + c) * 55}ms` }}
            />
          );
        })}
      </div>

      {/* Ambient tumbling chess pieces using the active piece set */}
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
              ['--fall-rot' as string]: p.rot,
            }}
          >
            <ChessPiece type={p.type} color={p.color} className="boot-faller-svg" />
          </div>
        ))}
      </div>

      {/* Tactile centerpiece: bouncing green 3D logo badge + wordmark + loading bar */}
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
      </div>
    </div>
  );
};
