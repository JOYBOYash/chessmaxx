import React, { useId } from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface SetPieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * Cartoon Piece Set (Glossy Toy-Box Miniatures with Expressive Googly Eyes!)
 * Honors HintChess's hilarious glossy ivory-vs-burgundy lacquer charm on
 * plump circular toy-stand base discs with wide expressive eyes on every piece.
 */
export const CartoonPiece: React.FC<SetPieceProps> = ({ type, color, className }) => {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const isW = color === 'w';

  const gBody = `ct-b-${id}`;
  const gGold = `ct-g-${id}`;

  const pal = isW
    ? {
        stroke: '#5c432b',
        bodyHi: '#fffdf7',
        bodyMid: '#f2e4ca',
        bodyLow: '#c9b18a',
        goldHi: '#fff199',
        goldLow: '#e09a12',
        baseTop: '#ffe066',
        baseSide: '#b87a08',
      }
    : {
        stroke: '#24080c',
        bodyHi: '#8a2b34',
        bodyMid: '#59171e',
        bodyLow: '#2b090d',
        goldHi: '#ffe074',
        goldLow: '#b87a0c',
        baseTop: '#d9384a',
        baseSide: '#6b0d18',
      };

  const defs = (
    <defs>
      <linearGradient id={gBody} x1="20%" y1="6%" x2="84%" y2="96%">
        <stop offset="0%" stopColor={pal.bodyHi} />
        <stop offset="50%" stopColor={pal.bodyMid} />
        <stop offset="100%" stopColor={pal.bodyLow} />
      </linearGradient>
      <linearGradient id={gGold} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={pal.goldHi} />
        <stop offset="100%" stopColor={pal.goldLow} />
      </linearGradient>
    </defs>
  );

  const toyBase = (
    <g>
      <ellipse cx="50" cy="87.5" rx="32" ry="8.5" fill="rgba(22, 12, 8, 0.34)" />
      <path
        d="M18 81.5 L18 85 C18 89.8 32.3 93.6 50 93.6 C67.7 93.6 82 89.8 82 85 L82 81.5 Z"
        fill={pal.baseSide}
        stroke={pal.stroke}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <ellipse cx="50" cy="81.5" rx="32" ry="8.8" fill={pal.baseTop} stroke={pal.stroke} strokeWidth="2.4" />
    </g>
  );

  const renderEyes = (y: number, spread = 9, r = 7.4, lookX = 1.6) => (
    <g>
      {[-1, 1].map((side) => {
        const cx = 50 + side * spread;
        return (
          <g key={side}>
            <circle cx={cx} cy={y} r={r} fill="#ffffff" stroke={pal.stroke} strokeWidth="2" />
            <circle cx={cx + lookX * (isW ? 1 : -1)} cy={y + 0.5} r={r * 0.52} fill="#141418" />
            <circle cx={cx + lookX * (isW ? 1 : -1) - 1.5} cy={y - 1.6} r={r * 0.22} fill="#ffffff" />
          </g>
        );
      })}
    </g>
  );

  const renderPiece = () => {
    switch (type) {
      case 'p':
        return (
          <g>
            {toyBase}
            <path
              d="M36 47 C32 55 27 66 28 77 Q50 84 72 77 C73 66 68 55 64 47 Z"
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <rect x="33" y="43.5" width="34" height="7.5" rx="3.75" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="2" />
            <circle cx="50" cy="30" r="17.5" fill={`url(#${gBody})`} stroke={pal.stroke} strokeWidth="2.8" />
            <ellipse cx="42" cy="19" rx="5.5" ry="3.2" transform="rotate(-24 42 19)" fill="#ffffff" opacity={isW ? 0.92 : 0.42} />
            {renderEyes(30.5, 7.6, 6.4, 1.5)}
          </g>
        );

      case 'r':
        return (
          <g>
            {toyBase}
            <path
              d="M23 17 L36 17 L36 24 L44 24 L44 17 L56 17 L56 24 L64 24 L64 17 L77 17 L75 40 L71 46 L73 77 Q50 84 27 77 L29 46 L25 40 Z"
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <rect x="27" y="40" width="46" height="6.8" rx="3.4" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="2" />
            <ellipse cx="32" cy="21" rx="4.5" ry="2.6" fill="#ffffff" opacity={isW ? 0.88 : 0.36} />
            {renderEyes(59, 9.5, 7.2, -1.2)}
          </g>
        );

      case 'n':
        return (
          <g>
            {toyBase}
            <path
              d="M28 77 C27 64 31 55 37 47 C27 51 17 48 18 37 C19 29 27 23 35 19 L37 10 L46 16 C64 16 74 26 75 45 C76 58 74 69 72 77 Q50 84 28 77 Z"
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path d="M53 19 C67 23 73 36 73 56 L64 56 C65 39 61 27 53 19 Z" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="1.8" />
            <path d="M30 69 Q50 75 72 68" stroke={`url(#${gGold})`} strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <ellipse cx="29" cy="26" rx="6" ry="3.2" transform="rotate(-32 29 26)" fill="#ffffff" opacity={isW ? 0.9 : 0.38} />
            {renderEyes(36, 8.2, 6.8, -1.6)}
          </g>
        );

      case 'b':
        return (
          <g>
            {toyBase}
            <circle cx="50" cy="12" r="6.8" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="2.4" />
            <path
              d="M50 18 C64 26 74 42 73 61 C72 71 71 74 71 77 Q50 84 29 77 C29 74 28 71 27 61 C26 42 36 26 50 18 Z"
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <rect x="30" y="64" width="40" height="7" rx="3.5" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="2" />
            <path d="M60 31 L69 40 L63 46 L55 37 Z" fill={pal.stroke} opacity="0.45" />
            <ellipse cx="42" cy="29" rx="5" ry="3" transform="rotate(-38 42 29)" fill="#ffffff" opacity={isW ? 0.9 : 0.36} />
            {renderEyes(49, 8.5, 7, 1.4)}
          </g>
        );

      case 'q':
        return (
          <g>
            {toyBase}
            <path
              d="M14 31 L30 35 L29 18 L42 28 L50 11 L58 28 L71 18 L70 35 L86 31 L71 77 Q50 84 29 77 Z"
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="30" r="4.2" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="1.8" />
            <circle cx="29" cy="17" r="4.2" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="1.8" />
            <circle cx="50" cy="10" r="5" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="1.8" />
            <circle cx="71" cy="17" r="4.2" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="1.8" />
            <circle cx="86" cy="30" r="4.2" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="1.8" />
            <rect x="31" y="65" width="38" height="7" rx="3.5" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="2" />
            {renderEyes(50, 9.2, 7.2, 1)}
          </g>
        );

      case 'k':
        return (
          <g>
            {toyBase}
            <path
              d="M44 26 L44 18 L36 18 L36 11 L44 11 L44 4 L56 4 L56 11 L64 11 L64 18 L56 18 L56 26 Z"
              fill={`url(#${gGold})`}
              stroke={pal.stroke}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M50 26 C64 21 82 26 81 44 C80 57 74 63 72 77 Q50 84 28 77 C26 63 20 57 19 44 C18 26 36 21 50 26 Z"
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <rect x="29" y="65" width="42" height="7.5" rx="3.75" fill={`url(#${gGold})`} stroke={pal.stroke} strokeWidth="2" />
            <ellipse cx="32" cy="32" rx="6" ry="3.2" transform="rotate(-18 32 32)" fill="#ffffff" opacity={isW ? 0.9 : 0.36} />
            {renderEyes(49, 9.8, 7.6, -1.2)}
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {defs}
      {renderPiece()}
    </svg>
  );
};
