import React from 'react';
import type { AppRoute } from '../utils/router';

interface RouteTransitionProps {
  active: boolean;
  seq: number;
  destination: AppRoute;
}

const ROUTE_LABELS: Record<AppRoute, string> = {
  '/': 'Main Menu',
  '/solo': 'Solo Match',
  '/brawl': 'Brawl Arena',
  '/pvp': 'Vs Player',
};

/**
 * Clean theme-aware 4-second transition screen shown while switching routes.
 */
export const RouteTransition: React.FC<RouteTransitionProps> = ({
  active,
  seq,
  destination,
}) => {
  if (!active) return null;

  return (
    <div
      key={seq}
      className="route-transition"
      aria-live="polite"
      aria-label={`Loading ${ROUTE_LABELS[destination]}`}
    >
      <div className="build-version-tag">version v.1</div>

      <div className="rt-ambient-orb" aria-hidden="true" />

      <div className="rt-center">
        <div className="boot-logo-badge rt-logo-badge">
          <img
            src="/logo_chessmaxx.svg"
            alt="Chess Maxx"
            className="boot-logo-img"
          />
        </div>
        <div className="rt-label">{ROUTE_LABELS[destination]}</div>
        <div className="rt-progress-track" aria-hidden="true">
          <div className="rt-progress-fill" />
        </div>
      </div>
    </div>
  );
};
