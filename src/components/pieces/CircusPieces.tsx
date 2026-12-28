import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface CircusPieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * 2D preview icons for the Circus carnival piece set (matches the 3D Ferris Wheel,
 * Big-Top striped tent, Cannon/Booth Rook, Popcorn Booth Pawn, & Ringmaster King!).
 */
export const CircusPiece: React.FC<CircusPieceProps> = ({ type, color, className }) => {
  const isW = color === 'w';
  const main = isW ? '#FFF6E6' : '#1D3557';
  const stripe = isW ? '#E63946' : '#2EC4B6';
  const gold = isW ? '#F4A261' : '#E76F51';
  const ink = '#1B2230';

  return (
    <svg
      viewBox="0 0 64 64"
      className={className ? `piece-svg ${className}` : 'piece-svg'}
      aria-hidden="true"
    >
      <ellipse cx="32" cy="56" rx="18" ry="5" fill={gold} stroke={ink} strokeWidth="2.4" />

      {type === 'p' && (
        <>
          <path d="M21 54 L26 36 L38 36 L43 54 Z" fill={stripe} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <ellipse cx="32" cy="36" rx="11" ry="4" fill={main} stroke={ink} strokeWidth="2" />
          <circle cx="32" cy="27" r="9" fill="#FFF8EE" stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="28" r="2.8" fill={stripe} />
          <path d="M23 22 L32 6 L41 22 Z" fill={stripe} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="6" r="3.5" fill={gold} stroke={ink} strokeWidth="1.6" />
        </>
      )}

      {type === 'r' && (
        <>
          <rect x="21" y="20" width="22" height="34" rx="4" fill={main} stroke={ink} strokeWidth="2.6" />
          <rect x="19" y="28" width="26" height="6" rx="2" fill={stripe} stroke={ink} strokeWidth="2" />
          <rect x="19" y="40" width="26" height="6" rx="2" fill={gold} stroke={ink} strokeWidth="2" />
          <rect x="18" y="14" width="28" height="8" rx="3" fill={stripe} stroke={ink} strokeWidth="2.4" />
        </>
      )}

      {type === 'n' && (
        <>
          <path d="M24 54 L32 34 L40 54 Z" fill={gold} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="32" cy="27" r="16" fill="none" stroke={main} strokeWidth="5" />
          <circle cx="32" cy="27" r="16" fill="none" stroke={ink} strokeWidth="2.2" />
          <line x1="32" y1="11" x2="32" y2="43" stroke={stripe} strokeWidth="2.2" />
          <line x1="16" y1="27" x2="48" y2="27" stroke={stripe} strokeWidth="2.2" />
          <line x1="21" y1="16" x2="43" y2="38" stroke={stripe} strokeWidth="2" />
          <line x1="43" y1="16" x2="21" y2="38" stroke={stripe} strokeWidth="2" />
          <circle cx="32" cy="27" r="5" fill={gold} stroke={ink} strokeWidth="2" />
        </>
      )}

      {type === 'b' && (
        <>
          <path d="M16 52 Q32 14 48 52 Z" fill={main} stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M25 52 Q32 22 39 52 Z" fill={stripe} />
          <line x1="32" y1="8" x2="32" y2="22" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M32 9 L42 13 L32 17 Z" fill={gold} stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
        </>
      )}

      {type === 'q' && (
        <>
          <path d="M21 53 L28 24 L36 24 L43 53 Z" fill={main} stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
          <ellipse cx="32" cy="24" rx="14" ry="5" fill={stripe} stroke={ink} strokeWidth="2.2" />
          <path d="M26 24 L32 8 L38 24 Z" fill={gold} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="8" r="3.5" fill={stripe} stroke={ink} strokeWidth="1.8" />
        </>
      )}

      {type === 'k' && (
        <>
          <rect x="21" y="34" width="22" height="20" rx="5" fill={main} stroke={ink} strokeWidth="2.6" />
          <rect x="15" y="29" width="34" height="5" rx="2.5" fill={gold} stroke={ink} strokeWidth="2.2" />
          <rect x="21" y="12" width="22" height="17" rx="3" fill={stripe} stroke={ink} strokeWidth="2.6" />
          <rect x="21" y="22" width="22" height="5" fill={gold} stroke={ink} strokeWidth="1.8" />
          <polygon points="32,3 34,8 39,8 35,11 36,16 32,13 28,16 29,11 25,8 30,8" fill={gold} stroke={ink} strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
};
