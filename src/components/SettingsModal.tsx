import React, { useEffect, useState } from 'react';
import type { GamePrefs } from '../utils/prefs';

interface SettingsModalProps {
  open: boolean;
  prefs: GamePrefs;
  onSave: (next: GamePrefs) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  prefs,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<GamePrefs>(prefs);

  useEffect(() => {
    if (open) setDraft(prefs);
  }, [open, prefs]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-card settings-card"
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
              aria-checked={draft.soundEnabled}
              aria-label="Toggle Sound"
              className={`duo-switch${draft.soundEnabled ? ' switch-on' : ''}`}
              onClick={() =>
                setDraft((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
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
              aria-checked={draft.specialEffects}
              aria-label="Toggle Special Effects"
              className={`duo-switch${draft.specialEffects ? ' switch-on' : ''}`}
              onClick={() =>
                setDraft((prev) => ({ ...prev, specialEffects: !prev.specialEffects }))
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
              aria-checked={draft.moveGuidance}
              aria-label="Toggle Move Guidance"
              className={`duo-switch${draft.moveGuidance ? ' switch-on' : ''}`}
              onClick={() =>
                setDraft((prev) => ({ ...prev, moveGuidance: !prev.moveGuidance }))
              }
            >
              <span className="switch-knob" />
            </button>
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn-secondary modal-btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-play-solid modal-btn"
            onClick={() => {
              onSave(draft);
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
