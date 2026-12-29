import type { EndPhase } from '../components/EndScreen';
import type { StreakStats } from './streaks';

export type EndReason = 'checkmate' | 'resign' | 'draw' | 'timeout' | 'agreement' | 'preview';

export interface EndQuoteContext {
  phase: EndPhase;
  reason: EndReason;
  movesCount: number;
  whiteScore: number;
  blackScore: number;
  streaks: StreakStats;
}

export interface EndQuoteResult {
  kicker?: string;
  quote: string;
}

function pick(list: string[], seed: number): string {
  return list[Math.abs(seed) % list.length];
}

const DEFEAT_RESIGN_QUICK = [
  'Folded before the storm.',
  'Gone in six moves.',
  'Short game, hard lesson.',
];

const DEFEAT_RESIGN_CRUSHED = [
  'The board had no mercy left.',
  'Heavy damage. Smart exit.',
  'Down bad, reset strong.',
];

const DEFEAT_RESIGN_DEFAULT = [
  'Reset your mind. Run it back.',
  'Every sharp player eats a loss.',
  'Save the energy for round two.',
  'Quiet exit. Loud comeback next.',
];

const DEFEAT_STREAK_QUOTES = [
  'One sharp game snaps the skid.',
  'Pressure makes diamonds. Queue up.',
  'Cold run ends on the next move.',
];

const DEFEAT_CHECKMATE_QUICK = [
  'Caught slipping early.',
  'Blink and the king drops.',
  'Fastest lesson on the board.',
];

const DEFEAT_CHECKMATE_CRUSHED = [
  'Total board collapse.',
  'Zero escape squares left.',
  'Picked apart piece by piece.',
];

const DEFEAT_CHECKMATE_DEFAULT = [
  'Boxed in on the final rank.',
  'Good fight. Sharper next time.',
  'They found the killer line.',
  'The king ran out of road.',
];

const VICTORY_QUICK = [
  'Surgical speed.',
  'Barely broke a sweat.',
  'Speedrun checkmate.',
];

const VICTORY_DOMINATION = [
  'Left zero room to breathe.',
  'Pure board control.',
  'Every line went your way.',
];

const VICTORY_STREAK = [
  'Run stays red hot.',
  'Nobody stops this form.',
  'Built for the spotlight.',
];

const VICTORY_DEFAULT = [
  'Clean finish. Own the board.',
  'Cold blood. Sharp endgame.',
  'All squares answer to you.',
  'One crown. Earned clean.',
  'Flawless read to the wire.',
];

const DRAW_QUOTES = [
  'Dead even to the wire.',
  'Two sharp minds. No cracks.',
  'Honors split on sixty-four.',
  'Stalemate. Zero regrets.',
  'Balanced like clockwork.',
];

export function selectEndQuote(ctx: EndQuoteContext): EndQuoteResult {
  const { phase, reason, movesCount, whiteScore, blackScore, streaks } = ctx;
  const scoreDiff = Math.abs(whiteScore - blackScore);
  const totalGames = streaks.totalWins + streaks.totalLosses + streaks.totalDraws;
  const seed = totalGames * 31 + movesCount * 7 + whiteScore + blackScore;

  if (phase === 'defeat') {
    if (reason === 'timeout') {
      return { kicker: 'Time out', quote: 'Flagged at the finish line.' };
    }
    if (reason === 'resign') {
      if (movesCount > 0 && movesCount <= 6) {
        return { kicker: 'You resigned', quote: pick(DEFEAT_RESIGN_QUICK, seed) };
      }
      if (scoreDiff >= 9) {
        return { kicker: 'You resigned', quote: pick(DEFEAT_RESIGN_CRUSHED, seed) };
      }
      if (streaks.currentLoseStreak >= 3) {
        return { kicker: 'You resigned', quote: pick(DEFEAT_STREAK_QUOTES, seed) };
      }
      return { kicker: 'You resigned', quote: pick(DEFEAT_RESIGN_DEFAULT, seed) };
    }

    if (movesCount > 0 && movesCount <= 10) {
      return { kicker: 'Checkmated', quote: pick(DEFEAT_CHECKMATE_QUICK, seed) };
    }
    if (scoreDiff >= 9) {
      return { kicker: 'Checkmated', quote: pick(DEFEAT_CHECKMATE_CRUSHED, seed) };
    }
    if (streaks.currentLoseStreak >= 3) {
      return { kicker: 'Checkmated', quote: pick(DEFEAT_STREAK_QUOTES, seed) };
    }
    return { kicker: 'Checkmated', quote: pick(DEFEAT_CHECKMATE_DEFAULT, seed) };
  }

  if (phase === 'victory') {
    if (reason === 'timeout') {
      return { kicker: 'Time out', quote: 'Their clock broke first.' };
    }
    if (reason === 'resign') {
      return { kicker: 'Other player resigned', quote: pick(VICTORY_DEFAULT, seed) };
    }
    if (reason === 'preview') {
      return { kicker: 'Checkmate', quote: pick(VICTORY_DEFAULT, seed) };
    }
    if (movesCount > 0 && movesCount <= 10) {
      return { kicker: 'Checkmate', quote: pick(VICTORY_QUICK, seed) };
    }
    if (scoreDiff >= 9) {
      return { kicker: 'Checkmate', quote: pick(VICTORY_DOMINATION, seed) };
    }
    if (streaks.currentWinStreak >= 3) {
      return { kicker: 'Checkmate', quote: pick(VICTORY_STREAK, seed) };
    }
    return { kicker: 'Checkmate', quote: pick(VICTORY_DEFAULT, seed) };
  }

  return {
    kicker: reason === 'agreement' ? 'Draw agreed' : reason === 'preview' ? 'Stalemate' : 'Draw',
    quote: pick(DRAW_QUOTES, seed),
  };
}
