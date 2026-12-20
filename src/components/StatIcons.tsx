import React from 'react';

interface IconProps {
  className?: string;
}

export const CrownIcon: React.FC<IconProps> = ({ className }) => (
  <svg viewBox="2 4.5 20 18" className={className} fill="currentColor" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <path d="M3 18L2 8l5.5 4L12 5l4.5 7L22 8l-1 10H3zm1 2h16v2H4v-2z" />
  </svg>
);

export const SkullIcon: React.FC<IconProps> = ({ className }) => (
  <svg viewBox="2.5 2 19 19" className={className} fill="currentColor" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <path d="M12 2C7.03 2 3 5.8 3 10.5c0 2.9 1.54 5.46 3.9 7V20a1 1 0 0 0 1 1h2v-2h1.5v2h1v-2H14v2h2a1 1 0 0 0 1-1v-2.5c2.36-1.54 3.9-4.1 3.9-7C21 5.8 16.97 2 12 2zM8.75 13a1.75 1.75 0 1 1 0-3.5 1.75 1.75 0 0 1 0 3.5zm6.5 0a1.75 1.75 0 1 1 0-3.5 1.75 1.75 0 0 1 0 3.5z" />
  </svg>
);

export const TrophyIcon: React.FC<IconProps> = ({ className }) => (
  <svg viewBox="2 2 20 19" className={className} fill="currentColor" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <path d="M18 4V2H6v2H2v3a5 5 0 0 0 4.35 4.96A6.01 6.01 0 0 0 11 16.9V19H8v2h8v-2h-3v-2.1a6.01 6.01 0 0 0 4.65-4.94A5 5 0 0 0 22 7V4h-4zM4 7V6h2v3.7A3 3 0 0 1 4 7zm14 2.7V6h2v1a3 3 0 0 1-2 2.7z" />
  </svg>
);
