import React, { useId } from 'react';
import type { Color, PieceSymbol } from 'chess.js';

interface SetPieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * Anime Piece Set (Shonen Tactical Miniatures)
 * Inspired by tactical tabletop figurines standing on circular glowing faction base discs:
 * - White = crisp porcelain-silver armor + glowing sky-cyan energy cores on azure base disc
 * - Black = deep indigo-obsidian armor + glowing crimson-rose cores on crimson base disc
 */
export const AnimePiece: React.FC<SetPieceProps> = ({ type, color, className }) => {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const isW = color === 'w';

  const gBody = `an-b-${id}`;
  const gEnergy = `an-e-${id}`;
  const gBase = `an-p-${id}`;

  const pal = isW
    ? {
        ink: '#101829',
        bodyHi: '#ffffff',
        bodyMid: '#dce9fa',
        bodyLow: '#8ea8cc',
        shade: '#637ea6',
        energyHi: '#ccf4ff',
        energyMid: '#2cb8ff',
        energyLow: '#0d68c4',
        trim: '#ffbe3b',
        trimLow: '#b87806',
        baseTop: '#38bdf8',
        baseMid: '#1d6ce0',
        baseSide: '#0f397a',
        baseRim: '#e0f7ff',
      }
    : {
        ink: '#090b12',
        bodyHi: '#4a5473',
        bodyMid: '#262d42',
        bodyLow: '#111521',
        shade: '#0d1019',
        energyHi: '#ffc2d1',
        energyMid: '#ff3b6b',
        energyLow: '#9e0e35',
        trim: '#f5b83d',
        trimLow: '#8a5708',
        baseTop: '#ff4d79',
        baseMid: '#be1847',
        baseSide: '#630923',
        baseRim: '#ffd4e0',
      };

  const defs = (
    <defs>
      <linearGradient id={gBody} x1="20%" y1="4%" x2="82%" y2="96%">
        <stop offset="0%" stopColor={pal.bodyHi} />
        <stop offset="48%" stopColor={pal.bodyMid} />
        <stop offset="100%" stopColor={pal.bodyLow} />
      </linearGradient>
      <linearGradient id={gEnergy} x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor={pal.energyHi} />
        <stop offset="50%" stopColor={pal.energyMid} />
        <stop offset="100%" stopColor={pal.energyLow} />
      </linearGradient>
      <linearGradient id={gBase} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={pal.baseTop} />
        <stop offset="100%" stopColor={pal.baseMid} />
      </linearGradient>
    </defs>
  );

  // Signature circular tactical figurine plinth disc underneath EVERY piece!
  const factionBase = (
    <g>
      <ellipse cx="50" cy="87.5" rx="33" ry="9" fill="rgba(6, 10, 18, 0.42)" />
      <path
        d="M17 81 L17 85 C17 90.2 31.8 94.5 50 94.5 C68.2 94.5 83 90.2 83 85 L83 81 Z"
        fill={pal.baseSide}
        stroke={pal.ink}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <ellipse
        cx="50"
        cy="81"
        rx="33"
        ry="9.2"
        fill={`url(#${gBase})`}
        stroke={pal.ink}
        strokeWidth="2.4"
      />
      <ellipse
        cx="50"
        cy="80.8"
        rx="25.5"
        ry="6.2"
        fill="none"
        stroke={pal.baseRim}
        strokeWidth="1.6"
        opacity="0.72"
      />
    </g>
  );

  const renderPiece = () => {
    switch (type) {
      /* ── PAWN: Armored Chibi Squire with Energy Core ── */
      case 'p':
        return (
          <g>
            {factionBase}
            {/* Tapered armored cloak body */}
            <path
              d="M36 47 L28 77 Q50 85 72 77 L64 47 Z"
              fill={`url(#${gBody})`}
              stroke={pal.ink}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Hard cel-shadow right half */}
            <path d="M52 47 L70 76 Q60 80 52 80 Z" fill={pal.shade} opacity={isW ? 0.32 : 0.5} />
            {/* Collar energy scarf */}
            <path
              d="M33 44 Q50 53 67 44 L64 52 Q50 60 36 52 Z"
              fill={`url(#${gEnergy})`}
              stroke={pal.ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Angular squire helm head */}
            <path
              d="M50 15 L67 24 L65 42 Q50 49 35 42 L33 24 Z"
              fill={`url(#${gBody})`}
              stroke={pal.ink}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Helmet glowing visor crest */}
            <path d="M40 31 L60 31 L56 37 L44 37 Z" fill={`url(#${gEnergy})`} stroke={pal.ink} strokeWidth="1.6" />
            {/* Sharp fin crest */}
            <path d="M46 16 L50 8 L54 16 Z" fill={pal.trim} stroke={pal.ink} strokeWidth="1.8" strokeLinejoin="round" />
            {/* Crisp anime highlight slash */}
            <path d="M38 25 L45 20 L48 25 L40 30 Z" fill="#ffffff" opacity={isW ? 0.9 : 0.34} />
          </g>
        );

      /* ── ROOK: Crystal Mecha Bastion Tower ── */
      case 'r':
        return (
          <g>
            {factionBase}
            {/* Flared armor citadel body */}
            <path
              d="M27 32 L25 76 Q50 84 75 76 L73 32 Z"
              fill={`url(#${gBody})`}
              stroke={pal.ink}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Side bevel cel shadow */}
            <path d="M56 32 L73 32 L74 75 L56 79 Z" fill={pal.shade} opacity={isW ? 0.34 : 0.5} />
            {/* Dramatic vertical glowing reactor slit */}
            <path
              d="M44 40 L56 40 L54 74 L46 74 Z"
              fill={`url(#${gEnergy})`}
              stroke={pal.ink}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <line x1="50" y1="43" x2="50" y2="71" stroke="#ffffff" strokeWidth="2.2" opacity="0.7" />
            {/* Sharp angled fortress crown & side wings */}
            <path
              d="M19 16 L32 16 L34 25 L42 25 L44 13 L56 13 L58 25 L66 25 L68 16 L81 16 L76 34 L24 34 Z"
              fill={`url(#${gBody})`}
              stroke={pal.ink}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Gold shoulder clamps */}
            <path d="M21 34 L34 38 L31 46 L19 41 Z" fill={pal.trim} stroke={pal.ink} strokeWidth="2" strokeLinejoin="round" />
            <path d="M79 34 L66 38 L69 46 L81 41 Z" fill={pal.trim} stroke={pal.ink} strokeWidth="2" strokeLinejoin="round" />
            {/* Rim glint */}
            <path d="M29 19 L34 31" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity={isW ? 0.85 : 0.35} />
          </g>
        );

      /* ── KNIGHT: Swept Kitsune / Cyber-Steed Crest ── */
      case 'n':
        return (
          <g>
            {factionBase}
            {/* Flowing neck mantle */}
            <path
              d="M28 76 Q25 56 36 44 L22 45 L18 35 L33 21 L39 10 L48 18 L54 8 L58 20 C72 24 79 39 76 62 L73 77 Q50 84 28 76 Z"
              fill={`url(#${gBody})`}
              stroke={pal.ink}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Swept energy mane blades */}
            <path
              d="M54 20 L76 16 L68 31 L82 32 L68 44 L79 52 L61 56 Z"
              fill={`url(#${gEnergy})`}
              stroke={pal.ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Hard cel-shadow on chest */}
            <path d="M52 24 C63 32 67 52 63 78 L72 76 L75 56 C76 38 69 26 52 24 Z" fill={pal.shade} opacity={isW ? 0.3 : 0.45} />
            {/* Fierce anime visor eye slash */}
            <path d="M26 35 L42 29 L38 38 Z" fill={`url(#${gEnergy})`} stroke={pal.ink} strokeWidth="1.6" strokeLinejoin="round" />
            {/* Gold collar armor */}
            <path d="M30 66 Q50 74 71 65 L70 72 Q50 80 29 73 Z" fill={pal.trim} stroke={pal.ink} strokeWidth="1.8" />
            {/* Razor cheek highlight */}
            <path d="M25 30 L35 23" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" opacity={isW ? 0.9 : 0.35} />
          </g>
        );

      /* ── BISHOP: Twin-Wing Shrine Mage with Floating Halo ── */
      case 'b':
        return (
          <g>
            {factionBase}
            {/* Floating diamond energy halo */}
            <path
              d="M50 3 L58 13 L50 23 L42 13 Z"
              fill={`url(#${gEnergy})`}
              stroke={pal.ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M50 7 L53 13 L50 19 L47 13 Z" fill="#ffffff" opacity="0.82" />
            {/* Swept winged cloak body */}
            <path
              d="M50 22 L73 50 L68 77 Q50 84 32 77 L27 50 Z"
              fill={`url(#${gBody})`}
              stroke={pal.ink}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Twin pointed shoulder fins */}
            <path d="M27 54 L15 62 L29 69 Z" fill={`url(#${gEnergy})`} stroke={pal.ink} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M73 54 L85 62 L71 69 Z" fill={`url(#${gEnergy})`} stroke={pal.ink} strokeWidth="2.2" strokeLinejoin="round" />
            {/* Diagonal mage split sash */}
            <path d="M62 34 L36 68 L44 74 L68 42 Z" fill={`url(#${gEnergy})`} stroke={pal.ink} strokeWidth="1.8" />
            {/* Golden belt */}
            <path d="M31 66 Q50 73 69 66 L68 73 Q50 79 32 73 Z" fill={pal.trim} stroke={pal.ink} strokeWidth="1.8" />
            {/* Highlight stroke */}
            <path d="M46 28 L33 48" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" opacity={isW ? 0.88 : 0.34} />
          </g>
        );

      /* ── QUEEN: Valkyrie Empress Crown with Blazing Wing Prongs ── */
      case 'q':
        return (
          <g>
            {factionBase}
            {/* Swept angelic wing-blade crown */}
            <path
              d="M11 26 L28 36 L27 14 L41 30 L50 8 L59 30 L73 14 L72 36 L89 26 L72 76 Q50 85 28 76 Z"
              fill={`url(#${gBody})`}
              stroke={pal.ink}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Dramatic energy cape interior */}
            <path
              d="M27 38 L50 28 L73 38 L64 74 Q50 80 36 74 Z"
              fill={`url(#${gEnergy})`}
              stroke={pal.ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Gold tiara V-chevron */}
            <path
              d="M29 44 L50 56 L71 44 L67 54 L50 66 L33 54 Z"
              fill={pal.trim}
              stroke={pal.ink}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Radiant floating center diamond gem */}
            <path d="M50 54 L58 64 L50 74 L42 64 Z" fill="#ffffff" stroke={pal.ink} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M50 58 L54 64 L50 70 L46 64 Z" fill={`url(#${gEnergy})`} />
            {/* Crown tip sparks */}
            <circle cx="50" cy="8" r="4" fill={pal.trim} stroke={pal.ink} strokeWidth="1.8" />
          </g>
        );

      /* ── KING: Sovereign Shonen Champion ── */
      case 'k':
        return (
          <g>
            {factionBase}
            {/* Towering crossblade crown */}
            <path
              d="M45 26 L45 16 L36 16 L34 11 L45 10 L46 2 L54 2 L55 10 L66 11 L64 16 L55 16 L55 26 Z"
              fill={pal.trim}
              stroke={pal.ink}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Dramatic armored cape & broad pauldrons */}
            <path
              d="M14 34 L34 26 L50 32 L66 26 L86 34 L77 62 L71 78 Q50 85 29 78 L23 62 Z"
              fill={`url(#${gBody})`}
              stroke={pal.ink}
              strokeWidth="2.9"
              strokeLinejoin="round"
            />
            {/* Twin glowing energy shoulder wings */}
            <path d="M18 37 L36 33 L32 54 L23 58 Z" fill={`url(#${gEnergy})`} stroke={pal.ink} strokeWidth="2" strokeLinejoin="round" />
            <path d="M82 37 L64 33 L68 54 L77 58 Z" fill={`url(#${gEnergy})`} stroke={pal.ink} strokeWidth="2" strokeLinejoin="round" />
            {/* Chest core crest */}
            <path d="M50 38 L61 52 L50 68 L39 52 Z" fill={`url(#${gEnergy})`} stroke={pal.ink} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M50 45 L55 52 L50 60 L45 52 Z" fill="#ffffff" opacity="0.9" />
            {/* Gold waist sash */}
            <path d="M30 68 Q50 75 70 68 L69 75 Q50 81 31 75 Z" fill={pal.trim} stroke={pal.ink} strokeWidth="1.9" />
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
