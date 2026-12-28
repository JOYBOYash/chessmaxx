import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface MangaPieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * 2D preview icons matching the stark B&W @iShimaru cyber-mecha Manga set.
 * Clearly distinguishes slender Queen (waist halo + 3-point tiara + pearl)
 * from broad armored King (square pauldrons + greatsword + bold cross).
 */
export const MangaPiece: React.FC<MangaPieceProps> = ({ type, color, className }) => {
  const isW = color === 'w';
  const body = isW ? '#FFFFFF' : '#14171F';
  const shade = isW ? '#C8CFD9' : '#373E4D';
  const acc = isW ? '#111318' : '#FFFFFF';
  const out = isW ? '#050608' : '#F8FAFC';

  return (
    <svg viewBox="0 0 64 64" className={className ? `piece-svg ${className}` : 'piece-svg'} aria-hidden="true">
      <rect x="12" y="51" width="40" height="7" rx="1" fill={acc} stroke={out} strokeWidth="2.2" />
      {type === 'p' && (
        <>
          <path d="M22 51 L26 30 L38 30 L42 51 Z" fill={shade} stroke={out} strokeWidth="2.4" />
          <circle cx="32" cy="24" r="9" fill={body} stroke={out} strokeWidth="2.4" />
          <circle cx="20" cy="39" r="9" fill={body} stroke={out} strokeWidth="2.2" />
          <polygon points="44,16 49,38 40,38" fill={body} stroke={out} strokeWidth="2" />
        </>
      )}
      {type === 'r' && (
        <>
          <path d="M20 51 L24 24 L40 24 L44 51 Z" fill={shade} stroke={out} strokeWidth="2.4" />
          <rect x="18" y="13" width="28" height="12" rx="1" fill={body} stroke={out} strokeWidth="2.4" />
          <rect x="20" y="9" width="7" height="6" fill={shade} stroke={out} strokeWidth="2" />
          <rect x="37" y="9" width="7" height="6" fill={shade} stroke={out} strokeWidth="2" />
        </>
      )}
      {type === 'n' && (
        <>
          <path d="M22 51 L20 26 L32 14 L46 25 L41 34 L34 30 L38 51 Z" fill={body} stroke={out} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M32 14 L18 19 L17 38 L24 34 L26 22 Z" fill={acc} stroke={out} strokeWidth="1.8" strokeLinejoin="round" />
        </>
      )}
      {type === 'b' && (
        <>
          <path d="M22 51 L27 28 L37 28 L42 51 Z" fill={shade} stroke={out} strokeWidth="2.4" />
          <ellipse cx="32" cy="32" rx="14" ry="4" fill={body} stroke={out} strokeWidth="2.2" />
          <polygon points="32,8 23,28 41,28" fill={shade} stroke={out} strokeWidth="2.4" strokeLinejoin="round" />
        </>
      )}
      {type === 'q' && (
        <>
          <path d="M23 51 L28 24 L36 24 L41 51 Z" fill={body} stroke={out} strokeWidth="2.4" />
          <ellipse cx="32" cy="40" rx="18" ry="4.5" fill="none" stroke={acc} strokeWidth="3.5" />
          <circle cx="32" cy="20" r="6" fill={shade} stroke={out} strokeWidth="2.2" />
          <path d="M23 15 L26 7 L32 14 L38 7 L41 15 Z" fill={body} stroke={out} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="32" cy="5" r="3" fill={acc} stroke={out} strokeWidth="1.4" />
        </>
      )}
      {type === 'k' && (
        <>
          <rect x="20" y="25" width="24" height="26" rx="1" fill={body} stroke={out} strokeWidth="2.4" />
          <rect x="13" y="22" width="11" height="9" fill={shade} stroke={out} strokeWidth="2.2" />
          <rect x="40" y="22" width="11" height="9" fill={shade} stroke={out} strokeWidth="2.2" />
          <rect x="22" y="13" width="20" height="10" fill={shade} stroke={out} strokeWidth="2.2" />
          <path d="M29 3 H35 V7 H40 V12 H35 V15 H29 V12 H24 V7 H29 Z" fill={acc} stroke={out} strokeWidth="1.6" />
          <rect x="47" y="14" width="4" height="32" fill={acc} stroke={out} strokeWidth="1.6" />
        </>
      )}
    </svg>
  );
};
