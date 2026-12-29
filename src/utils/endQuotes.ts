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
  'It was over before it began.',
  'Over in an instant.',
  'A swift surrender.',
  'Left the board early.',
];

const DEFEAT_RESIGN_CRUSHED = [
  'You got destroyed and walked away.',
  'Brutal exit. No mercy left.',
  'The board had seen enough.',
];

const DEFEAT_RESIGN_DEFAULT = [
  'Sometimes retreating saves your pride.',
  'Live to fight another board.',
  'A quiet bow to defeat.',
  'Shake it off and go again.',
];

const DEFEAT_STREAK_QUOTES = [
  'The losing streak grows darker.',
  'Can you break the curse?',
  'Rock bottom has a basement.',
  'Still hungry for a comeback?',
];

const DEFEAT_CHECKMATE_QUICK = [
  'It was over in an instant.',
  'Blink and you fell.',
  'A ruthless blitz.',
];

const DEFEAT_CHECKMATE_CRUSHED = [
  'You got destroyed.',
  'Absolute devastation.',
  'Nothing left standing.',
];

const DEFEAT_CHECKMATE_DEFAULT = [
  'Outplayed to the final square.',
  'The king has fallen.',
  'Silence on the battlefield.',
];

const VICTORY_QUICK = [
  'Over in an instant.',
  'Merciless speed.',
  'Not even a warm-up.',
];

const VICTORY_DOMINATION = [
  'Total domination.',
  'You left nothing behind.',
  'Absolute destruction.',
];

const VICTORY_STREAK = [
  'Are you the conqueror?',
  'A new champion is rising.',
  'Unstoppable momentum.',
  'The crown feels right at home.',
];

const VICTORY_DEFAULT = [
  'Are you the conqueror?',
  'A new champion is rising.',
  'Checkmate. Pure cinema.',
  'The board bows to you.',
  'Victory belongs to the bold.',
];

const DRAW_QUOTES = [
  'Neither side blinked.',
  'A war with no winner.',
  'Perfectly balanced.',
  'Two minds, no kings fallen.',
  'Respect the stalemate.',
];

export function selectEndQuote(ctx: EndQuoteContext): EndQuoteResult {
  const { phase, reason, movesCount, whiteScore, blackScore, streaks } = ctx;
  const scoreDiff = Math.abs(whiteScore - blackScore);
  const totalGames = streaks.totalWins + streaks.totalLosses + streaks.totalDraws;
  const seed = totalGames * 31 + movesCount * 7 + whiteScore + blackScore;

  if (phase === 'defeat') {
    if (reason === 'timeout') {
      return { kicker: 'Time out', quote: 'The clock had no mercy.' };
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
      return { kicker: 'Time out', quote: 'Their clock hit zero first.' };
    }
    if (reason === 'resign') {
      return { kicker: 'Opponent resigned', quote: pick(VICTORY_DEFAULT, seed) };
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
