import React from 'react';
import {
  EFFECT_META,
  isEndEffectKey,
  type EffectKey,
  type EndEffectConfig,
  type FxConfig,
  type MoveEffectConfig,
} from '../utils/fxConfig';
import { ActionButton } from './ActionButton';

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}) => (
  <label className="fx-slider-row">
    <div className="fx-slider-top">
      <span className="fx-slider-label">{label}</span>
      <span className="fx-slider-val">{display}</span>
    </div>
    <input
      type="range"
      className="fx-slider-input"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
    />
  </label>
);

export const EffectActionIcons: React.FC<{
  effectKey: EffectKey;
  onResetEffect: (key: EffectKey) => void;
  onPreview?: (key: EffectKey) => void;
}> = ({ effectKey, onResetEffect, onPreview }) => {
  const meta = EFFECT_META[effectKey];
  return (
    <div className="fx-toolbar-icons">
      <ActionButton
        className="fx-icon-btn fx-icon-reset"
        aria-label={`Reset ${meta.name}`}
        title={`Reset ${meta.name}`}
        confirm={{
          title: `Reset ${meta.name}?`,
          message: 'Back to default look.',
          confirmLabel: 'Reset',
          variant: 'red',
        }}
        onAction={() => onResetEffect(effectKey)}
      >
        <svg viewBox="0 0 24 24" className="fx-btn-svg" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
      </ActionButton>
      {onPreview && (
        <button
          type="button"
          className="fx-icon-btn fx-icon-preview"
          aria-label={`Preview ${meta.name}`}
          title={`Preview ${meta.name}`}
          onClick={() => onPreview(effectKey)}
        >
          <svg viewBox="0 0 24 24" className="fx-btn-svg" fill="currentColor" aria-hidden="true">
            <path d="M7.5 5.2v13.6c0 1.1 1.2 1.8 2.1 1.2l10.2-6.8c.8-.5.8-1.8 0-2.4L9.6 4c-.9-.6-2.1 0-2.1 1.2z" />
          </svg>
        </button>
      )}
    </div>
  );
};

interface EffectControlsProps {
  effectKey: EffectKey;
  config: FxConfig;
  onChange: (next: FxConfig) => void;
  onResetEffect: (key: EffectKey) => void;
  onPreview?: (key: EffectKey) => void;
  hideToolbar?: boolean;
}

