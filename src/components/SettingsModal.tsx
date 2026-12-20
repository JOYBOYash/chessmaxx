import React, { useEffect, useState } from 'react';
import type { GamePrefs } from '../utils/prefs';
import {
  EFFECT_META,
  END_EFFECT_KEYS,
  MOVE_EFFECT_KEYS,
  cloneFxConfig,
  isEndEffectKey,
  resetSingleEffect,
  type EffectKey,
  type EndEffectKey,
  type FxConfig,
  type MoveEffectKey,
} from '../utils/fxConfig';
import { EffectControls } from './EffectControls';

interface SettingsModalProps {
  open: boolean;
  prefs: GamePrefs;
  fxConfig: FxConfig;
  initialTab?: 'general' | 'effects';
  initialEffect?: EffectKey;
  onSave: (nextPrefs: GamePrefs, nextFx: FxConfig) => void;
  onPreviewMove: (key: MoveEffectKey, draftFx: FxConfig) => void;
  onPreviewEnd: (key: EndEffectKey, draftFx: FxConfig) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  prefs,
  fxConfig,
  initialTab = 'general',
  initialEffect = 'best',
  onSave,
  onPreviewMove,
  onPreviewEnd,
  onClose,
}) => {
  const [tab, setTab] = useState<'general' | 'effects'>(initialTab);
  const [selectedEffect, setSelectedEffect] = useState<EffectKey>(initialEffect);
  const [draftPrefs, setDraftPrefs] = useState<GamePrefs>(prefs);
  const [draftFx, setDraftFx] = useState<FxConfig>(() => cloneFxConfig(fxConfig));

  useEffect(() => {
    if (open) {
      setDraftPrefs(prefs);
      setDraftFx(cloneFxConfig(fxConfig));
      setTab(initialTab);
      setSelectedEffect(initialEffect);
    }
  }, [open, prefs, fxConfig, initialTab, initialEffect]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handlePreview = (key: EffectKey) => {
    if (isEndEffectKey(key)) {
      // Save current draft seamlessly when jumping into full-screen end preview
      onSave(draftPrefs, draftFx);
      onPreviewEnd(key, draftFx);
    } else {
      onPreviewMove(key, draftFx);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className={`modal-card settings-card${tab === 'effects' ? ' settings-card-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-header">
          <h2 id="settings-title" className="modal-title">
            Settings
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            <svg viewBox="0 0 24 24" className="icon-svg" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </svg>
          </button>
        </div>

        {/* Clean 2-tab switcher */}
        <div className="settings-tabs" role="tablist" aria-label="Settings tabs">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'general'}
            className={`settings-tab-btn${tab === 'general' ? ' tab-active' : ''}`}
            onClick={() => setTab('general')}
          >
            General
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'effects'}
            className={`settings-tab-btn${tab === 'effects' ? ' tab-active' : ''}`}
            onClick={() => setTab('effects')}
          >
            Effects
          </button>
        </div>

        {tab === 'general' ? (
          <div className="settings-list">
            {/* Sound Toggle */}
            <div className="setting-row">
              <div className="setting-copy">
                <div className="setting-label">Sound</div>
                <div className="setting-desc">
                  Move, capture, check and grade audio effects
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draftPrefs.soundEnabled}
                aria-label="Toggle Sound"
                className={`duo-switch${draftPrefs.soundEnabled ? ' switch-on' : ''}`}
                onClick={() =>
                  setDraftPrefs((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
                }
              >
                <span className="switch-knob" />
              </button>
            </div>

            {/* Special Effects Toggle */}
            <div className="setting-row">
              <div className="setting-copy">
                <div className="setting-label">Special Effects</div>
                <div className="setting-desc">
                  Screen flashes, sparks, stamps, shake and confetti
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draftPrefs.specialEffects}
                aria-label="Toggle Special Effects"
                className={`duo-switch${draftPrefs.specialEffects ? ' switch-on' : ''}`}
                onClick={() =>
                  setDraftPrefs((prev) => ({ ...prev, specialEffects: !prev.specialEffects }))
                }
              >
                <span className="switch-knob" />
              </button>
            </div>

            {/* Move Guidance Toggle */}
            <div className="setting-row">
              <div className="setting-copy">
                <div className="setting-label">Move Guidance</div>
                <div className="setting-desc">
                  Best/blunder badges, move banner and eval pips
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draftPrefs.moveGuidance}
                aria-label="Toggle Move Guidance"
                className={`duo-switch${draftPrefs.moveGuidance ? ' switch-on' : ''}`}
                onClick={() =>
                  setDraftPrefs((prev) => ({ ...prev, moveGuidance: !prev.moveGuidance }))
                }
              >
                <span className="switch-knob" />
              </button>
            </div>
          </div>
        ) : (
          <div className="settings-effects-body">
            <div className="fx-selector-group">
              <div className="fx-selector-label">Move Effects</div>
              <div className="fx-chip-row">
                {MOVE_EFFECT_KEYS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`fx-select-chip${selectedEffect === k ? ' fx-chip-active' : ''}`}
                    onClick={() => setSelectedEffect(k)}
                  >
                    {EFFECT_META[k].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="fx-selector-group">
              <div className="fx-selector-label">End Screens</div>
              <div className="fx-chip-row">
                {END_EFFECT_KEYS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`fx-select-chip${selectedEffect === k ? ' fx-chip-active' : ''}`}
                    onClick={() => setSelectedEffect(k)}
                  >
                    {EFFECT_META[k].name}
                  </button>
                ))}
              </div>
            </div>

            <EffectControls
              effectKey={selectedEffect}
              config={draftFx}
              onChange={setDraftFx}
              onResetEffect={(k) => setDraftFx((prev) => resetSingleEffect(prev, k))}
              onPreview={handlePreview}
              previewLabel={
                isEndEffectKey(selectedEffect) ? 'Preview Screen' : 'Preview Effect'
              }
            />
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn-secondary modal-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-play-solid modal-btn"
            onClick={() => {
              onSave(draftPrefs, draftFx);
              onClose();
            }}
          >
            Save
          </button>
        </div>

        <p className="engine-credit">
          Powered by{' '}
          <a
            href="https://stockfishchess.org/"
            target="_blank"
            rel="noreferrer"
          >
            Stockfish 19
          </a>{' '}
          (GPLv3) via isolated Web Worker
        </p>
      </div>
    </div>
  );
};
