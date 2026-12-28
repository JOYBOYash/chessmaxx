import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface AnimePieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * 2D preview icons matching the 3D Anime helical spiral-ribbon set:
 * Frost Pearl + Cyan core (White) vs Graphite Slate + Coral-Amber core (Black).
 */
export const AnimePiece: React.FC<AnimePieceProps> = ({ type, color, className }) => {
  const isW = color === 'w';
  const body = isW ? '#E8F7FF' : '#2B3142';
  const core = isW ? '#06B6D4' : '#FF7B54';
  const base = isW ? '#0891B2' : '#EA580C';
  const ink = isW ? '#0E2836' : '#11151F';

  return (
    <svg viewBox="0 0 64 64" className={className ? `piece-svg ${className}` : 'piece-svg'} aria-hidden="true">
      <ellipse cx="32" cy="56" rx="18" ry="5" fill={base} stroke={ink} strokeWidth="2.2" />
      {type === 'p' && (
        <>
          <path d="M22 54 Q27 40 24 30 L40 30 Q37 40 42 54 Z" fill={core} stroke={ink} strokeWidth="2.2" />
          <path d="M22 54 L36 30 M29 54 L42 36" stroke={body} strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="32" cy="22" r="10" fill={body} stroke={ink} strokeWidth="2.2" />
        </>
      )}
      {type === 'r' && (
        <>
          <path d="M19 54 Q23 36 20 22 L44 22 Q41 36 45 54 Z" fill={core} stroke={ink} strokeWidth="2.2" />
          <path d="M20 54 L36 22 M28 54 L44 26 M20 38 L28 22" stroke={body} strokeWidth="4.6" strokeLinecap="round" />
          <rect x="17" y="16" width="30" height="7" rx="2.5" fill={body} stroke={ink} strokeWidth="2.2" />
        </>
      )}
      {type === 'n' && (
        <>
          <path d="M20 54 Q22 46 22 42 L42 42 Q42 46 44 54 Z" fill={core} stroke={ink} strokeWidth="2.2" />
          <path d="M22 54 L32 42 M32 54 L42 42" stroke={body} strokeWidth="4" strokeLinecap="round" />
          <path d="M22 42 L20 22 L32 10 L46 22 L40 31 L33 27 L37 42 Z" fill={body} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M32 10 L35 28" stroke={core} strokeWidth="2" />
        </>
      )}
      {type === 'b' && (
        <>
          <path d="M21 54 Q27 38 25 28 L39 28 Q37 38 43 54 Z" fill={core} stroke={ink} strokeWidth="2.2" />
          <path d="M22 54 L36 28 M31 54 L41 36" stroke={body} strokeWidth="4.4" strokeLinecap="round" />
          <ellipse cx="32" cy="20" rx="10" ry="11" fill={core} stroke={ink} strokeWidth="2.2" />
          <path d="M24 27 Q32 14 40 27 M26 15 Q32 22 39 16" stroke={body} strokeWidth="3.6" fill="none" strokeLinecap="round" />
          <circle cx="32" cy="8" r="2.8" fill={core} stroke={ink} strokeWidth="1.6" />
        </>
      )}
      {type === 'q' && (
        <>
          <path d="M18 54 Q27 34 18 14 L46 14 Q37 34 46 54 Z" fill={core} stroke={ink} strokeWidth="2.2" />
          <path d="M19 54 L40 14 M28 54 L46 20 M18 36 L29 14" stroke={body} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M18 14 L23 8 L28 14 L32 7 L36 14 L41 8 L46 14" stroke={core} strokeWidth="2.6" fill="none" strokeLinejoin="round" />
        </>
      )}
      {type === 'k' && (
        <>
          <path d="M19 54 Q27 38 22 25 L42 25 Q37 38 45 54 Z" fill={core} stroke={ink} strokeWidth="2.2" />
          <path d="M20 54 L38 25 M30 54 L43 32" stroke={body} strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="32" cy="18" rx="11" ry="10" fill={core} stroke={ink} strokeWidth="2.2" />
          <path d="M22 24 Q32 10 42 24 M26 10 Q32 20 39 12" stroke={body} strokeWidth="3.6" fill="none" strokeLinecap="round" />
          <polygon points="32,2 35,9 29,9" fill={core} stroke={ink} strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
};
