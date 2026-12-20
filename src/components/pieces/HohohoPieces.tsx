import React, { useId } from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface SetPieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * Hohoho Piece Set (Christmas Vibe)
 * Tactile sculpted 3D festive silhouettes with crisp White (porcelain + candy red + gold)
 * and Black (obsidian pine + deep berry crimson + antique gold) contrast.
 */
export const HohohoPiece: React.FC<SetPieceProps> = ({ type, color, className }) => {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const isW = color === 'w';

  const gBody = `hh-b-${id}`;
  const gAccent = `hh-a-${id}`;
  const gGold = `hh-g-${id}`;
  const gFur = `hh-f-${id}`;

  const pal = isW
    ? {
        stroke: '#7A544E',
        strokeW: 2.15,
        bodyTop: '#FFFDF8',
        bodyMid: '#F0E7D8',
        bodyLow: '#C8B8A2',
        accTop: '#FF5E62',
        accMid: '#D92638',
        accLow: '#911120',
        accStroke: '#7A121D',
        goldTop: '#FFE98A',
        goldMid: '#F4B81D',
        goldLow: '#B87E08',
        goldStroke: '#8F6004',
        furTop: '#FFFFFF',
        furLow: '#DCE6EE',
        furStroke: '#93A7B8',
        pineTop: '#3DB36B',
        pineMid: '#1F7A44',
        pineLow: '#114A29',
        shine: '#FFFFFF',
        shineOp: 0.9,
        ground: 'rgba(28, 22, 16, 0.24)',
        nose: '#E62235',
        jewel: '#29B866',
        jewelRing: '#FFE074',
      }
    : {
        stroke: '#111916',
        strokeW: 2.15,
        bodyTop: '#4A5F5A',
        bodyMid: '#263633',
        bodyLow: '#141D1B',
        accTop: '#B52B3E',
        accMid: '#7D1727',
        accLow: '#470A14',
        accStroke: '#29050B',
        goldTop: '#E5BD58',
        goldMid: '#B88721',
        goldLow: '#73500C',
        goldStroke: '#452E05',
        furTop: '#C2CED6',
        furLow: '#7E909C',
        furStroke: '#384650',
        pineTop: '#2E6E52',
        pineMid: '#194533',
        pineLow: '#0D261C',
        shine: '#DCEEE8',
        shineOp: 0.34,
        ground: 'rgba(8, 12, 10, 0.34)',
        nose: '#C92C3D',
        jewel: '#D42E42',
        jewelRing: '#D9AE43',
      };

  const defs = (
    <defs>
      <linearGradient id={gBody} x1="20%" y1="6%" x2="82%" y2="96%">
        <stop offset="0%" stopColor={pal.bodyTop} />
        <stop offset="52%" stopColor={pal.bodyMid} />
        <stop offset="100%" stopColor={pal.bodyLow} />
      </linearGradient>
      <linearGradient id={gAccent} x1="18%" y1="4%" x2="82%" y2="96%">
        <stop offset="0%" stopColor={pal.accTop} />
        <stop offset="52%" stopColor={pal.accMid} />
        <stop offset="100%" stopColor={pal.accLow} />
      </linearGradient>
      <linearGradient id={gGold} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={pal.goldTop} />
        <stop offset="55%" stopColor={pal.goldMid} />
        <stop offset="100%" stopColor={pal.goldLow} />
      </linearGradient>
      <linearGradient id={gFur} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={pal.furTop} />
        <stop offset="100%" stopColor={pal.furLow} />
      </linearGradient>
    </defs>
  );

  const renderPiece = () => {
    switch (type) {
      /* ── PAWN: Glossy Christmas Bauble on Velvet Pedestal ── */
      case 'p': {
        return (
          <g>
            <rect x="28" y="80" width="44" height="9" rx="4.5" fill={pal.ground} />
            {/* Pedestal base */}
            <path
              d="M39.5 47 C36 53 30 62 27.5 72 C25.8 79 28 85.5 39 86 L61 86 C72 85.5 74.2 79 72.5 72 C70 62 64 53 60.5 47 Z"
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Festive ribbon band around base */}
            <path
              d="M28.8 74.5 Q50 81.5 71.2 74.5 C70.5 81 66.5 84.5 59.5 84.8 L40.5 84.8 C33.5 84.5 29.5 81 28.8 74.5 Z"
              fill={`url(#${gAccent})`}
            />
            {/* Bauble cap loop & collar */}
            <path
              d="M44 13.5 C44 9.5 56 9.5 56 13.5"
              fill="none"
              stroke={pal.goldMid}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <rect
              x="42"
              y="13.5"
              width="16"
              height="6.2"
              rx="2.6"
              fill={`url(#${gGold})`}
              stroke={pal.goldStroke}
              strokeWidth="1.6"
            />
            {/* Bauble head */}
            <rect
              x="31.5"
              y="18"
              width="37"
              height="31"
              rx="15"
              fill={`url(#${gAccent})`}
              stroke={pal.accStroke}
              strokeWidth={pal.strokeW}
            />
            {/* Gold wavy garland stripe across bauble */}
            <path
              d="M32.5 34 Q41.2 40.5 50 34 T67.5 34"
              fill="none"
              stroke={`url(#${gGold})`}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Fluffy fur collar */}
            <rect
              x="34"
              y="44.2"
              width="32"
              height="8.4"
              rx="4.2"
              fill={`url(#${gFur})`}
              stroke={pal.furStroke}
              strokeWidth="1.7"
            />
            {/* Glassy highlight */}
            <rect
              x="38"
              y="22.5"
              width="10"
              height="5.5"
              rx="2.75"
              transform="rotate(-24 43 25.25)"
              fill={pal.shine}
              opacity={pal.shineOp}
            />
          </g>
        );
      }

      /* ── ROOK: Snow-Frosted Chimney Tower ── */
      case 'r': {
        const towerD =
          'M23 29 C23 18.5 27 15 36.2 15 C40.5 15 42 16.5 42.5 19.5 L43 21 L57 21 L57.5 19.5 ' +
          'C58 16.5 59.5 15 63.8 15 C73 15 77 18.5 77 29 L77 39 C77 45.5 75.2 48.8 72 51 ' +
          'L74 71 C74.8 81.2 70.5 85.8 59.5 86 L40.5 86 C29.5 85.8 25.2 81.2 26 71 ' +
          'L28 51 C24.8 48.8 23 45.5 23 39 Z';
        return (
          <g>
            <rect x="25" y="80" width="50" height="9" rx="4.5" fill={pal.ground} />
            <path
              d={towerD}
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Candy-red waist band */}
            <path
              d="M27.2 66.5 Q50 71.8 72.8 66.5 L73.5 74 Q50 79.2 26.5 74 Z"
              fill={`url(#${gAccent})`}
            />
            {/* Golden buckle trim at base */}
            <rect
              x="43"
              y="67.5"
              width="14"
              height="10.2"
              rx="3"
              fill={`url(#${gGold})`}
              stroke={pal.goldStroke}
              strokeWidth="1.5"
            />
            <rect x="46.5" y="70.5" width="7" height="4.2" rx="1.2" fill={pal.accMid} />
            {/* Cozy arched turret window */}
            <path
              d="M42.5 57.5 C42.5 49.5 57.5 49.5 57.5 57.5 L57.5 63.5 L42.5 63.5 Z"
              fill={`url(#${gGold})`}
              stroke={pal.goldStroke}
              strokeWidth="1.6"
            />
            {/* Snow-icing frosted crown rim */}
            <path
              d="M22.8 28.5 C22.8 18.2 27 14.5 36.2 14.5 C40.5 14.5 42.2 16 42.5 19.2 L43 21.2 L57 21.2 L57.5 19.2 C57.8 16 59.5 14.5 63.8 14.5 C73 14.5 77.2 18.2 77.2 28.5 C77.2 33 74.5 37.5 70 36.2 C66.8 35.2 66.2 30.8 62.2 31.8 C58.2 32.8 57.2 39 50 39 C42.8 39 41.8 32.8 37.8 31.8 C33.8 30.8 33.2 35.2 30 36.2 C25.5 37.5 22.8 33 22.8 28.5 Z"
              fill={`url(#${gFur})`}
              stroke={pal.furStroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Tiny holly leaves & berry on chimney top */}
            <ellipse cx="44" cy="24" rx="5.2" ry="2.8" transform="rotate(-22 44 24)" fill={pal.pineMid} />
            <ellipse cx="56" cy="24" rx="5.2" ry="2.8" transform="rotate(22 56 24)" fill={pal.pineMid} />
            <circle cx="50" cy="24.8" r="3.4" fill={`url(#${gAccent})`} />
            <rect
              x="29"
              y="18.2"
              width="9"
              height="4.4"
              rx="2.2"
              fill={pal.shine}
              opacity={pal.shineOp}
            />
          </g>
        );
      }

      /* ── KNIGHT: Sculpted Reindeer with Antlers & Festive Scarf ── */
      case 'n': {
        const bodyD =
          'M27.5 74.5 C26.5 64 29.8 56.5 36.2 49.2 C31.5 50.4 26 51.2 22.2 50 ' +
          'C17.4 48.6 16.5 44.2 17.8 38 C19.2 31.5 25 26.8 32.2 22.5 L35.5 20.5 ' +
          'C36.8 17.5 39.2 15.8 43.2 15.8 C59.8 15.8 71.8 22.5 75.2 40.5 ' +
          'C77.5 53.5 76.2 68 73.8 75.8 C71.2 83.8 66.2 85.8 57.2 86 L39.5 86 ' +
          'C30.8 85.8 28.2 82.5 27.5 74.5 Z';
        return (
          <g>
            <rect x="26.5" y="80" width="48" height="9" rx="4.5" fill={pal.ground} />
            {/* Graceful sculpted antlers behind head */}
            <path
              d="M44 18 C43.5 11.8 40 7.5 34.5 6.8 M41.5 11.5 L45 7.2"
              fill="none"
              stroke={pal.goldMid}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M52 17.5 C53 11.2 57.2 6.8 63 6.2 M55.8 10.5 L53 6.2 M58.5 11.5 L62 12.2"
              fill="none"
              stroke={pal.goldMid}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Reindeer body */}
            <path
              d={bodyD}
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Soft back shading */}
            <path
              d="M47 17.5 C61.5 18 70 24.5 73 41 C75.2 53.5 74 67.5 71.5 74.8 C69.8 80.5 65.8 83.5 59.5 84.5 C63.5 73.5 64.5 57.5 62.5 41.5 C60.8 28 55.5 20.5 47 17.5 Z"
              fill={isW ? '#D4C2AB' : '#172220'}
              opacity={isW ? 0.5 : 0.55}
            />
            {/* Festive red scarf wrapped around neck */}
            <path
              d="M32 61.5 Q51 70 72.5 60.5 L72 69.5 Q51 78.2 29.8 69.8 Z"
              fill={`url(#${gAccent})`}
              stroke={pal.accStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Scarf hanging tail with gold stripe */}
            <path
              d="M46 68 L53.5 68.5 L50.5 82.8 C49.5 84.2 44.5 83.6 44 82 Z"
              fill={`url(#${gAccent})`}
              stroke={pal.accStroke}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <line x1="45" y1="77.5" x2="51.2" y2="78" stroke={pal.goldTop} strokeWidth="2.2" />
            {/* Iconic glossy red reindeer nose */}
            <circle
              cx="21.5"
              cy="40.2"
              r="5.2"
              fill={pal.nose}
              stroke={pal.accStroke}
              strokeWidth="1.4"
            />
            <circle cx="19.8" cy="38.4" r="1.8" fill={pal.shine} opacity={isW ? 0.92 : 0.65} />
            {/* Cheek sheen */}
            <path
              d="M27.5 31.5 C31.5 27.5 36.2 24 41.8 21.2"
              stroke={pal.shine}
              strokeWidth={isW ? 3.8 : 2.8}
              strokeLinecap="round"
              fill="none"
              opacity={pal.shineOp * 0.85}
            />
          </g>
        );
      }

      /* ── BISHOP: Festive Pine Mitre with Star Topper ── */
      case 'b': {
        return (
          <g>
            <rect x="26" y="80" width="48" height="9" rx="4.5" fill={pal.ground} />
            {/* White = snow-frosted ivory pine; Black = deep obsidian-spruce velvet pine */}
            <path
              d="M50 18.5 C59.5 24 67.5 33.5 69.5 41.5 C66.2 42 64.5 42.2 63.5 42.5 C69.5 49 74 56 75.5 63.8 C72.5 64.5 69.8 64.5 68.2 64.5 C72 70.5 73.5 76.5 72 80.8 C69.8 84.8 65.2 85.8 58 86 L42 86 C34.8 85.8 30.2 84.8 28 80.8 C26.5 76.5 28 70.5 31.8 64.5 C30.2 64.5 27.5 64.5 24.5 63.8 C26 56 30.5 49 36.5 42.5 C35.5 42.2 33.8 42 30.5 41.5 C32.5 33.5 40.5 24 50 18.5 Z"
              fill={isW ? `url(#${gBody})` : pal.bodyMid}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Sculpted pine bough shading */}
            <path
              d="M50 20.5 C42 26 35.5 34.5 33.2 40.2 C38.5 38.2 44.5 37.5 50 37.5 Z"
              fill={isW ? pal.shine : pal.pineTop}
              opacity={isW ? 0.72 : 0.42}
            />
            {/* Festive green/shadow base accent strip */}
            <path
              d="M27.8 76.5 Q39 83.2 50 78.2 Q61 83.2 72.2 76.5 C71.5 82.8 66.5 85.2 58 85.4 L42 85.4 C33.5 85.2 28.5 82.8 27.8 76.5 Z"
              fill={isW ? pal.pineMid : '#0E1513'}
              opacity={isW ? 0.92 : 0.85}
            />
            {/* Garland sweeps */}
            <path
              d="M33.5 41.5 Q50 49.5 66.5 41.5"
              fill="none"
              stroke={isW ? `url(#${gAccent})` : `url(#${gGold})`}
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <path
              d="M28 62.5 Q50 71.5 72 62.5"
              fill="none"
              stroke={`url(#${gGold})`}
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            {/* Two festive ornaments */}
            <circle cx="42" cy="54" r="4" fill={isW ? `url(#${gAccent})` : pal.pineTop} stroke={pal.stroke} strokeWidth="1.2" />
            <circle cx="58.5" cy="57.5" r="4" fill={isW ? pal.pineMid : `url(#${gAccent})`} stroke={pal.stroke} strokeWidth="1.2" />
            {/* Shining 4-point golden star finial */}
            <path
              d="M50 5 L53.2 12.6 L61 15 L53.2 17.8 L50 25 L46.8 17.8 L39 15 L46.8 12.6 Z"
              fill={`url(#${gGold})`}
              stroke={pal.goldStroke}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <circle cx="48.5" cy="13.5" r="1.4" fill={pal.shine} opacity="0.9" />
          </g>
        );
      }

      /* ── QUEEN: Starlight Holly Crown with Ruby/Emerald Gem ── */
      case 'q': {
        const crownD =
          'M14 33 C13 30 15 28 18.2 28.6 L31.2 31.6 L29.2 19.6 ' +
          'C28.8 16.5 32 14.8 35 16.6 L43.5 23 L47.2 12.8 ' +
          'C48.2 10 51.8 10 52.8 12.8 L56.5 23 L65 16.6 ' +
          'C68 14.8 71.2 16.5 70.8 19.6 L68.8 31.6 L81.8 28.6 ' +
          'C85 28 87 30 86 33 C81.2 46.5 75 58.8 71.8 71 ' +
          'C69.2 80.8 64.5 85.6 56.5 86 L43.5 86 ' +
          'C35.5 85.6 30.8 80.8 28.2 71 C25 58.8 18.8 46.5 14 33 Z';
        return (
          <g>
            <rect x="27" y="80" width="46" height="9" rx="4.5" fill={pal.ground} />
            <path
              d={crownD}
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Royal red inner velvet cone */}
            <path
              d="M25.5 36.2 C34.5 31 65.5 31 74.5 36.2 C70.2 49.5 64.5 60.5 61.5 69.5 C59.2 76.2 56.2 79.6 50 79.6 C43.8 79.6 40.8 76.2 38.5 69.5 C35.5 60.5 29.8 49.5 25.5 36.2 Z"
              fill={`url(#${gAccent})`}
            />
            {/* Fluffy fur trim collar */}
            <path
              d="M29.8 66.8 Q50 73.2 70.2 66.8 C69 75.5 65.5 81 58.5 82.2 L41.5 82.2 C34.5 81 31 75.5 29.8 66.8 Z"
              fill={`url(#${gFur})`}
              stroke={pal.furStroke}
              strokeWidth="1.5"
            />
            {/* Gold pearls at crown tips */}
            <circle cx="15.8" cy="30.2" r="3.2" fill={`url(#${gGold})`} stroke={pal.goldStroke} strokeWidth="1.2" />
            <circle cx="31.5" cy="17.8" r="3.4" fill={`url(#${gGold})`} stroke={pal.goldStroke} strokeWidth="1.2" />
            <circle cx="50" cy="12" r="4" fill={`url(#${gGold})`} stroke={pal.goldStroke} strokeWidth="1.3" />
            <circle cx="68.5" cy="17.8" r="3.4" fill={`url(#${gGold})`} stroke={pal.goldStroke} strokeWidth="1.2" />
            <circle cx="84.2" cy="30.2" r="3.2" fill={`url(#${gGold})`} stroke={pal.goldStroke} strokeWidth="1.2" />
            {/* Center festive jewel in gold bezel */}
            <rect
              x="43"
              y="62.5"
              width="14"
              height="14"
              rx="4.8"
              fill={pal.jewel}
              stroke={pal.jewelRing}
              strokeWidth="2.4"
            />
            <rect x="46.2" y="65.2" width="4" height="2.8" rx="1.4" fill={pal.shine} opacity="0.72" />
          </g>
        );
      }

      /* ── KING: Regal Santa-Cap Monarch ── */
      case 'k': {
        const robeD =
          'M22.5 40 C26 35 37 32 50 32 C63 32 74 35 77.5 40 ' +
          'C83 47 82.8 57.5 78.8 66 C75.5 73.5 71 78 67.5 81.8 ' +
          'C65.2 84.5 61 85.8 54 86 L46 86 C39 85.8 34.8 84.5 32.5 81.8 ' +
          'C29 78 24.5 73.5 21.2 66 C17.2 57.5 17 47 22.5 40 Z';
        return (
          <g>
            <rect x="28" y="80" width="44" height="9" rx="4.5" fill={pal.ground} />
            {/* White = frost-ivory royal coat with candy-red sash; Black = deep obsidian velvet coat with crimson sash */}
            <path
              d={robeD}
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Festive crimson belt with gleaming golden buckle */}
            <path
              d="M20.5 63.5 Q50 70.5 79.5 63.5 L76.8 72.5 Q50 79 23.2 72.5 Z"
              fill={`url(#${gAccent})`}
            />
            <rect
              x="41.5"
              y="62.2"
              width="17"
              height="12.5"
              rx="3.4"
              fill={`url(#${gGold})`}
              stroke={pal.goldStroke}
              strokeWidth="1.7"
            />
            <rect
              x="45.8"
              y="65.8"
              width="8.4"
              height="5.3"
              rx="1.5"
              fill={isW ? pal.accLow : '#151E1C'}
            />
            {/* Center vertical placket trim */}
            <rect
              x="44.5"
              y="38"
              width="11"
              height="24"
              rx="4"
              fill={isW ? `url(#${gAccent})` : `url(#${gFur})`}
              opacity={isW ? 0.94 : 0.9}
            />
            {/* Bottom coat hem */}
            <path
              d="M26 75.5 Q50 82.8 74 75.5 C71.5 82.8 65.5 85.2 55 85.4 L45 85.4 C34.5 85.2 28.5 82.8 26 75.5 Z"
              fill={`url(#${gFur})`}
              stroke={pal.furStroke}
              strokeWidth="1.6"
            />
            {/* Sweeping Santa Hat (White = ivory cap + red pom; Black = dark charcoal cap + gold/silver pom) */}
            <path
              d="M23 36 C25 18 42 8.5 61 11 C72.5 12.5 81 18.8 83.2 27.5 L73 30 C70.8 24.8 65.5 23 60.5 26 C57 28 53 31 48 36 Z"
              fill={`url(#${gBody})`}
              stroke={pal.stroke}
              strokeWidth={pal.strokeW}
              strokeLinejoin="round"
            />
            {/* Hat Pom-Pom */}
            <circle
              cx="81.5"
              cy="28.5"
              r="7.4"
              fill={isW ? `url(#${gAccent})` : `url(#${gGold})`}
              stroke={isW ? pal.accStroke : pal.goldStroke}
              strokeWidth="1.8"
            />
            {/* Plush hat brim */}
            <rect
              x="20"
              y="31.5"
              width="60"
              height="12.5"
              rx="6.25"
              fill={isW ? `url(#${gAccent})` : `url(#${gFur})`}
              stroke={isW ? pal.accStroke : pal.furStroke}
              strokeWidth="1.9"
            />
            {/* Royal gold cross rising above hat peak */}
            <path
              d="M46.5 16 L46.5 10.8 L41.8 10.8 C40 10.8 39 9.5 39 7.8 C39 6.2 40 5 41.8 5 L46.5 5 L46.5 2.5 C46.5 1 47.8 0.2 50 0.2 C52.2 0.2 53.5 1 53.5 2.5 L53.5 5 L58.2 5 C60 5 61 6.2 61 7.8 C61 9.5 60 10.8 58.2 10.8 L53.5 10.8 L53.5 16 Z"
              fill={`url(#${gGold})`}
              stroke={pal.goldStroke}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Highlight sheen on hat curve */}
            <path
              d="M32 23.5 C36.5 18.2 44.2 15.8 52.2 15.8"
              stroke={pal.shine}
              strokeWidth={isW ? 3.8 : 2.6}
              strokeLinecap="round"
              fill="none"
              opacity={pal.shineOp * 0.85}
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
