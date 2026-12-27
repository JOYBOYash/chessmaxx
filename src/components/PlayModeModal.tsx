import React, { useEffect } from 'react';

interface PlayModeModalProps {
  open: boolean;
  onSelectSolo: () => void;
  onSelectArena: () => void;
  onClose: () => void;
}

export const PlayModeModal: React.FC<PlayModeModalProps> = ({
  open,
  onSelectSolo,
  onSelectArena,
  onClose,
}) => {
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
        className="modal-card play-mode-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="play-mode-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-header">
          <h2 id="play-mode-title" className="modal-title">
            Play
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <svg viewBox="0 0 24 24" className="icon-svg" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </svg>
          </button>
        </div>

        <div className="play-mode-list">
          <button
            type="button"
            data-no-click-sound="true"
            className="play-mode-option option-solo"
            onClick={onSelectSolo}
          >
            <span className="mode-opt-icon">
              <svg viewBox="0 0 24 24" className="mode-opt-svg" fill="currentColor" aria-hidden="true">
                <path d="M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zm0 2.2c-4 0-7.5 2-7.5 4.8v1.2h15V19c0-2.8-3.5-4.8-7.5-4.8z" />
              </svg>
            </span>
            <span className="mode-opt-copy">
              <span className="mode-opt-title">Solo</span>
              <span className="mode-opt-sub">Play both sides</span>
            </span>
          </button>

          <button
            type="button"
            data-no-click-sound="true"
            className="play-mode-option option-arena"
            onClick={onSelectArena}
          >
            <span className="mode-opt-icon">
              <svg viewBox="0 0 24 24" className="mode-opt-svg" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" />
                <polyline points="3 7 12 12 21 7" />
                <line x1="12" y1="22" x2="12" y2="12" />
              </svg>
            </span>
            <span className="mode-opt-copy">
              <span className="mode-opt-title">3D Arena</span>
              <span className="mode-opt-sub">Studio, Anime &amp; Cartoon FX</span>
            </span>
          </button>

          <button
            type="button"
            className="play-mode-option option-vs"
            disabled
          >
            <span className="mode-opt-icon">
              <svg viewBox="0 0 24 24" className="mode-opt-svg" fill="currentColor" aria-hidden="true">
                <path d="M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm7.5-.5a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6zM9 13.5c-3.2 0-6 1.6-6 3.8V19h12v-1.7c0-2.2-2.8-3.8-6-3.8zm7.5.2c-.8 0-1.6.1-2.3.4 1.3.9 2.1 2 2.1 3.3V19H21v-1.5c0-2-2.1-3.8-4.5-3.8z" />
              </svg>
            </span>
            <span className="mode-opt-copy">
              <span className="mode-opt-title">Vs Player</span>
              <span className="mode-opt-sub">Coming soon</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
