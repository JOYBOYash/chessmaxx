import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface CartoonPieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * 2D preview icons matching the 3D Cartoon animal cast:
 * Soft Mint + Tangerine (White) vs Cocoa-Plum + Sunny Lemon (Black).
 */
export const CartoonPiece: React.FC<CartoonPieceProps> = ({ type, color, className }) => {
  const isW = color === 'w';
  const body = isW ? '#A8F0DF' : '#3D2C52';
  const shade = isW ? '#FF7F50' : '#FFD43B';
  const acc = isW ? '#E85D38' : '#FAB005';
  const ink = isW ? '#1B2629' : '#FFE066';

  return (
    <svg viewBox="0 0 64 64" className={className ? `piece-svg ${className}` : 'piece-svg'} aria-hidden="true">
      <ellipse cx="32" cy="56" rx="18" ry="5" fill={shade} stroke={ink} strokeWidth="2.2" />
      {type === 'p' && (
        <>
          <rect x="23" y="38" width="18" height="16" rx="6" fill={body} stroke={ink} strokeWidth="2.2" />
          <ellipse cx="26" cy="18" rx="4.5" ry="11" fill={body} stroke={ink} strokeWidth="2.2" transform="rotate(-10 26 18)" />
          <ellipse cx="38" cy="18" rx="4.5" ry="11" fill={body} stroke={ink} strokeWidth="2.2" transform="rotate(10 38 18)" />
          <circle cx="32" cy="30" r="11" fill={body} stroke={ink} strokeWidth="2.2" />
          <circle cx="28" cy="30" r="3.2" fill="#FFFFFF" />
          <circle cx="28" cy="30" r="1.7" fill="#111318" />
          <circle cx="36" cy="30" r="3.2" fill="#FFFFFF" />
          <circle cx="36" cy="30" r="1.7" fill="#111318" />
        </>
      )}
      {type === 'r' && (
        <>
          <path d="M21 54 L25 32 L39 32 L43 54 Z" fill={body} stroke={ink} strokeWidth="2.2" />
          <polygon points="21,22 18,9 29,17" fill={shade} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="43,22 46,9 35,17" fill={shade} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="26" r="12" fill={body} stroke={ink} strokeWidth="2.2" />
          <circle cx="27" cy="26" r="3.4" fill="#FFFFFF" />
          <circle cx="27" cy="26" r="1.8" fill="#111318" />
          <circle cx="37" cy="26" r="3.4" fill="#FFFFFF" />
          <circle cx="37" cy="26" r="1.8" fill="#111318" />
        </>
      )}
      {type === 'n' && (
        <>
          <path d="M21 54 L21 44 L43 44 L43 54 Z" fill={body} stroke={ink} strokeWidth="2.2" />
          <path d="M21 44 Q18 22 31 12 Q40 12 45 24 Q40 31 33 29 Q33 38 37 44 Z" fill={body} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M30 12 Q22 18 20 34" stroke={shade} strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="35" cy="22" r="3.2" fill="#FFFFFF" />
          <circle cx="36" cy="22" r="1.7" fill="#111318" />
        </>
      )}
      {type === 'b' && (
        <>
          <path d="M19 54 L32 24 L45 54 Z" fill={body} stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="21" r="10.5" fill={body} stroke={ink} strokeWidth="2.2" />
          <polygon points="39,20 50,23 39,26" fill={shade} stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="33" cy="20" r="3.2" fill="#FFFFFF" />
          <circle cx="33" cy="20" r="1.7" fill="#111318" />
        </>
      )}
      {type === 'q' && (
        <>
          <path d="M14 44 A18 18 0 0 1 50 44 Z" fill={shade} stroke={ink} strokeWidth="2.2" />
          <path d="M22 54 L26 28 L38 28 L42 54 Z" fill={body} stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="22" r="10" fill={body} stroke={ink} strokeWidth="2.2" />
          <rect x="25" y="7" width="14" height="8" rx="2" fill={acc} stroke={ink} strokeWidth="2" />
          <circle cx="28" cy="22" r="3" fill="#FFFFFF" />
          <circle cx="28" cy="22" r="1.6" fill="#111318" />
          <circle cx="36" cy="22" r="3" fill="#FFFFFF" />
          <circle cx="36" cy="22" r="1.6" fill="#111318" />
        </>
      )}
      {type === 'k' && (
        <>
          <path d="M22 54 L26 28 L38 28 L42 54 Z" fill={body} stroke={ink} strokeWidth="2.2" />
          <path d="M24 19 L12 6 M19 13 L11 16 M40 19 L52 6 M45 13 L53 16" stroke={shade} strokeWidth="4" strokeLinecap="round" />
          <rect x="30" y="5" width="4" height="10" rx="1" fill={acc} />
          <circle cx="32" cy="22" r="10.5" fill={body} stroke={ink} strokeWidth="2.2" />
          <circle cx="28" cy="22" r="3" fill="#FFFFFF" />
          <circle cx="28" cy="22" r="1.6" fill="#111318" />
          <circle cx="36" cy="22" r="3" fill="#FFFFFF" />
          <circle cx="36" cy="22" r="1.6" fill="#111318" />
        </>
      )}
    </svg>
  );
};
