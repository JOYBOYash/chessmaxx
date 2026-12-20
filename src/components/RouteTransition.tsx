import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import { ChessPiece } from './ChessPiece';

interface RouteTransitionProps {
  active: boolean;
  seq: number;
}

const RAIN_PIECES: Array<{
  type: PieceSymbol;
  color: Color;
  left: string;
  delay: string;
  rotStart: string;
  rotEnd: string;
  size: number;
}> = [
  { type: 'p', color: 'w', left: '10%', delay: '0ms', rotStart: '-16deg', rotEnd: '54deg', size: 54 },
  { type: 'r', color: 'b', left: '24%', delay: '45ms', rotStart: '12deg', rotEnd: '-48deg', size: 60 },
  { type: 'b', color: 'w', left: '42%', delay: '20ms', rotStart: '-24deg', rotEnd: '36deg', size: 58 },
  { type: 'n', color: 'b', left: '58%', delay: '55ms', rotStart: '20deg', rotEnd: '-56deg', size: 62 },
  { type: 'q', color: 'w', left: '74%', delay: '30ms', rotStart: '-10deg', rotEnd: '44deg', size: 58 },
  { type: 'p', color: 'b', left: '89%', delay: '65ms', rotStart: '18deg', rotEnd: '-40deg', size: 52 },
];

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * Fast, punchy page transition where opposing chess pieces clash at center
 * while sculpted pieces tumble down across the theme-matched curtain.
 */
export const RouteTransition: React.FC<RouteTransitionProps> = ({ active, seq }) => {
  if (!active) return null;

  return (
    <div key={seq} className="route-transition" aria-hidden="true">
      {/* Falling pieces shower */}
      <div className="rt-rain">
        {RAIN_PIECES.map((p, i) => (
          <div
            key={i}
            className="rt-rain-piece"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              ['--rt-rot-start' as string]: p.rotStart,
              ['--rt-rot-end' as string]: p.rotEnd,
            }}
          >
            <ChessPiece type={p.type} color={p.color} className="rt-piece-svg" />
          </div>
        ))}
      </div>

      {/* Dramatic midpoint piece clash */}
      <div className="rt-clash-stage">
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
    </div>
  );
};