export const EffectControls: React.FC<EffectControlsProps> = ({
  effectKey,
  config,
  onChange,
  onResetEffect,
  onPreview,
  hideToolbar = false,
}) => {
  const meta = EFFECT_META[effectKey];

  const updateMove = <K extends keyof MoveEffectConfig>(
    field: K,
    value: MoveEffectConfig[K],
  ) => {
    if (isEndEffectKey(effectKey)) return;
    onChange({
      ...config,
      moves: {
        ...config.moves,
        [effectKey]: {
          ...config.moves[effectKey],
          [field]: value,
        },
      },
    });
  };

  const updateEnd = <K extends keyof EndEffectConfig>(
    field: K,
    value: EndEffectConfig[K],
  ) => {
    if (!isEndEffectKey(effectKey)) return;
    onChange({
      ...config,
      ends: {
        ...config.ends,
        [effectKey]: {
          ...config.ends[effectKey],
          [field]: value,
        },
      },
    });
  };

  if (isEndEffectKey(effectKey)) {
    const endCfg = config.ends[effectKey];
    return (
      <div className="fx-controls-stack">
        {!hideToolbar && (
          <div className="fx-inline-head">
            <span className="fx-inline-title">{meta.name}</span>
            <EffectActionIcons
              effectKey={effectKey}
              onResetEffect={onResetEffect}
              onPreview={onPreview}
            />
          </div>
        )}

        <label className="fx-text-field">
          <span className="fx-slider-label">Text</span>
          <input
            type="text"
            className="fx-text-input"
            value={endCfg.label}
            maxLength={24}
            placeholder={meta.name.toUpperCase()}
            onChange={(e) => updateEnd('label', e.target.value)}
          />
        </label>

        <SliderRow
          label="Size"
          value={endCfg.titleScale}
          min={0.5}
          max={1.6}
          step={0.05}
          display={`${endCfg.titleScale.toFixed(2)}x`}
          onChange={(v) => updateEnd('titleScale', v)}
        />

        {effectKey === 'victory' && (
          <>
            <SliderRow
              label="Rays"
              value={endCfg.raysOpacity}
              min={0}
              max={2.0}
              step={0.05}
              display={`${Math.round(endCfg.raysOpacity * 100)}%`}
              onChange={(v) => updateEnd('raysOpacity', v)}
            />
            <SliderRow
              label="Sparks"
              value={endCfg.sparkCount}
              min={0}
              max={80}
              step={2}
              display={`${endCfg.sparkCount}`}
              onChange={(v) => updateEnd('sparkCount', Math.round(v))}
            />
            <SliderRow
              label="Spark Size"
              value={endCfg.sparkSizeScale}
              min={0.5}
              max={2.2}
              step={0.05}
              display={`${endCfg.sparkSizeScale.toFixed(2)}x`}
              onChange={(v) => updateEnd('sparkSizeScale', v)}
            />
          </>
        )}

        <SliderRow
          label="Fade"
          value={endCfg.transitionMs}
          min={150}
          max={1200}
          step={30}
          display={`${endCfg.transitionMs}ms`}
          onChange={(v) => updateEnd('transitionMs', Math.round(v))}
        />
      </div>
    );
  }

  const moveCfg = config.moves[effectKey];
  return (
    <div className="fx-controls-stack">
      {!hideToolbar && (
        <div className="fx-inline-head">
          <span className="fx-inline-title">{meta.name}</span>
          <EffectActionIcons
            effectKey={effectKey}
            onResetEffect={onResetEffect}
            onPreview={onPreview}
          />
        </div>
      )}

      <label className="fx-text-field">
        <span className="fx-slider-label">Text</span>
        <input
          type="text"
          className="fx-text-input"
          value={moveCfg.label}
          maxLength={24}
          placeholder={meta.name.toUpperCase()}
          onChange={(e) => updateMove('label', e.target.value)}
        />
      </label>

      <SliderRow
        label="Size"
        value={moveCfg.stampScale}
        min={0.5}
        max={1.8}
        step={0.05}
        display={`${moveCfg.stampScale.toFixed(2)}x`}
        onChange={(v) => updateMove('stampScale', v)}
      />

      <SliderRow
        label="Height"
        value={moveCfg.stampTopPercent}
        min={6}
        max={60}
        step={1}
        display={`${moveCfg.stampTopPercent}%`}
        onChange={(v) => updateMove('stampTopPercent', Math.round(v))}
      />

      <SliderRow
        label="Glow"
        value={moveCfg.washIntensity}
        min={0}
        max={1.5}
        step={0.05}
        display={`${Math.round(moveCfg.washIntensity * 100)}%`}
        onChange={(v) => updateMove('washIntensity', v)}
      />

      <SliderRow
        label="Speed"
        value={moveCfg.durationScale}
        min={0.5}
        max={2.0}
        step={0.05}
        display={`${moveCfg.durationScale.toFixed(2)}x`}
        onChange={(v) => updateMove('durationScale', v)}
      />

      <SliderRow
        label="Shake"
        value={moveCfg.shakeScale}
        min={0}
        max={2.5}
        step={0.1}
        display={`${moveCfg.shakeScale.toFixed(1)}x`}
        onChange={(v) => updateMove('shakeScale', v)}
      />

      {meta.hasSparks && (
        <>
          <SliderRow
            label="Sparks"
            value={moveCfg.sparkCount}
            min={0}
            max={80}
            step={2}
            display={`${moveCfg.sparkCount}`}
            onChange={(v) => updateMove('sparkCount', Math.round(v))}
          />
          <SliderRow
            label="Spark Size"
            value={moveCfg.sparkSizeScale}
            min={0.5}
            max={2.5}
            step={0.05}
            display={`${moveCfg.sparkSizeScale.toFixed(2)}x`}
            onChange={(v) => updateMove('sparkSizeScale', v)}
          />
        </>
      )}
    </div>
  );
};
