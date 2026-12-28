import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface DriftwoodPieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * 2D preview icons matching the 3D textured turned-wood Driftwood set:
 * Blonde Maple (White) vs Espresso Walnut (Black) with carved groove rings.
 */
export const DriftwoodPiece: React.FC<DriftwoodPieceProps> = ({ type, color, className }) => {
  const isW = color === 'w';
  const wood = isW ? '#EDD8B2' : '#59331D';
  const groove = isW ? '#8C6538' : '#C49664';
  const base = isW ? '#D9BC8C' : '#3B2113';
  const ink = '#2B190D';

  return (
    <svg viewBox="0 0 64 64" className={className ? `piece-svg ${className}` : 'piece-svg'} aria-hidden="true">
      <ellipse cx="32" cy="56" rx="18" ry="5" fill={base} stroke={ink} strokeWidth="2.2" />
      {type === 'p' && (
        <>
          <polygon points="18,54 32,20 46,54" fill={wood} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="21" y1="46" x2="43" y2="46" stroke={groove} strokeWidth="3" />
        </>
      )}
      {type === 'r' && (
        <>
          <path d="M19 54 Q26 36 20 18 L44 18 Q38 36 45 54 Z" fill={wood} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="24" y1="36" x2="40" y2="36" stroke={groove} strokeWidth="3" />
        </>
      )}
      {type === 'n' && (
        <>
          <path d="M21 54 L21 12 L43 12 L43 28 L32 28 L32 37 L41 44 L41 54 Z" fill={wood} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="21" y1="47" x2="41" y2="47" stroke={groove} strokeWidth="2.8" />
        </>
      )}
      {type === 'b' && (
        <>
          <polygon points="19,54 32,8 45,54" fill={wood} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="23" y1="42" x2="41" y2="42" stroke={groove} strokeWidth="2.8" />
          <line x1="27" y1="28" x2="37" y2="28" stroke={groove} strokeWidth="2.6" />
        </>
      )}
      {type === 'q' && (
        <>
          <path d="M18 54 Q26 34 20 14 L44 14 Q38 34 46 54 Z" fill={wood} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="21" y1="22" x2="43" y2="22" stroke={groove} strokeWidth="3" />
        </>
      )}
      {type === 'k' && (
        <>
          <path d="M18 54 Q26 34 21 16 L43 16 Q38 34 46 54 Z" fill={wood} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="22" y1="24" x2="42" y2="24" stroke={groove} strokeWidth="3" />
          <path d="M29 4 H35 V8 H39 V13 H35 V16 H29 V13 H25 V8 H29 Z" fill={groove} stroke={ink} strokeWidth="1.6" />
        </>
      )}
    </svg>
  );
};
