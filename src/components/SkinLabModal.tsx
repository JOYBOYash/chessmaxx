import React, { useEffect } from 'react';
import {
  EFFECT_META,
  END_EFFECT_KEYS,
  MOVE_EFFECT_KEYS,
  isEndEffectKey,
  resetSingleEffect,
  type EffectKey,
  type EndEffectKey,
  type FxConfig,
  type MoveEffectKey,
} from '../utils/fxConfig';
import {
  PIECE_SETS,
  THEMES,
  type PieceSetId,
  type ThemeId,
} from '../config/skins';
import { ActionButton } from './ActionButton';
import { ChessPiece } from './ChessPiece';
import { EffectActionIcons, EffectControls } from './EffectControls';

export type SkinLabTab = 'effects' | 'themes' | 'sets';

interface SkinLabModalProps {
  open: boolean;
  activeTab: SkinLabTab;
  selectedEffect: EffectKey;
  draftConfig: FxConfig;
  draftThemeId: ThemeId;
  draftPieceSetId: PieceSetId;
  isDirty: boolean;
  onTabChange: (tab: SkinLabTab) => void;
  onSelectEffect: (key: EffectKey) => void;
  onDraftChange: (next: FxConfig) => void;
  onSelectTheme: (themeId: ThemeId) => void;
  onSelectPieceSet: (pieceSetId: PieceSetId) => void;
  onPreviewMove: (key: MoveEffectKey) => void;
  onPreviewEnd: (key: EndEffectKey) => void;
  onSave: () => void;
  onCancel: () => void;
}

