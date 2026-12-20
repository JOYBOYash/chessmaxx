import React, { useId } from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface SetPieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * Driftwood Piece Set (Coastal Carved Wood Vibe)
 * Organic beveled wood-grain silhouettes with rope-twine collars & sea-glass accents.
 * White = sun-bleached coastal driftwood; Black = charred deep walnut-ebony driftwood.
 */
export const DriftwoodPiece: React.FC<SetPieceProps> = ({ type, color, className }) => {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const isW = color === 'w';

  const gWood = `dw-w-${id}`;
  const gCore = `dw-c-${id}`;
  const gRope = `dw-r-${id}`;
  const gGlass = `dw-g-${id}`;

  const pal = isW
    ? {
        stroke: '#7E6548',
        strokeW: 2.15,
        woodTop: '#FAF2E4',
        woodMid: '#DFCBAE',
        woodLow: '#B29671',
        coreTop: '#8C6E4D',
        coreLow: '#BFA482',
        grain: '#997C5A',
        grainOp: 0.34,
        ropeTop: '#E5CFA3',
        ropeLow: '#AD8E5C',
        ropeStroke: '#7A6039',
        glassHi: '#CCF5EE',
        glassMid: '#68C4B7',
        glassLow: '#36877E',
        glassStroke: '#25615B',
        shine: '#FFFBF2',
        shineOp: 0.85,
        ground: 'rgba(46, 34, 18, 0.24)',
      }
    : {
        stroke: '#16100B',
        strokeW: 2.15,
        woodTop: '#7D634E',
        woodMid: '#4A382B',
        woodLow: '#241A13',
        coreTop: '#17100B',
        coreLow: '#33251B',
        grain: '#A8896D',
        grainOp: 0.26,
        ropeTop: '#B5946B',
        ropeLow: '#6E553A',
        ropeStroke: '#2C2014',
        glassHi: '#85DDD2',
        glassMid: '#37918A',
        glassLow: '#1C5754',
        glassStroke: '#0F2E2D',
        shine: '#D6BFA8',
        shineOp: 0.32,
        ground: 'rgba(12, 8, 5, 0.34)',
      };

  const defs = (
    <defs>
      <linearGradient id={gWood} x1="16%" y1="6%" x2="84%" y2="96%">
        <stop offset="0%" stopColor={pal.woodTop} />
        <stop offset="50%" stopColor={pal.woodMid} />
        <stop offset="100%" stopColor={pal.woodLow} />
      </linearGradient>
      <linearGradient id={gCore} x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stopColor={pal.coreTop} />
        <stop offset="100%" stopColor={pal.coreLow} />
      </linearGradient>
      <linearGradient id={gRope} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={pal.ropeTop} />
        <stop offset="100%" stopColor={pal.ropeLow} />
      </linearGradient>
      <radialGradient id={gGlass} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor={pal.glassHi} />
        <stop offset="56%" stopColor={pal.glassMid} />
        <stop offset="100%" stopColor={pal.glassLow} />
      </radialGradient>
    </defs>
  );

  const renderPiece = () => {
    switch (type) {
      /* ── PAWN: Stacked Beach Pebble Cairn with Rope Collar ── */
      case 'p': {
        return (
          <g>
            <rect x="28" y="80" width="44" height="9" rx="4.5" fill={pal.ground} />
            {/* Carved flared wooden pedestal */}
            <path
              d="M39 46 C35 52.5 29.5 62.5 27.5 72 C26 79.5 28.5 85.5 39.5 86 L60.5 86 C71.5 85.5 74 79.5 72.5 72 C70.5 62.5 65 52.5 61 46 Z"
              fill={`url(#${gWood})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Organic vertical wood-grain sweeps */}
            <path
              d="M41.5 52 C39.2 61 38.5 70 40.2 80 M57 52 C59.8 60.5 60 69 57.5 80 M49.5 54 C48.2 63 50.8 70 49 81"
              fill="none"
              stroke={pal.grain}
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity={pal.grainOp}
            />
            {/* Twisted rope collar */}
            <rect
              x="34"
              y="43.5"
              width="32"
              height="7.6"
              rx="3.8"
              fill={`url(#${gRope})`}
              stroke={pal.ropeStroke}
              strokeWidth="1.7"
            />
            <path d="M41 44 L44 50.5 M49 44 L52 50.5 M57 44 L60 50.5" stroke={pal.ropeStroke} strokeWidth="1.3" opacity="0.7" />
            {/* Smooth river-carved head slightly asymmetric */}
            <path
              d="M33.5 31 C33.5 20 40 15.2 50.5 15.5 C61 15.8 66.8 20.5 66.5 31 C66.2 39.5 61.5 44.5 50 44.5 C38.5 44.5 33.5 39.5 33.5 31 Z"
              fill={`url(#${gWood})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Carved knot oval + sea-glass sheen */}
            <ellipse
              cx="56.5"
              cy="31"
              rx="3.8"
              ry="5.2"
              fill={`url(#${gCore})`}
              opacity={isW ? 0.34 : 0.45}
            />
            <rect
              x="39"
              y="20.5"
              width="10"
              height="5.2"
              rx="2.6"
              transform="rotate(-22 44 23.1)"
              fill={pal.shine}
              opacity={pal.shineOp}
            />
          </g>
        );
      }

      /* ── ROOK: Weathered Timber Watchtower / Lighthouse ── */
      case 'r': {
        const d =
          'M23.5 30 C23.5 18.8 27.5 15 36.8 15 C41 15 42.5 16.5 42.8 20 L43.2 21.8 L56.8 21.8 L57.2 20 ' +
          'C57.5 16.5 59 15 63.2 15 C72.5 15 76.5 18.8 76.5 30 L75.5 41 C75.2 46.8 73.5 49.5 70.8 51.5 ' +
          'L73.8 71.5 C74.6 81.5 70.5 85.8 59.5 86 L40.5 86 C29.5 85.8 25.4 81.5 26.2 71.5 ' +
          'L29.2 51.5 C26.5 49.5 24.8 46.8 24.5 41 Z';
        return (
          <g>
            <rect x="25" y="80" width="50" height="9" rx="4.5" fill={pal.ground} />
            <path
              d={d}
              fill={`url(#${gWood})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Plank groove carved seams */}
            <path
              d="M36 52 L34.5 82 M64 52 L65.5 82 M45 25 L45 45 M55 25 L55 45"
              stroke={pal.grain}
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity={pal.grainOp}
            />
            {/* Arched dark harbour doorway */}
            <path
              d="M42.8 66 C42.8 57.5 57.2 57.5 57.2 66 L57.2 84.5 L42.8 84.5 Z"
              fill={`url(#${gCore})`}
              stroke={pal.stroke}
              strokeWidth="1.6"
            />
            {/* Sea-glass lantern beacon window */}
            <rect
              x="44.5"
              y="26.5"
              width="11"
              height="12.5"
              rx="5"
              fill={`url(#${gGlass})`}
              stroke={pal.glassStroke}
              strokeWidth="1.7"
            />
            {/* Braided rope collar beneath parapet */}
            <path
              d="M27.5 47.2 Q50 53 72.5 47.2 L71.8 53.5 Q50 59.2 28.2 53.5 Z"
              fill={`url(#${gRope})`}
              stroke={pal.ropeStroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M34 49.2 L37 54.5 M43 50.8 L46 56 M52 51 L55 56 M61 49.8 L64 54.8"
              stroke={pal.ropeStroke}
              strokeWidth="1.3"
              opacity="0.7"
            />
            <rect
              x="29.5"
              y="18.8"
              width="9.5"
              height="4.6"
              rx="2.3"
              fill={pal.shine}
              opacity={pal.shineOp * 0.9}
            />
          </g>
        );
      }

      /* ── KNIGHT: Carved Driftwood Figurehead Horse ── */
      case 'n': {
        const d =
          'M27.8 74.5 C26.8 64.5 30 56.8 36.2 49.5 C31.8 50.8 25.8 51.8 21.8 50.2 ' +
          'C17.2 48.2 16.5 43.2 18.2 37.2 C20 31.2 25.8 26.8 32.8 22.2 L35.2 20.5 ' +
          'L34.5 13.5 C34.5 10.6 37.5 9.5 40.2 11.4 L47.2 16.5 ' +
          'C63.5 16.8 74.5 23.2 76.2 41 C77.8 54 76.2 68 73.8 75.8 ' +
          'C71.2 83.8 66.2 85.8 57.5 86 L39.5 86 C30.8 85.8 28.5 82.5 27.8 74.5 Z';
        return (
          <g>
            <rect x="26.5" y="80" width="48" height="9" rx="4.5" fill={pal.ground} />
            <path
              d={d}
              fill={`url(#${gWood})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Driftwood wave-layered mane ridges along back */}
            <path
              d="M47 18.5 C61 19 71 25.2 73.2 41.5 C75.2 54 74 67.8 71.5 74.8 C69.8 80.5 65.8 83.5 59.5 84.5 C64.2 71.5 65 56.5 62.5 41.2 C60.5 28 55 21.2 47 18.5 Z"
              fill={`url(#${gCore})`}
              opacity={isW ? 0.4 : 0.62}
            />
            <path
              d="M55 23.5 C63.5 29 67.5 39 68 50 M59 38 C64 46 65.2 56.5 63.5 68 M35.5 56 C41.5 60 47.5 62 56 61.5"
              fill="none"
              stroke={pal.grain}
              strokeWidth="1.9"
              strokeLinecap="round"
              opacity={pal.grainOp * 1.15}
            />
            {/* Carved mouth bevel */}
            <path
              d="M22.5 47.5 C28.2 48.2 34.5 45.2 40 44 C37.2 47.8 31.2 50.4 24.8 50.2 Z"
              fill={pal.coreTop}
              opacity={isW ? 0.34 : 0.56}
            />
            {/* Rope bridle collar across neck base */}
            <path
              d="M29.8 68.5 Q51.5 76.2 73.2 67.5 L72.5 74.2 Q51.5 82.5 29 74.8 Z"
              fill={`url(#${gRope})`}
              stroke={pal.ropeStroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle
              cx="39.5"
              cy="73.2"
              r="3.6"
              fill={`url(#${gGlass})`}
              stroke={pal.glassStroke}
              strokeWidth="1.3"
            />
            <path
              d="M24 35 C28 29.8 34 24.5 40 20.5"
              stroke={pal.shine}
              strokeWidth={isW ? 4 : 3}
              strokeLinecap="round"
              fill="none"
              opacity={pal.shineOp * 0.9}
            />
          </g>
        );
      }

      /* ── BISHOP: Wave-Carved Driftwood Shell Mitre ── */
      case 'b': {
        const bodyD =
          'M50 19 C60.8 24.2 74.5 39 75.5 57.5 C76.4 74.5 72.2 85.2 59.5 86 ' +
          'L40.5 86 C27.8 85.2 23.6 74.5 24.5 57.5 C25.5 39 39.2 24.2 50 19 Z';
        return (
          <g>
            <rect x="26" y="80" width="48" height="9" rx="4.5" fill={pal.ground} />
            {/* Smooth sea-glass pebble finial */}
            <rect
              x="42.5"
              y="7.8"
              width="15"
              height="14.2"
              rx="6.6"
              fill={`url(#${gGlass})`}
              stroke={pal.glassStroke}
              strokeWidth="1.9"
            />
            <path
              d={bodyD}
              fill={`url(#${gWood})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Flowing vertical shell-flute grain arcs */}
            <path
              d="M50 25 C44 38 41.5 54 44.5 74 M50 25 C56 38 58.5 54 55.5 74 M39 35 C34.5 46 33.5 58 36 70"
              fill="none"
              stroke={pal.grain}
              strokeWidth="1.7"
              strokeLinecap="round"
              opacity={pal.grainOp * 1.1}
            />
            {/* Deep diagonal carved cleft showing heartwood core */}
            <path
              d="M62.5 31 L72.2 42.8 C70.5 46.8 67.8 49.8 63.8 51.2 C59.2 52.8 54.5 50.8 53 46.5 C51.5 42 53.2 37.8 56.5 35.2 Z"
              fill={`url(#${gCore})`}
              opacity={isW ? 0.72 : 0.88}
            />
            {/* Rope waist wrap */}
            <path
              d="M25.5 66.8 Q50 74.2 74.5 66.8 L73.8 73.8 Q50 80.5 26.2 73.8 Z"
              fill={`url(#${gRope})`}
              stroke={pal.ropeStroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M42.8 29 C36.5 36.2 32.8 44.8 32.5 54"
              stroke={pal.shine}
              strokeWidth={isW ? 4 : 3}
              strokeLinecap="round"
              fill="none"
              opacity={pal.shineOp * 0.9}
            />
          </g>
        );
      }

      /* ── QUEEN: Tide-Carved Coral Crown with Sea-Glass Medallion ── */
      case 'q': {
        const crownD =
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
              d={crownD}
              fill={`url(#${gWood})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Carved heartwood hollow */}
            <path
              d="M25.5 36.2 C34.5 30.8 65.5 30.8 74.5 36.2 C70.5 49.5 64.5 60.5 61.5 69.2 C59.2 76.2 56.2 79.8 50 79.8 C43.8 79.8 40.8 76.2 38.5 69.2 C35.5 60.5 29.5 49.5 25.5 36.2 Z"
              fill={`url(#${gCore})`}
              opacity={isW ? 0.65 : 0.88}
            />
            {/* Flowing grain accents */}
            <path
              d="M36 44 C41 53 43 60 44.5 70 M64 44 C59 53 57 60 55.5 70"
              fill="none"
              stroke={pal.shine}
              strokeWidth="1.5"
              opacity={isW ? 0.35 : 0.2}
            />
            {/* Twine belt */}
            <path
              d="M30.5 67.5 Q50 73.5 69.5 67.5 L68.5 74.5 Q50 80.5 31.5 74.5 Z"
              fill={`url(#${gRope})`}
              stroke={pal.ropeStroke}
              strokeWidth="1.5"
            />
            {/* Radiant sea-glass jewel */}
            <rect
              x="42.5"
              y="61.5"
              width="15"
              height="15"
              rx="6"
              fill={`url(#${gGlass})`}
              stroke={pal.glassStroke}
              strokeWidth="2.1"
            />
            <rect x="46" y="64.5" width="4.4" height="3" rx="1.5" fill={pal.shine} opacity="0.72" />
          </g>
        );
      }

      /* ── KING: Carved Compass-Cross Driftwood Monarch ── */
      case 'k': {
        const crownD =
          'M50 27.2 C58 19.8 70.5 19 79 25 C86.5 30.2 86.5 42.5 82.8 51.8 ' +
          'C79.5 60.2 73 65 69.8 72.5 C67 80.8 63 85.6 54.5 86 ' +
          'L45.5 86 C37 85.6 33 80.8 30.2 72.5 C27 65 20.5 60.2 17.2 51.8 ' +
          'C13.5 42.5 13.5 30.2 21 25 C29.5 19 42 19.8 50 27.2 Z';
        return (
          <g>
            <rect x="29.5" y="80" width="41" height="9" rx="4.5" fill={pal.ground} />
            {/* Carved timber anchor-cross finial */}
            <path
              d="M44.5 26 L44.5 19.5 L38 19.5 C35.8 19.5 34.6 18 34.6 15.2 C34.6 12.5 35.8 11 38 11 L44.5 11 L44.5 7.2 C44.5 5 46.2 3.8 50 3.8 C53.8 3.8 55.5 5 55.5 7.2 L55.5 11 L62 11 C64.2 11 65.4 12.5 65.4 15.2 C65.4 18 64.2 19.5 62 19.5 L55.5 19.5 L55.5 26 Z"
              fill={`url(#${gRope})`}
              stroke={pal.ropeStroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            <path
              d={crownD}
              fill={`url(#${gWood})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Organic curved growth-ring grain lines */}
            <path
              d="M27 37 C34 45 38 56 40 72 M73 37 C66 45 62 56 60 72 M50 33 C47.5 44 52.5 52 50 66"
              fill="none"
              stroke={pal.grain}
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity={pal.grainOp * 1.15}
            />
            {/* Carved waist rope sash */}
            <path
              d="M27.8 63.5 Q50 70 72.2 63.5 L69.8 71.8 Q50 78 30.2 71.8 Z"
              fill={`url(#${gRope})`}
              stroke={pal.ropeStroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Sea-glass compass jewel */}
            <rect
              x="43"
              y="62"
              width="14"
              height="14"
              rx="6"
              fill={`url(#${gGlass})`}
              stroke={pal.glassStroke}
              strokeWidth="2"
            />
            <rect x="46.2" y="64.8" width="4" height="2.8" rx="1.4" fill={pal.shine} opacity="0.72" />
            <path
              d="M22.5 36.2 C24.2 29.8 29.8 26.2 36.8 26.2"
              stroke={pal.shine}
              strokeWidth={isW ? 4 : 3}
              strokeLinecap="round"
              fill="none"
              opacity={pal.shineOp * 0.9}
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
