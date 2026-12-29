import React, { useEffect, useMemo, useState } from 'react';
import type { SeasonConfig } from '../config/seasons';
import {
  DEFAULT_FX_CONFIG,
  EFFECT_META,
  resetSingleEffect,
  type FxConfig,
} from '../utils/fxConfig';
import {
  selectEndQuote,
  type EndReason,
} from '../utils/endQuotes';
import type { StreakStats } from '../utils/streaks';
import { EffectControls } from './EffectControls';
import { CrownIcon, SkullIcon, TrophyIcon } from './StatIcons';

export type EndPhase = 'defeat' | 'victory' | 'draw';

export interface BrawlEndSummary {
  score: number;
  captures: number;
  wave: number;
  bestScore: number;
  isNewBest: boolean;
}

export interface PvpEndSummary {
  whiteName: string;
  blackName: string;
  victorName?: string | null;
  timeLabel: string;
  durationLabel?: string;
  movesCount: number;
}

interface EndScreenProps {
  open: boolean;
  phase: EndPhase | null;
  reason?: EndReason;
  movesCount?: number;
  closing?: boolean;
  isPreview?: boolean;
  subtitle?: string;
  brawlSummary?: BrawlEndSummary;
  pvpSummary?: PvpEndSummary;
  hasBoardBackdrop?: boolean;
  rematchLabel?: string;
  rematchDisabled?: boolean;
  onRematch?: () => void;
  onNewGame?: () => void;
  onMenu?: () => void;
  season: SeasonConfig;
  streaks: StreakStats;
  fxConfig?: FxConfig;
  whiteScore: number;
  blackScore: number;
  onUpdateFx?: (next: FxConfig) => void;
  onContinue: () => void;
}