export const SkinLabModal: React.FC<SkinLabModalProps> = ({
  open,
  activeTab,
  selectedEffect,
  draftConfig,
  draftThemeId,
  draftPieceSetId,
  isDirty,
  onTabChange,
  onSelectEffect,
  onDraftChange,
  onSelectTheme,
  onSelectPieceSet,
  onPreviewMove,
  onPreviewEnd,
  onSave,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const handlePreview = (key: EffectKey) => {
    if (isEndEffectKey(key)) onPreviewEnd(key);
    else onPreviewMove(key);
  };

  return (
    <div className="modal-backdrop" onClick={isDirty ? undefined : onCancel} role="presentation">
      <div
        className="modal-card skinlab-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="skinlab-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-header">
          <div className="skinlab-title-row">
            <h2 id="skinlab-title" className="modal-title">
              Skin Lab
            </h2>
            {isDirty && <span className="skinlab-unsaved-pill">Unsaved</span>}
          </div>
          <ActionButton
            className="modal-close-btn"
            aria-label="Close Skin Lab"
            confirm={
              isDirty
                ? {
                    title: 'Drop changes?',
                    message: 'Your edits are not saved.',
                    confirmLabel: 'Drop',
                    variant: 'red',
                  }
                : undefined
            }
            onAction={onCancel}
          >
            <svg viewBox="0 0 24 24" className="icon-svg" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </svg>
          </ActionButton>
        </div>

        {/* Clean 3-tab switcher */}
        <div className="skinlab-tabs" role="tablist" aria-label="Skin Lab sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'effects'}
            className={`settings-tab-btn${activeTab === 'effects' ? ' tab-active' : ''}`}
            onClick={() => onTabChange('effects')}
          >
            Effects
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'themes'}
            className={`settings-tab-btn${activeTab === 'themes' ? ' tab-active' : ''}`}
            onClick={() => onTabChange('themes')}
          >
            Themes
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sets'}
            className={`settings-tab-btn${activeTab === 'sets' ? ' tab-active' : ''}`}
            onClick={() => onTabChange('sets')}
          >
            Sets
          </button>
        </div>

        {activeTab === 'effects' && (
          <div className="skinlab-effects-wrap">
            {/* Fixed selector + icon toolbar (ALWAYS visible, never lost at bottom of scroll!) */}
            <div className="fx-selector-group">
              <div className="fx-chip-row">
                {MOVE_EFFECT_KEYS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`fx-select-chip${selectedEffect === k ? ' fx-chip-active' : ''}`}
                    onClick={() => onSelectEffect(k)}
                  >
                    {EFFECT_META[k].name}
                  </button>
                ))}
                {END_EFFECT_KEYS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`fx-select-chip${selectedEffect === k ? ' fx-chip-active' : ''}`}
                    onClick={() => onSelectEffect(k)}
                  >
                    {EFFECT_META[k].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="fx-pinned-toolbar">
              <span className="fx-pinned-name">{EFFECT_META[selectedEffect].name}</span>
              <EffectActionIcons
                effectKey={selectedEffect}
                onResetEffect={(k) => onDraftChange(resetSingleEffect(draftConfig, k))}
                onPreview={handlePreview}
              />
            </div>

            <div className="settings-effects-body">
              <EffectControls
                effectKey={selectedEffect}
                config={draftConfig}
                onChange={onDraftChange}
                onResetEffect={(k) => onDraftChange(resetSingleEffect(draftConfig, k))}
                onPreview={handlePreview}
                hideToolbar
              />
            </div>
          </div>
        )}

        {activeTab === 'themes' && (
          <div className="skinlab-showcase">
            <div className="skinlab-picker-list" role="radiogroup" aria-label="Board themes">
              {THEMES.map((theme) => {
                const isSelected = draftThemeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`skinlab-option-card${isSelected ? ' option-selected' : ''}`}
                    onClick={() => onSelectTheme(theme.id)}
                  >
                    <div
                      className="mini-board-swatch"
                      aria-hidden="true"
                      style={{ boxShadow: `0 4px 0 ${theme.lipColor}` }}
                    >
                      <span style={{ backgroundColor: theme.swatch[0] }} />
                      <span style={{ backgroundColor: theme.swatch[1] }} />
                      <span style={{ backgroundColor: theme.swatch[2] }} />
                      <span style={{ backgroundColor: theme.swatch[3] }} />
                    </div>
                    <span className="skinlab-option-name">{theme.name}</span>
                    {isSelected && <span className="skinlab-option-pill">Active</span>}
                  </button>
                );
              })}
            </div>
            <p className="skinlab-soon-note">More themes soon.</p>
          </div>
        )}

        {activeTab === 'sets' && (
          <div className="skinlab-showcase">
            <div className="skinlab-picker-list" role="radiogroup" aria-label="Piece sets">
              {PIECE_SETS.map((setMeta) => {
                const isSelected = draftPieceSetId === setMeta.id;
                return (
                  <button
                    key={setMeta.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`skinlab-option-card skinlab-option-card-set${isSelected ? ' option-selected' : ''}`}
                    onClick={() => onSelectPieceSet(setMeta.id)}
                  >
                    <div className="mini-set-preview" aria-hidden="true">
                      <ChessPiece type="k" color="w" pieceSet={setMeta.id} className="mini-set-piece" />
                      <ChessPiece type="q" color="b" pieceSet={setMeta.id} className="mini-set-piece" />
                      <ChessPiece type="n" color="w" pieceSet={setMeta.id} className="mini-set-piece" />
                      <ChessPiece type="r" color="b" pieceSet={setMeta.id} className="mini-set-piece" />
                    </div>
                    <div className="skinlab-option-row">
                      <span className="skinlab-option-name">{setMeta.name}</span>
                      {isSelected && <span className="skinlab-option-pill">Active</span>}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="skinlab-soon-note">More sets soon.</p>
          </div>
        )}

        <div className="modal-actions">
          <ActionButton
            className="btn-secondary modal-btn"
            confirm={
              isDirty
                ? {
                    title: 'Drop changes?',
                    message: 'Your edits are not saved.',
                    confirmLabel: 'Drop',
                    variant: 'red',
                  }
                : undefined
            }
            onAction={onCancel}
          >
            Cancel
          </ActionButton>
          <button
            type="button"
            className="btn-play-solid modal-btn"
            onClick={onSave}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};
