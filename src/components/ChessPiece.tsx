import React, { useId } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import type { PieceSetId } from '../config/skins';
import { usePieceSet } from '../context/PieceSetContext';
import { AnimePiece } from './pieces/AnimePieces';
import { CartoonPiece } from './pieces/CartoonPieces';
import { CircusPiece } from './pieces/CircusPieces';
import { DriftwoodPiece } from './pieces/DriftwoodPieces';
import { HohohoPiece } from './pieces/HohohoPieces';
import { MangaPiece } from './pieces/MangaPieces';

interface ChessPieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
  /** Optional explicit override used by Skin Lab set previews. */
  pieceSet?: PieceSetId;
}

/**
 * Renders the active Chess Maxx piece set:
 * - classic: sleek satin 3D pieces (default)
 * - anime: cel-shaded shonen tactical miniatures on glowing faction discs
 * - manga: pure monochrome B&W ink-brush comic miniatures
 * - cartoon: glossy toy-box miniatures with expressive googly eyes
 * - hohoho: festive sculpted Christmas pieces
 * - driftwood: coastal carved wood pieces with sea-glass accents
 */
export const ChessPiece: React.FC<ChessPieceProps> = ({
  type,
  color,
  className,
  pieceSet,
}) => {
  const activeSet = usePieceSet();
  const rawId = useId();
  const resolvedSet = pieceSet ?? activeSet;

  if (resolvedSet === 'anime') {
    return <AnimePiece type={type} color={color} className={className} />;
  }
  if (resolvedSet === 'manga') {
    return <MangaPiece type={type} color={color} className={className} />;
  }
  if (resolvedSet === 'cartoon') {
    return <CartoonPiece type={type} color={color} className={className} />;
  }
  if (resolvedSet === 'hohoho') {
    return <HohohoPiece type={type} color={color} className={className} />;
  }
  if (resolvedSet === 'driftwood') {
    return <DriftwoodPiece type={type} color={color} className={className} />;
  }
  if (resolvedSet === 'circus') {
    return <CircusPiece type={type} color={color} className={className} />;
  }

  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const isW = color === 'w';

  const gBody = `db-${id}`;
  const gHead = `dh-${id}`;
  const gCavity = `dc-${id}`;

  const pal = isW
    ? {
        stroke: '#38752D',
        strokeW: 2.2,
        bodyTop: '#F9F4E3',
        bodyMid: '#F0E9CE',
        bodyLow: '#D9CEAB',
        headHi: '#FFFBF0',
        headMid: '#F2EBD2',
        headLow: '#CFC4A0',
        lowerBand: '#58A846',
        lowerLip: '#78C764',
        cavityTop: '#38752D',
        cavityLow: '#58A846',
        shine: '#FFFFFF',
        shineOp: 0.72,
        notch: '#38752D',
        jewel: '#67B556',
        jewelRing: '#26521E',
        ground: 'rgba(22, 42, 22, 0.2)',
        innerLine: '#38752D',
        innerLineOp: 0.48,
      }
    : {
        // Deep forest-slate & mint-sage Classic Staunton matching the 3D board!
        stroke: '#14211B',
        strokeW: 2.2,
        bodyTop: '#3E5C4E',
        bodyMid: '#273C33',
        bodyLow: '#182620',
        headHi: '#4C705F',
        headMid: '#2A4036',
        headLow: '#192922',
        lowerBand: '#80D169',
        lowerLip: '#9BE087',
        cavityTop: '#111C17',
        cavityLow: '#2E473B',
        shine: '#C6F2B8',
        shineOp: 0.28,
        notch: '#80D169',
        jewel: '#80D169',
        jewelRing: '#111C17',
        ground: 'rgba(10, 20, 12, 0.28)',
        innerLine: '#80D169',
        innerLineOp: 0.36,
      };

  const defs = (
    <defs>
      <linearGradient id={gBody} x1="20%" y1="6%" x2="80%" y2="95%">
        <stop offset="0%" stopColor={pal.bodyTop} />
        <stop offset="52%" stopColor={pal.bodyMid} />
        <stop offset="100%" stopColor={pal.bodyLow} />
      </linearGradient>

      <radialGradient id={gHead} cx="35%" cy="28%" r="68%" fx="33%" fy="24%">
        <stop offset="0%" stopColor={pal.headHi} />
        <stop offset="54%" stopColor={pal.headMid} />
        <stop offset="100%" stopColor={pal.headLow} />
      </radialGradient>

      <linearGradient id={gCavity} x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stopColor={pal.cavityTop} />
        <stop offset="100%" stopColor={pal.cavityLow} />
      </linearGradient>
    </defs>
  );

  const renderPiece = () => {
    switch (type) {
      /* ── PAWN ── */
      case 'p': {
        const d =
          'M50 15.5 C61.5 15.5 67 19.5 67 30.5 C67 39.2 64.2 43.2 59.2 45.8 ' +
          'C63.5 50 69.5 60 72.5 70.5 C74.5 77.5 73.5 85.2 61 86 ' +
          'L39 86 C26.5 85.2 25.5 77.5 27.5 70.5 C30.5 60 36.5 50 40.8 45.8 ' +
          'C35.8 43.2 33 39.2 33 30.5 C33 19.5 38.5 15.5 50 15.5 Z';
        return (
          <g>
            <rect x="28" y="80" width="44" height="9" rx="4.5" fill={pal.ground} />
            <path
              d={d}
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            <path
              d="M37 43.5 Q50 50.5 63 43.5 Q50 53 37 43.5 Z"
              fill={pal.lowerBand}
              opacity={isW ? 0.5 : 0.42}
            />
            <path
              d="M28.5 76.5 C30.5 82 35 84.2 41 84.5 L59 84.5 C65 84.2 69.5 82 71.5 76.5 C70.5 82.8 66.5 85 59.5 85.2 L40.5 85.2 C33.5 85 29.5 82.8 28.5 76.5 Z"
              fill={pal.lowerBand}
              opacity={isW ? 0.72 : 0.52}
            />
            <rect
              x="39"
              y="21"
              width="9.5"
              height="6.2"
              rx="3.1"
              transform="rotate(-22 43.75 24.1)"
              fill={pal.shine}
              opacity={pal.shineOp}
            />
          </g>
        );
      }

      /* ── ROOK ── */
      case 'r': {
        const outerD =
          'M22.5 29 C22.5 18.2 26.5 14.5 36.2 14.5 C40.5 14.5 42.2 16 42.5 19 ' +
          'L43 20.5 L57 20.5 L57.5 19 C57.8 16 59.5 14.5 63.8 14.5 ' +
          'C73.5 14.5 77.5 18.2 77.5 29 L77.5 39.5 C77.5 46.2 75.8 49.5 72.5 51.8 ' +
          'L73.8 70.5 C74.5 81 70.5 85.8 59.5 86 L40.5 86 ' +
          'C29.5 85.8 25.5 81 26.2 70.5 L27.5 51.8 C24.2 49.5 22.5 46.2 22.5 39.5 Z';
        return (
          <g>
            <rect x="25.5" y="80" width="49" height="9" rx="4.5" fill={pal.ground} />
            <path
              d={outerD}
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            <path
              d="M27.8 72.5 C29.5 79 34 81.5 41.5 81.8 L58.5 81.8 C66 81.5 70.5 79 72.2 72.5 C72.5 80.5 68.2 84.8 59 85 L41 85 C31.8 84.8 27.5 80.5 27.8 72.5 Z"
              fill={pal.lowerBand}
              opacity={isW ? 0.68 : 0.5}
            />
            <path
              d="M28.5 52.5 Q50 58.8 71.5 52.5"
              stroke={pal.notch}
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
              opacity={isW ? 0.28 : 0.55}
            />
            <path
              d="M32.5 30.8 C32.5 23.2 38 21.5 50 21.5 C62 21.5 67.5 23.2 67.5 30.8 C67.5 36.2 64 38.8 58 39 C55.5 39 54.8 37.5 54.8 35.8 L54.8 35 C54.8 33.8 53.2 33.2 50 33.2 C46.8 33.2 45.2 33.8 45.2 35 L45.2 35.8 C45.2 37.5 44.5 39 42 39 C36 38.8 32.5 36.2 32.5 30.8 Z"
              fill={`url(#${gCavity})`}
            />
            <path
              d="M26.5 39.2 C29.5 44.8 34.5 47.2 42 47.2 C43.2 47.2 44 46.5 44 45.2 L44 42.5 C44 41.2 45.5 40.5 50 40.5 C54.5 40.5 56 41.2 56 42.5 L56 45.2 C56 46.5 56.8 47.2 58 47.2 C65.5 47.2 70.5 44.8 73.5 39.2"
              stroke={pal.shine}
              strokeWidth={isW ? 3 : 2.2}
              strokeLinecap="round"
              fill="none"
              opacity={isW ? 0.85 : 0.34}
            />
            <rect
              x="30"
              y="18.2"
              width="10"
              height="4.8"
              rx="2.4"
              fill={pal.shine}
              opacity={pal.shineOp * 0.9}
            />
          </g>
        );
      }

      /* ── KNIGHT (dot-free!) ── */
      case 'n': {
        const d =
          'M27.5 74.5 C26.5 64 29.8 56.8 36 49.5 C31.5 50.5 26 51.2 22.5 50.2 ' +
          'C17.8 49 16.8 44.5 17.8 38.2 C18.8 31.8 24.5 26.8 31.5 22.5 ' +
          'L34.5 20.5 L34.8 13.8 C35 10.8 38 9.6 40.5 11.4 L46.5 16.2 ' +
          'C63 16.2 72.5 22.2 75.5 40.2 C77.8 53.5 76.5 68 74 75.8 ' +
          'C71.5 83.8 66.5 85.8 57.5 86 L39.5 86 C30.8 85.8 28.2 82.5 27.5 74.5 Z';
        return (
          <g>
            <rect x="26.5" y="80" width="48" height="9" rx="4.5" fill={pal.ground} />
            <path
              d={d}
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            <path
              d="M47 18 C61.5 18.2 70.2 24.5 73.2 41 C75.5 53.5 74.2 67.5 71.8 74.8 C70 80.5 66 83.5 59.5 84.5 C63.8 74 65 58 63 42 C61.2 28 55.8 20.8 47 18 Z"
              fill={pal.lowerBand}
              opacity={isW ? 0.36 : 0.44}
            />
            <path
              d="M22.5 47.8 C28.2 48.2 34.5 45.5 40.2 44.2 C37.8 47.5 31.8 50.2 25.2 50.2 C23.8 50.2 22.8 49.2 22.5 47.8 Z"
              fill={pal.notch}
              opacity={isW ? 0.26 : 0.48}
            />
            <path
              d="M30 76.2 C31.5 81.8 35.5 84.2 41.5 84.5 L59 84.5 C65.8 84.2 70 81.8 72 76.2 C70.5 82.8 66 85 58.5 85.2 L40.5 85.2 C33.8 85 30.8 82.8 30 76.2 Z"
              fill={pal.lowerBand}
              opacity={isW ? 0.65 : 0.48}
            />
            <path
              d="M24 35 C28 29.8 33.8 24.5 39.8 20.5"
              stroke={pal.shine}
              strokeWidth={isW ? 4.2 : 3.2}
              strokeLinecap="round"
              fill="none"
              opacity={pal.shineOp * 0.92}
            />
          </g>
        );
      }

      /* ── BISHOP ── */
      case 'b': {
        const bodyD =
          'M50 18.8 C60.5 23.8 74.8 38.8 75.8 57.5 C76.6 74.5 72.5 85.2 59.5 86 ' +
          'L40.5 86 C27.5 85.2 23.4 74.5 24.2 57.5 C25.2 38.8 39.5 23.8 50 18.8 Z';
        return (
          <g>
            <rect x="26" y="80" width="48" height="9" rx="4.5" fill={pal.ground} />
            <rect
              x="42.5"
              y="7.8"
              width="15"
              height="14.5"
              rx="6.2"
              fill={`url(#${gHead})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
            />
            <path
              d={bodyD}
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            <path
              d="M62.5 31.2 L72 42.8 C70.5 46.5 68 49.5 64.2 51 C59.8 52.8 55 50.8 53.5 46.5 C52 42.2 53.5 38 56.8 35.5 Z"
              fill={pal.notch}
              opacity={isW ? 0.66 : 0.85}
            />
            <path
              d="M25.2 66.2 C31.5 72.2 40 74.5 50 74.5 C60 74.5 68.5 72.2 74.8 66.2 C74.2 78.2 69.8 84.5 59.5 85 L40.5 85 C30.2 84.5 25.8 78.2 25.2 66.2 Z"
              fill={pal.lowerBand}
              opacity={isW ? 0.72 : 0.48}
            />
            <path
              d="M27.2 66.2 Q50 73.5 72.8 66.2"
              stroke={pal.innerLine}
              strokeWidth="1.8"
              strokeLinecap="round"
              fill="none"
              opacity={pal.innerLineOp}
            />
            <path
              d="M42.8 28.5 C36.5 35.8 32.8 44.5 32.5 54"
              stroke={pal.shine}
              strokeWidth={isW ? 4.2 : 3.2}
              strokeLinecap="round"
              fill="none"
              opacity={pal.shineOp * 0.9}
            />
          </g>
        );
      }

      /* ── QUEEN ── */
      case 'q': {
        const outerD =
          'M13.5 33.2 C12.5 30.2 14.5 28 17.8 28.6 L31.2 31.6 L29.2 19.6 ' +
          'C28.8 16.5 32 14.8 35 16.6 L43.5 23 L47.2 13 ' +
          'C48.2 10.2 51.8 10.2 52.8 13 L56.5 23 L65 16.6 ' +
          'C68 14.8 71.2 16.5 70.8 19.6 L68.8 31.6 L82.2 28.6 ' +
          'C85.5 28 87.5 30.2 86.5 33.2 C81.5 46.5 75.2 58.8 71.8 71 ' +
          'C69.2 80.8 64.5 85.6 56.5 86 L43.5 86 ' +
          'C35.5 85.6 30.8 80.8 28.2 71 C24.8 58.8 18.5 46.5 13.5 33.2 Z';
        return (
          <g>
            <rect x="27" y="80" width="46" height="9" rx="4.5" fill={pal.ground} />
            <path
              d={outerD}
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            <path
              d="M25.5 36.2 C34.5 30.8 65.5 30.8 74.5 36.2 C70.5 49.5 64.5 60.5 61.5 69.2 C59.2 76.2 56.2 79.8 50 79.8 C43.8 79.8 40.8 76.2 38.5 69.2 C35.5 60.5 29.5 49.5 25.5 36.2 Z"
              fill={isW ? pal.bodyTop : pal.cavityTop}
            />
            {isW ? (
              <path
                d="M25.5 36.2 C34.5 30.8 65.5 30.8 74.5 36.2 C71.5 46.2 67 55.2 63.2 64.2 C59.8 54 55.5 50 50 50 C44.5 50 40.2 54 36.8 64.2 C33 55.2 28.5 46.2 25.5 36.2 Z"
                fill={`url(#${gCavity})`}
                opacity="0.72"
              />
            ) : (
              <path
                d="M26.5 36.8 C35 31.8 65 31.8 73.5 36.8 C69.2 50 63.5 61.5 60.8 70 C58.5 76.5 55.5 79.6 50 79.6 C44.5 79.6 41.5 76.5 39.2 70 C36.5 61.5 30.8 50 26.5 36.8 Z"
                fill={`url(#${gCavity})`}
              />
            )}
            <path
              d="M31.5 62.5 C35 74.5 40.5 81 50 81 C59.5 81 65 74.5 68.5 62.5 C67 76 62.2 83.8 54 84.2 L46 84.2 C37.8 83.8 33 76 31.5 62.5 Z"
              fill={pal.lowerBand}
              opacity={isW ? 0.52 : 0.48}
            />
            <rect
              x="44"
              y="63.5"
              width="12"
              height="12"
              rx="4.6"
              fill={pal.jewel}
              stroke={pal.jewelRing}
              strokeWidth="2"
            />
          </g>
        );
      }

      /* ── KING ── */
      case 'k': {
        const crownD =
          'M50 27.2 C58 19.8 70.5 19 79 25 C86.5 30.2 86.5 42.5 82.8 51.8 ' +
          'C79.5 60.2 73 65 69.8 72.5 C67 80.8 63 85.6 54.5 86 ' +
          'L45.5 86 C37 85.6 33 80.8 30.2 72.5 C27 65 20.5 60.2 17.2 51.8 ' +
          'C13.5 42.5 13.5 30.2 21 25 C29.5 19 42 19.8 50 27.2 Z';
        return (
          <g>
            <rect x="29.5" y="80" width="41" height="9" rx="4.5" fill={pal.ground} />
            <path
              d="M44.5 26 L44.5 19.5 L38.2 19.5 C36 19.5 34.8 18 34.8 15.2 C34.8 12.5 36 11 38.2 11 L44.5 11 L44.5 7.2 C44.5 5 46.2 3.8 50 3.8 C53.8 3.8 55.5 5 55.5 7.2 L55.5 11 L61.8 11 C64 11 65.2 12.5 65.2 15.2 C65.2 18 64 19.5 61.8 19.5 L55.5 19.5 L55.5 26 Z"
              fill={`url(#${gHead})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            <path
              d={crownD}
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            <path
              d="M28.2 61.8 C34.5 56.5 42.5 56 50 60.2 C57.5 56 65.5 56.5 71.8 61.8 C69.8 68.8 66.2 76 62.2 81 C59.8 83.8 56.5 84.8 52.5 84.8 L47.5 84.8 C43.5 84.8 40.2 83.8 37.8 81 C33.8 76 30.2 68.8 28.2 61.8 Z"
              fill={pal.lowerBand}
              opacity={isW ? 0.56 : 0.48}
            />
            <path
              d="M35.5 76.5 C39.5 72.5 44 71.2 50 71.2 C56 71.2 60.5 72.5 64.5 76.5 C62.5 81.8 58.8 84.6 53 84.8 L47 84.8 C41.2 84.6 37.5 81.8 35.5 76.5 Z"
              fill={isW ? pal.headHi : pal.lowerLip}
              opacity={isW ? 0.88 : 0.52}
            />
            <path
              d="M22.5 36.2 C24.2 29.8 29.8 26.2 36.8 26.2"
              stroke={pal.shine}
              strokeWidth={isW ? 4.2 : 3.2}
              strokeLinecap="round"
              fill="none"
              opacity={pal.shineOp * 0.92}
            />
          </g>
        );
      }
    }
  };

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {defs}
      {renderPiece()}
    </svg>
  );
};
