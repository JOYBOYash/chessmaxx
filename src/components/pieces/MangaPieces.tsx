import React from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface SetPieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * Manga Piece Set (Pure Monochrome Ink-Brush & Hatching Comic Miniatures)
 * Inspired by @TheRook77: stark B&W contrast, bold variable sumi-ink outlines,
 * crisp diagonal hatch shadows, and silver-white rim halos on Black pieces.
 */
export const MangaPiece: React.FC<SetPieceProps> = ({ type, color, className }) => {
  const isW = color === 'w';
  const fillMain = isW ? '#ffffff' : '#16181f';
  const fillShade = isW ? '#cbd2de' : '#2d323e';
  const ink = isW ? '#07080c' : '#f4f7fc';
  const accent = isW ? '#07080c' : '#f8fafc';
  const baseFill = isW ? '#f4f6fa' : '#0b0d12';
  const baseSide = isW ? '#7d8594' : '#3a404f';
  const hatch = isW ? '#14171f' : '#d5dce6';

  const mangaBase = (
    <g>
      <ellipse cx="50" cy="87.5" rx="32" ry="8.5" fill="rgba(0, 0, 0, 0.45)" />
      <path
        d="M18 81.5 L18 85.2 C18 90 32.3 93.8 50 93.8 C67.7 93.8 82 90 82 85.2 L82 81.5 Z"
        fill={baseSide}
        stroke={ink}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <ellipse cx="50" cy="81.5" rx="32" ry="8.8" fill={baseFill} stroke={ink} strokeWidth="2.6" />
      <ellipse cx="50" cy="81.5" rx="23" ry="5" fill="none" stroke={accent} strokeWidth="1.4" opacity="0.6" />
    </g>
  );

  const renderPiece = () => {
    switch (type) {
      /* ── PAWN: Inked Foot Soldier ── */
      case 'p':
        return (
          <g>
            {mangaBase}
            <path
              d="M37 46 L29 77 Q50 84 71 77 L63 46 Z"
              fill={fillMain}
              stroke={ink}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M52 46 L69 76 Q60 79 52 80 Z" fill={fillShade} />
            {/* Ink hatch lines */}
            <path d="M56 54 L65 62 M56 62 L67 72 M54 70 L60 76" stroke={hatch} strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
            <rect x="33" y="42" width="34" height="7" rx="3" fill={accent} />
            <path
              d="M50 14 C62 14 68 20 67 31 C66 40 60 44 50 44 C40 44 34 40 33 31 C32 20 38 14 50 14 Z"
              fill={fillMain}
              stroke={ink}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M54 16 C64 19 67 28 63 39 L55 41 C60 32 59 22 54 16 Z" fill={fillShade} />
            {/* Stark speed glint */}
            <path d="M39 22 L46 18 L43 27 Z" fill={isW ? '#07080c' : '#ffffff'} opacity={isW ? 0.14 : 0.9} />
          </g>
        );

      /* ── ROOK: Brutalist Ink Fortress ── */
      case 'r':
        return (
          <g>
            {mangaBase}
            <path
              d="M27 32 L25 76 Q50 83 75 76 L73 32 Z"
              fill={fillMain}
              stroke={ink}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M54 32 L73 32 L74 75 L54 79 Z" fill={fillShade} />
            {/* Sharp manga stone-hatch lines */}
            <path d="M57 38 L70 49 M57 49 L71 61 M56 61 L71 73 M30 48 L39 48 M30 60 L38 60" stroke={hatch} strokeWidth="2" strokeLinecap="round" opacity="0.65" />
            {/* Stark fortress slit */}
            <path d="M44 43 L56 43 L54 73 L46 73 Z" fill={accent} />
            {/* Bold ink battlements */}
            <path
              d="M20 14 L33 14 L34 25 L43 25 L44 14 L56 14 L57 25 L66 25 L67 14 L80 14 L76 34 L24 34 Z"
              fill={fillMain}
              stroke={ink}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
          </g>
        );

      /* ── KNIGHT: Fierce Jagged Ink Warhorse ── */
      case 'n':
        return (
          <g>
            {mangaBase}
            <path
              d="M27 76 Q25 56 36 45 L20 48 L16 36 L32 21 L38 8 L49 17 C65 17 75 26 77 45 L74 77 Q50 83 27 76 Z"
              fill={fillMain}
              stroke={ink}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M52 19 C66 22 73 35 72 75 L60 77 C64 56 64 34 52 19 Z" fill={fillShade} />
            {/* Jagged sumi-ink brush mane */}
            <path
              d="M54 20 L80 18 L69 31 L84 35 L70 46 L81 56 L61 54 Z"
              fill={accent}
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Blazing slash eye */}
            <path d="M25 35 L43 29 L38 37 Z" fill={accent} />
            <path d="M32 66 Q50 72 71 65" stroke={accent} strokeWidth="3.2" strokeLinecap="round" fill="none" />
          </g>
        );

      /* ── BISHOP: Tall Inked Split-Blade Mitre ── */
      case 'b':
        return (
          <g>
            {mangaBase}
            <path d="M50 3 L57 12 L50 21 L43 12 Z" fill={accent} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
            <path
              d="M50 20 L74 52 L68 77 Q50 84 32 77 L26 52 Z"
              fill={fillMain}
              stroke={ink}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M51 22 L73 52 L67 76 L51 79 Z" fill={fillShade} />
            <path d="M54 38 L67 51 M53 50 L68 65 M52 62 L63 73" stroke={hatch} strokeWidth="2" strokeLinecap="round" opacity="0.65" />
            {/* Stark diagonal cleft */}
            <path d="M63 34 L41 64 L49 69 L69 41 Z" fill={accent} />
            <path d="M30 68 Q50 75 70 68" stroke={ink} strokeWidth="3" strokeLinecap="round" fill="none" />
          </g>
        );

      /* ── QUEEN: Dramatic Jagged Comic Empress Crown ── */
      case 'q':
        return (
          <g>
            {mangaBase}
            <path
              d="M10 27 L27 37 L25 13 L40 29 L50 6 L60 29 L75 13 L73 37 L90 27 L72 76 Q50 84 28 76 Z"
              fill={fillMain}
              stroke={ink}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M27 40 L50 31 L73 40 L63 74 Q50 79 37 74 Z" fill={accent} />
            {/* Radiating speed-line chevron */}
            <path d="M33 44 L50 58 L67 44 L64 53 L50 65 L36 53 Z" fill={fillMain} />
            <path d="M50 52 L57 62 L50 72 L43 62 Z" fill={fillMain} stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="50" cy="6" r="4.2" fill={fillMain} stroke={ink} strokeWidth="2.4" />
          </g>
        );

      /* ── KING: Menacing Shogun/King Ink Silhouette ── */
      case 'k':
        return (
          <g>
            {mangaBase}
            <path
              d="M44 26 L44 16 L33 16 L33 9 L44 9 L44 2 L56 2 L56 9 L67 9 L67 16 L56 16 L56 26 Z"
              fill={accent}
              stroke={ink}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path
              d="M14 34 L34 25 L50 32 L66 25 L86 34 L77 62 L71 78 Q50 85 29 78 L23 62 Z"
              fill={fillMain}
              stroke={ink}
              strokeWidth="3.4"
              strokeLinejoin="round"
            />
            <path d="M50 32 L66 25 L85 34 L76 62 L70 77 L50 80 Z" fill={fillShade} />
            <path d="M54 38 L78 44 M54 49 L74 58 M53 62 L69 72" stroke={hatch} strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
            <path d="M50 39 L61 54 L50 69 L39 54 Z" fill={accent} />
            <path d="M50 47 L54 54 L50 61 L46 54 Z" fill={fillMain} />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {renderPiece()}
    </svg>
  );
};
