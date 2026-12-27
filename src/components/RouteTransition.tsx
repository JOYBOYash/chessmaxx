import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import type { AppRoute } from '../utils/router';
import { ChessPiece } from './ChessPiece';

interface RouteTransitionProps {
  active: boolean;
  seq: number;
  destination: AppRoute;
}

const ROUTE_LABELS: Record<AppRoute, string> = {
  '/': 'Main Menu',
  '/solo': 'Solo Match',
  '/brawl': 'Brawl Arena',
  '/arena': '3D Arena',
};

const RAIN_PIECES: Array<{
  type: PieceSymbol;
  color: Color;
  left: string;
  delay: string;
  duration: string;
  rotStart: string;
  rotEnd: string;
  size: number;
}> = [
  { type: 'p', color: 'w', left: '8%', delay: '0s', duration: '2.4s', rotStart: '-16deg', rotEnd: '54deg', size: 52 },
  { type: 'r', color: 'b', left: '20%', delay: '0.28s', duration: '2.6s', rotStart: '12deg', rotEnd: '-48deg', size: 58 },
  { type: 'b', color: 'w', left: '34%', delay: '0.58s', duration: '2.3s', rotStart: '-24deg', rotEnd: '36deg', size: 56 },
  { type: 'n', color: 'b', left: '50%', delay: '0.16s', duration: '2.7s', rotStart: '20deg', rotEnd: '-56deg', size: 60 },
  { type: 'q', color: 'w', left: '66%', delay: '0.44s', duration: '2.5s', rotStart: '-10deg', rotEnd: '44deg', size: 58 },
  { type: 'k', color: 'b', left: '80%', delay: '0.1s', duration: '2.8s', rotStart: '16deg', rotEnd: '-42deg', size: 60 },
  { type: 'p', color: 'b', left: '91%', delay: '0.68s', duration: '2.4s', rotStart: '18deg', rotEnd: '-40deg', size: 50 },
  { type: 'n', color: 'w', left: '15%', delay: '1.25s', duration: '2.5s', rotStart: '-20deg', rotEnd: '46deg', size: 56 },
  { type: 'r', color: 'w', left: '72%', delay: '1.4s', duration: '2.5s', rotStart: '14deg', rotEnd: '-52deg', size: 54 },
  { type: 'b', color: 'b', left: '42%', delay: '1.55s', duration: '2.35s', rotStart: '-14deg', rotEnd: '38deg', size: 56 },
];

const SPARK_ANGLES = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];

/**
 * Smooth 4-second theme-aware transition screen where pieces rain down
 * and opposing pieces clash cleanly at midpoint while the route swaps.
 */
export const RouteTransition: React.FC<RouteTransitionProps> = ({
  active,
  seq,
  destination,
}) => {
  if (!active) return null;

  return (
    <div key={seq} className="route-transition" aria-live="polite" aria-label={`Loading ${ROUTE_LABELS[destination]}`}>
      <div className="build-version-tag">version v.a.1</div>

      {/* Theme-matched subtle orb */}
      <div className="rt-ambient-orb" aria-hidden="true" />

      {/* Continuous falling pieces shower across active piece set */}
      <div className="rt-rain" aria-hidden="true">
        {RAIN_PIECES.map((p, i) => (
          <div
            key={i}
            className="rt-rain-piece"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              animationDuration: p.duration,
              ['--rt-rot-start' as string]: p.rotStart,
              ['--rt-rot-end' as string]: p.rotEnd,
            }}
          >
            <ChessPiece type={p.type} color={p.color} className="rt-piece-svg" />
          </div>
        ))}
      </div>

      {/* Centered dramatic clash + destination label + smooth 4s bar */}
      <div className="rt-center">
        <div className="rt-clash-stage" aria-hidden="true">
          <div className="rt-clash-left">
            <ChessPiece type="q" color="w" className="rt-clash-svg" />
          </div>
          <div className="rt-clash-right">
            <ChessPiece type="k" color="b" className="rt-clash-svg" />
          </div>
          <div className="rt-clash-burst">
            {SPARK_ANGLES.map((angle) => (
              <span
                key={angle}
                className="rt-clash-spark"
                style={{ ['--rt-angle' as string]: `${angle}deg` }}
              />
            ))}
          </div>
        </div>
        <div className="rt-label">{ROUTE_LABELS[destination]}</div>
        <div className="rt-progress-track" aria-hidden="true">
          <div className="rt-progress-fill" />
        </div>
      </div>
    </div>
  );
};
