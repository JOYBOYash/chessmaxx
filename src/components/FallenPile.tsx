import React, { useId, useMemo } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import { ChessPiece } from './ChessPiece';
import type { CapturedToken } from '../utils/gameHelpers';

interface FallenPileProps {
  owner: Color;
  tokens: CapturedToken[];
  score: number;
  advantage: number;
  position: 'top' | 'bottom';
  isActiveTurn: boolean;
  isGameOver?: boolean;
}

interface GroupedPiece {
  type: PieceSymbol;
  victimColor: Color;
  count: number;
  lastMoveNumber: number;
}

const DISPLAY_ORDER: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];

/**
 * Renders a captured chess piece visibly BROKEN into two slightly offset
 * cracked halves.
 */
const BrokenPiece: React.FC<{ type: PieceSymbol; color: Color; seed: number }> = ({
  type,
  color,
  seed,
}) => {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const topClip = `bt-${id}`;
  const botClip = `bb-${id}`;

  const flip = seed % 2 === 0;
  const topPoly = flip
    ? '0,0 1,0 1,0.38 0.72,0.49 0.54,0.4 0.36,0.56 0,0.62'
    : '0,0 1,0 1,0.6 0.66,0.54 0.46,0.42 0.28,0.5 0,0.38';
  const botPoly = flip
    ? '0,0.64 0.36,0.58 0.54,0.42 0.72,0.51 1,0.4 1,1 0,1'
    : '0,0.4 0.28,0.52 0.46,0.44 0.66,0.56 1,0.62 1,1 0,1';

  const crackPath = flip
    ? 'M0 63 L36 57 L54 41 L72 50 L100 39'
    : 'M0 39 L28 51 L46 43 L66 55 L100 61';

  const topShift = flip ? 'translate(-1.8px, -1.6px) rotate(-5deg)' : 'translate(1.8px, -1.6px) rotate(5deg)';
  const botShift = flip ? 'translate(1.6px, 1.8px) rotate(4deg)' : 'translate(-1.6px, 1.8px) rotate(-4deg)';

  return (
    <div className="broken-piece-shell">
      <svg className="broken-defs-svg" viewBox="0 0 0 0" aria-hidden="true">
        <defs>
          <clipPath id={topClip} clipPathUnits="objectBoundingBox">
            <polygon points={topPoly} />
          </clipPath>
          <clipPath id={botClip} clipPathUnits="objectBoundingBox">
            <polygon points={botPoly} />
          </clipPath>
        </defs>
      </svg>

      <div
        className="broken-half"
        style={{ clipPath: `url(#${topClip})`, transform: topShift }}
      >
        <ChessPiece type={type} color={color} className="broken-half-svg" />
      </div>

      <div
        className="broken-half"
        style={{ clipPath: `url(#${botClip})`, transform: botShift }}
      >
        <ChessPiece type={type} color={color} className="broken-half-svg" />
      </div>

      <svg className="broken-crack-overlay" viewBox="0 0 100 100" aria-hidden="true">
        <path
          d={crackPath}
          fill="none"
          stroke={color === 'w' ? '#587085' : '#9fb4c4'}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.65"
        />
      </svg>
    </div>
  );
};

export const FallenPile: React.FC<FallenPileProps> = ({
  owner,
  tokens,
  score,
  advantage,
  position,
  isActiveTurn,
  isGameOver = false,
}) => {
  const isWhiteOwner = owner === 'w';

  // Group identical piece types so there are AT MOST 5 slots (no scrollbar ever,
  // even when all 15 enemy pieces except the King are captured!).
  const groups = useMemo<GroupedPiece[]>(() => {
    const map = new Map<PieceSymbol, GroupedPiece>();
    for (const tok of tokens) {
      const existing = map.get(tok.type);
      if (existing) {
        existing.count += 1;
        existing.lastMoveNumber = Math.max(existing.lastMoveNumber, tok.moveNumber);
      } else {
        map.set(tok.type, {
          type: tok.type,
          victimColor: tok.victimColor,
          count: 1,
          lastMoveNumber: tok.moveNumber,
        });
      }
    }
    return DISPLAY_ORDER.map((t) => map.get(t)).filter(Boolean) as GroupedPiece[];
  }, [tokens]);

  return (
    <div
      className={[
        'pile-tray',
        isWhiteOwner ? 'pile-owner-white' : 'pile-owner-black',
        position === 'top' ? 'pile-top' : 'pile-bottom',
        isActiveTurn ? 'pile-turn-active' : !isGameOver ? 'pile-turn-inactive' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={`${isWhiteOwner ? 'White' : 'Black'} captured rack, score ×${score}`}
    >
      {/* Clean sleek 3D multiplier header with integrated active-turn indicator */}
      <div className={`tray-score-header${advantage > 0 ? ' header-leading' : ''}`}>
        <span className="tray-multiplier">
          <span className="mult-sym">×</span>
          <span className="mult-val">{score}</span>
        </span>
        {isActiveTurn ? (
          <span className="tray-turn-dot" aria-label="Active turn" title="Your turn" />
        ) : (
          advantage > 0 && <span className="tray-lead-tag">+{advantage}</span>
        )}
      </div>

      {/* Scroll-free 2-column rack (max 5 unique broken piece slots!) */}
      <div className="broken-grid">
        {groups.length === 0 ? (
          <div className="pile-owner-emblem" aria-hidden="true">
            <ChessPiece type="k" color={owner} className="pile-emblem-svg" />
          </div>
        ) : (
          groups.map((grp, idx) => (
            <div
              key={`${grp.type}-${grp.count}`}
              className="broken-slot"
              style={{
                ['--tilt' as string]: `${(((idx * 29) % 11) - 5)}deg`,
              }}
              title={`${grp.count} captured ${grp.type.toUpperCase()}`}
            >
              <BrokenPiece type={grp.type} color={grp.victimColor} seed={idx} />
              {grp.count > 1 && (
                <span
                  className="broken-count-badge"
                  aria-label={`${grp.count} captured`}
                >
                  {grp.count}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
