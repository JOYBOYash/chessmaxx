import React, { useEffect, useState } from 'react';
import type { GamePrefs } from '../utils/prefs';
import { ActionButton } from './ActionButton';

interface SettingsModalProps {
  open: boolean;
  prefs: GamePrefs;
  onSave: (next: GamePrefs) => void;
  onClearAllData: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  prefs,
  onSave,
  onClearAllData,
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
                <div className="setting-desc">Game and click sounds</div>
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
              <div className="setting-desc">Flashes, sparks, and shake</div>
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
              <div className="setting-desc">Move badges and tips</div>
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

          {/* Move Paths & Arrows Toggle */}
          <div className="setting-row">
            <div className="setting-copy">
              <div className="setting-label">Move Paths</div>
              <div className="setting-desc">Dots, rings, and arrows</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.showPaths}
              aria-label="Toggle Move Paths"
              className={`duo-switch${draft.showPaths ? ' switch-on' : ''}`}
              onClick={() =>
                setDraft((prev) => ({ ...prev, showPaths: !prev.showPaths }))
              }
            >
              <span className="switch-knob" />
            </button>
          </div>

          {/* Danger Zone */}
          <div className="danger-zone-row">
            <div className="setting-copy">
              <div className="setting-label danger-label">Clear All Data</div>
              <div className="setting-desc">Wipes logs, streaks, and settings</div>
            </div>
            <ActionButton
              className="btn-clear-all-danger"
              confirm={{
                title: 'Clear all data?',
                message: 'This wipes logs, streaks, scores, and settings.',
                confirmLabel: 'Clear All',
                variant: 'red',
              }}
              onAction={() => {
                onClearAllData();
                onClose();
              }}
            >
              Clear
            </ActionButton>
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

        <div className="settings-footer-credits">
          <p className="engine-credit">
            Engine:{' '}
            <a
              href="https://stockfishchess.org/"
              target="_blank"
              rel="noreferrer"
            >
              Stockfish 19
            </a>{' '}
            (GPLv3)
          </p>
          <p className="builder-credit">built by joydev</p>
        </div>
      </div>
    </div>
  );
};
