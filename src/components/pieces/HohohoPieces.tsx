import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface HohohoPieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * 2D preview icons matching the full 3D Hohoho holiday cast:
 * Gingerbread Pawn, Toy Soldier Rook, Reindeer Antler Knight,
 * Christmas Tree Bishop, Angel Queen, and Santa Claus King!
 */
export const HohohoPiece: React.FC<HohohoPieceProps> = ({ type, color, className }) => {
  const isW = color === 'w';
  const base = isW ? '#D62828' : '#15803D';
  const coat = isW ? '#D62828' : '#166534';
  const ink = '#231510';

  return (
    <svg viewBox="0 0 64 64" className={className ? `piece-svg ${className}` : 'piece-svg'} aria-hidden="true">
      <ellipse cx="32" cy="56" rx="18" ry="5" fill={base} stroke={ink} strokeWidth="2.2" />
      {type === 'p' && (
        <>
          <rect x="24" y="30" width="16" height="22" rx="6" fill="#B5743F" stroke={ink} strokeWidth="2.2" />
          <line x1="16" y1="36" x2="48" y2="36" stroke="#B5743F" strokeWidth="8" strokeLinecap="round" />
          <circle cx="32" cy="22" r="9.5" fill="#B5743F" stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="36" r="2.2" fill={coat} />
          <circle cx="32" cy="43" r="2.2" fill={coat} />
          <circle cx="28.5" cy="21" r="1.8" fill="#111318" />
          <circle cx="35.5" cy="21" r="1.8" fill="#111318" />
        </>
      )}
      {type === 'r' && (
        <>
          <rect x="23" y="29" width="18" height="23" rx="3" fill={coat} stroke={ink} strokeWidth="2.2" />
          <rect x="22" y="38" width="20" height="4" fill="#FACC15" />
          <circle cx="32" cy="25" r="8" fill="#FFF8EE" stroke={ink} strokeWidth="2" />
          <rect x="21" y="7" width="22" height="14" rx="2" fill="#18181B" stroke={ink} strokeWidth="2" />
          <circle cx="32" cy="14" r="3" fill="#FACC15" />
        </>
      )}
      {type === 'n' && (
        <>
          <path d="M24 22 L15 8 M20 15 L12 17 M40 22 L49 8 M44 15 L52 17" stroke="#FACC15" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M22 52 L22 28 Q26 16 36 18 Q46 22 44 33 L35 34 L38 52 Z" fill="#B5743F" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="44" cy="29" r="4.5" fill="#D62828" stroke={ink} strokeWidth="1.6" />
          <circle cx="34" cy="25" r="2" fill="#111318" />
        </>
      )}
      {type === 'b' && (
        <>
          <rect x="28" y="45" width="8" height="9" fill="#B5743F" stroke={ink} strokeWidth="2" />
          <polygon points="15,47 32,26 49,47" fill="#166534" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="19,35 32,16 45,35" fill="#166534" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="26" cy="40" r="2.6" fill="#D62828" />
          <circle cx="38" cy="41" r="2.6" fill="#FACC15" />
          <circle cx="32" cy="28" r="2.6" fill="#D62828" />
          <polygon points="32,4 34.5,10 41,10 35.5,13.5 37.5,19 32,15.5 26.5,19 28.5,13.5 23,10 29.5,10" fill="#FACC15" stroke={ink} strokeWidth="1.4" />
        </>
      )}
      {type === 'q' && (
        <>
          <path d="M24 38 L10 22 L20 44 Z M40 38 L54 22 L44 44 Z" fill={isW ? '#FACC15' : '#FFF8EE'} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M19 52 L32 22 L45 52 Z" fill="#FFF8EE" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="21" r="8" fill="#FFF8EE" stroke={ink} strokeWidth="2" />
          <ellipse cx="32" cy="9" rx="10" ry="3.2" fill="none" stroke="#FACC15" strokeWidth="3.2" />
        </>
      )}
      {type === 'k' && (
        <>
          <circle cx="32" cy="42" r="13" fill="#D62828" stroke={ink} strokeWidth="2.2" />
          <rect x="20" y="39" width="24" height="5" fill="#18181B" />
          <rect x="28" y="38" width="8" height="7" rx="1" fill="#FACC15" />
          <circle cx="32" cy="25" r="8.5" fill="#FFF8EE" stroke={ink} strokeWidth="2" />
          <path d="M22 28 Q32 40 42 28 Z" fill="#FFF8EE" stroke={ink} strokeWidth="1.8" />
          <path d="M23 19 L34 6 L43 20 Z" fill="#D62828" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <rect x="21" y="17" width="22" height="5" rx="2.5" fill="#FFF8EE" stroke={ink} strokeWidth="1.6" />
          <circle cx="36" cy="6" r="3.5" fill="#FFF8EE" stroke={ink} strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
};