export const EndScreen: React.FC<EndScreenProps> = ({
  open,
  phase,
  reason = 'checkmate',
  movesCount = 0,
  closing = false,
  isPreview = false,
  subtitle = '',
  brawlSummary,
  pvpSummary,
  hasBoardBackdrop = false,
  rematchLabel = 'Rematch',
  rematchDisabled = false,
  onRematch,
  onNewGame,
  onMenu,
  season,
  streaks,
  fxConfig = DEFAULT_FX_CONFIG,
  whiteScore,
  blackScore,
  onUpdateFx,
  onContinue,
}) => {
  const [editorOpen, setEditorOpen] = useState(false);

  useEffect(() => {
    if (open) setEditorOpen(false);
  }, [open, phase]);

  useEffect(() => {
    if (!open || !phase || closing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') setEditorOpen(false);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (editorOpen) setEditorOpen(false);
        else onContinue();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, phase, closing, editorOpen, onContinue]);

  const endCfg = phase ? fxConfig.ends[phase] : null;
  const isDefeat = phase === 'defeat';
  const isVictory = phase === 'victory';
  const fallbackTitle = isDefeat
    ? season.endCopy.defeat
    : isVictory
      ? season.endCopy.victory
      : season.endCopy.draw;
  const titleText = endCfg ? endCfg.label.trim() || fallbackTitle : fallbackTitle;

  const quoteData = useMemo(() => {
    if (!open || !phase) return null;
    const q = selectEndQuote({
      phase,
      reason,
      movesCount,
      whiteScore,
      blackScore,
      streaks,
    });
    return {
      kicker: subtitle && subtitle !== 'Preview' && !subtitle.startsWith('Preview')
        ? subtitle
        : q.kicker,
      quote: q.quote,
    };
    // Lock quote while this end screen remains open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, phase, reason, movesCount]);

  const victorySparks = useMemo(() => {
    if (phase !== 'victory' || !endCfg) return [];
    const palette = season.fx.victory;
    const count = Math.max(0, Math.round(endCfg.sparkCount));
    return Array.from({ length: count }, (_, i) => {
      const seed = (i * 83 + 17) % 1000;
      const left = 4 + ((i * 29 + (seed % 11)) % 92);
      const size = (7 + (seed % 10)) * endCfg.sparkSizeScale;
      const delay = (seed % 1400) / 1000;
      const dur = 2.0 + (seed % 1600) / 1000;
      const drift = (seed % 120) - 60;
      const rot = (seed % 360) - 180;
      return {
        id: i,
        color: palette[i % palette.length],
        left: `${left}vw`,
        size: `${size}px`,
        delay: `${delay}s`,
        dur: `${dur}s`,
        drift: `${drift}px`,
        rot: `${rot}deg`,
        isCircle: i % 3 === 0,
      };
    });
  }, [phase, endCfg, season.fx.victory]);

  const endStreakTarget = isDefeat
    ? Math.max(1, streaks.currentLoseStreak)
    : isVictory
      ? Math.max(1, streaks.currentWinStreak)
      : streaks.bestWinStreak;
  const [rollActive, setRollActive] = useState(false);

  useEffect(() => {
    if (!open || isPreview || brawlSummary || pvpSummary || phase === 'draw') {
      setRollActive(false);
      return;
    }
    const t = window.setTimeout(() => setRollActive(true), 460);
    return () => window.clearTimeout(t);
  }, [open, phase, isPreview, brawlSummary, pvpSummary, endStreakTarget]);

  if (!open || !phase || !endCfg) return null;

  return (
    <div
      key={`end-${phase}`}
      className={`end-screen end-${phase}${hasBoardBackdrop ? ' end-has-board' : ''}${closing ? ' end-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={titleText}
      style={{
        ['--end-defeat-accent' as string]: season.fx.defeatAccent,
        ['--end-defeat-deep' as string]: season.fx.defeatDeep,
        ['--end-draw-accent' as string]: season.fx.drawAccent,
        ['--end-title-scale' as string]: String(endCfg.titleScale),
        ['--end-drip-scale' as string]: String(endCfg.bloodDripLengthScale),
        ['--end-rays-opacity' as string]: String(endCfg.raysOpacity),
        ['--end-transition-ms' as string]: `${endCfg.transitionMs}ms`,
      }}
    >
      {/* Compact hamburger button on preview (top-right, unobstructed) */}
      {isPreview && onUpdateFx && (
        <>
          <button
            type="button"
            className="end-hamburger-btn"
            onClick={() => setEditorOpen((v) => !v)}
            aria-label={editorOpen ? 'Hide controls' : 'Edit effect'}
            title={editorOpen ? 'Hide controls' : 'Edit effect'}
          >
            {editorOpen ? (
              <svg viewBox="0 0 24 24" className="icon-svg" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="icon-svg" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            )}
          </button>

          {editorOpen && (
            <div className="end-editor-popover" aria-label={`Customize ${EFFECT_META[phase].name}`}>
              <div className="end-editor-head">
                <span className="end-editor-title">Edit {EFFECT_META[phase].name}</span>
              </div>
              <div className="end-editor-scroll">
                <EffectControls
                  effectKey={phase}
                  config={fxConfig}
                  onChange={onUpdateFx}
                  onResetEffect={(k) => onUpdateFx(resetSingleEffect(fxConfig, k))}
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* Dramatic backdrop FX */}
      {isDefeat && (
        <>
          <div className="end-blood-vignette" aria-hidden="true" />
          <div className="end-blood-pool" aria-hidden="true" />
        </>
      )}

      {isVictory && (
        <>
          <div className="end-victory-dots" aria-hidden="true" />
          <div className="end-victory-rings" aria-hidden="true">
            <span className="end-v-ring end-v-ring-inner" />
            <span className="end-v-ring end-v-ring-outer" />
          </div>
          <div className="end-victory-glow" aria-hidden="true" />
          <div className="end-particles-layer" aria-hidden="true">
            {victorySparks.map((s) => (
              <span
                key={s.id}
                className="end-gold-mote"
                style={{
                  left: s.left,
                  width: s.size,
                  height: s.size,
                  animationDelay: s.delay,
                  animationDuration: s.dur,
                  ['--drift' as string]: s.drift,
                }}
              />
            ))}
          </div>
        </>
      )}

      {!isDefeat && !isVictory && <div className="end-draw-glow" aria-hidden="true" />}

      {/* Pure cinematic center stage */}
      <div className="end-center">
        {!brawlSummary && (
          <div className="end-scores-top" aria-label={`White ${whiteScore}, Black ${blackScore}`}>
            <span className="end-score-chip end-chip-white">
              <span className="end-dot end-dot-white" />
              {pvpSummary ? `${pvpSummary.whiteName} ` : ''}×{whiteScore}
            </span>
            <span className="end-score-chip end-chip-black">
              <span className="end-dot end-dot-black" />
              {pvpSummary ? `${pvpSummary.blackName} ` : ''}×{blackScore}
            </span>
          </div>
        )}

        <div className={`end-title-wrap end-title-wrap-${phase}`}>
          {isDefeat ? (
            <h2 className="defeat-word-row" aria-label={titleText}>
              {titleText}
            </h2>
          ) : isVictory ? (
            <div className="end-victory-crest">
              <div className="end-victory-crown-badge" aria-hidden="true">
                <CrownIcon className="end-victory-crown-svg" />
              </div>
              <h2 className="end-title end-title-victory">{titleText}</h2>
              <span className="end-victory-flare" aria-hidden="true" />
            </div>
          ) : (
            <h2 className={`end-title end-title-${phase}`}>{titleText}</h2>
          )}
        </div>

        <div className={`end-quote-block end-quote-${phase}`}>
          {quoteData?.kicker && (
            <span className="end-kicker">{quoteData.kicker}</span>
          )}
          <p className="end-quote">{quoteData?.quote}</p>
        </div>

        {brawlSummary && (
          <div className="end-brawl-metrics-wrap">
            {brawlSummary.isNewBest && (
              <span className="end-new-best-pill">New Best</span>
            )}
            <div className="end-brawl-stats-bar" aria-label="Brawl run stats">
              <div className="end-brawl-stat">
                <span className="end-brawl-val val-score">{brawlSummary.score}</span>
                <span className="end-brawl-lbl">Score</span>
              </div>
              <span className="end-brawl-sep" aria-hidden="true" />
              <div className="end-brawl-stat">
                <span className="end-brawl-val">{brawlSummary.captures}</span>
                <span className="end-brawl-lbl">KO</span>
              </div>
              <span className="end-brawl-sep" aria-hidden="true" />
              <div className="end-brawl-stat">
                <span className="end-brawl-val">{brawlSummary.wave}</span>
                <span className="end-brawl-lbl">Wave</span>
              </div>
              <span className="end-brawl-sep" aria-hidden="true" />
              <div className="end-brawl-stat">
                <span className="end-brawl-val val-best">
                  <TrophyIcon className="end-brawl-trophy" />
                  {brawlSummary.bestScore}
                </span>
                <span className="end-brawl-lbl">Best</span>
              </div>
            </div>
          </div>
        )}

        {pvpSummary && (
          <div className="end-brawl-metrics-wrap">
            <div className="end-brawl-stats-bar" aria-label="Match stats">
              <div className="end-brawl-stat">
                <span className="end-brawl-val end-victor-val">
                  {pvpSummary.victorName ? (
                    <>
                      <CrownIcon className="end-brawl-trophy" />
                      {pvpSummary.victorName}
                    </>
                  ) : (
                    'Draw'
                  )}
                </span>
                <span className="end-brawl-lbl">Victor</span>
              </div>
              <span className="end-brawl-sep" aria-hidden="true" />
              <div className="end-brawl-stat">
                <span className="end-brawl-val">{pvpSummary.movesCount}</span>
                <span className="end-brawl-lbl">Moves</span>
              </div>
              <span className="end-brawl-sep" aria-hidden="true" />
              <div className="end-brawl-stat">
                <span className="end-brawl-val">{pvpSummary.durationLabel ?? pvpSummary.timeLabel}</span>
                <span className="end-brawl-lbl">Time</span>
              </div>
            </div>
          </div>
        )}

        {pvpSummary && (onRematch || onNewGame || onMenu) ? (
          <div className="end-pvp-actions">
            {onRematch && (
              <button
                type="button"
                className={`end-continue-btn end-continue-${phase} end-pvp-rematch-btn`}
                onClick={onRematch}
                disabled={rematchDisabled}
              >
                <svg viewBox="0 0 24 24" className="end-btn-svg" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <polyline points="21 3 21 9 15 9" />
                </svg>
                <span>{rematchLabel}</span>
              </button>
            )}
            <div className="end-pvp-sub-actions">
              {onNewGame && (
                <button
                  type="button"
                  className={`end-pvp-sec-btn end-sec-${phase}`}
                  onClick={onNewGame}
                >
                  <svg viewBox="0 0 24 24" className="end-btn-svg" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  <span>New Game</span>
                </button>
              )}
              {onMenu && (
                <button
                  type="button"
                  className={`end-pvp-sec-btn end-sec-${phase}`}
                  onClick={onMenu}
                >
                  <svg viewBox="0 0 24 24" className="end-btn-svg" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 10.5L12 3l9 7.5" />
                    <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
                  </svg>
                  <span>Menu</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            className={`end-continue-btn end-continue-${phase}`}
            onClick={onContinue}
          >
            {isPreview ? 'Close Preview' : 'Continue'}
          </button>
        )}

        {/* Hide main Win/Loss streak & record pills in Brawl and PvP modes */}
        {!brawlSummary && !pvpSummary && (
          <div className="end-bottom-metrics" aria-label="Match streak and record">
            {isDefeat ? (
              <div className={`end-streak-pill streak-loss${rollActive ? ' pill-rolled' : ''}`} aria-label={`Loss streak ${endStreakTarget}`}>
                <SkullIcon className="end-pill-icon" />
                <span className="end-streak-roll-slot">
                  {rollActive && !isPreview ? (
                    <span className="end-streak-roll-pair">
                      <span className="end-streak-value end-roll-old" aria-hidden="true">{Math.max(0, endStreakTarget - 1)}</span>
                      <span className="end-streak-value end-roll-new">{endStreakTarget}</span>
                    </span>
                  ) : (
                    <span className="end-streak-value">{endStreakTarget}</span>
                  )}
                </span>
              </div>
            ) : isVictory ? (
              <div className={`end-streak-pill streak-win${rollActive ? ' pill-rolled' : ''}`} aria-label={`Win streak ${endStreakTarget}`}>
                <CrownIcon className="end-pill-icon" />
                <span className="end-streak-roll-slot">
                  {rollActive && !isPreview ? (
                    <span className="end-streak-roll-pair">
                      <span className="end-streak-value end-roll-old" aria-hidden="true">{Math.max(0, endStreakTarget - 1)}</span>
                      <span className="end-streak-value end-roll-new">{endStreakTarget}</span>
                    </span>
                  ) : (
                    <span className="end-streak-value">{endStreakTarget}</span>
                  )}
                </span>
              </div>
            ) : (
              <div className="end-streak-pill streak-draw" aria-label={`Best streak ${streaks.bestWinStreak}`}>
                <TrophyIcon className="end-pill-icon" />
                <span className="end-streak-value">{streaks.bestWinStreak}</span>
              </div>
            )}

            <div
              className="end-record-pill"
              aria-label={`Wins ${streaks.totalWins}, Losses ${streaks.totalLosses}, Best ${streaks.bestWinStreak}`}
            >
              <span className="end-rec-item rec-crown">
                <CrownIcon className="end-rec-icon" />
                <span>{streaks.totalWins}</span>
              </span>
              <span className="end-rec-item rec-skull">
                <SkullIcon className="end-rec-icon" />
                <span>{streaks.totalLosses}</span>
              </span>
              {streaks.bestWinStreak > 0 && (
                <span className="end-rec-item rec-trophy">
                  <TrophyIcon className="end-rec-icon" />
                  <span>{streaks.bestWinStreak}</span>
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
