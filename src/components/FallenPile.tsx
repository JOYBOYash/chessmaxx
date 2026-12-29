import React from 'react';
import type { Color } from 'chess.js';
import { PieceIcon } from './PieceIcon';

interface FallenPileProps {
  owner: Color;
  score: number;
  advantage: number;
  position: 'top' | 'bottom';
  isActiveTurn: boolean;
  isGameOver?: boolean;
}

/**
 * Compact floating player score chip for the top bar:
 * displays the player's King emblem, ×N score multiplier, optional +lead badge,
 * and active-turn indicator dot.
 */
export const FallenPile: React.FC<FallenPileProps> = ({
  owner,
  score,
  advantage,
  position,
  isActiveTurn,
  isGameOver = false,
}) => {
  const isWhiteOwner = owner === 'w';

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
      aria-label={`${isWhiteOwner ? 'White' : 'Black'} score ×${score}`}
    >
      <div className="pile-owner-emblem" aria-hidden="true">
        <PieceIcon type="k" color={owner} useClassicStudio className="pile-emblem-svg" />
      </div>

      <div className={`tray-score-header${advantage > 0 ? ' header-leading' : ''}`}>
        <span className="tray-multiplier">
          <span className="mult-sym">×</span>
          <span className="mult-val">{score}</span>
        </span>
        {advantage > 0 && <span className="tray-lead-tag">+{advantage}</span>}
        {isActiveTurn && (
          <span className="tray-turn-dot" aria-label="Active turn" title="Your turn" />
        )}
      </div>
    </div>
  );
};
