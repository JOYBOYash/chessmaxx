import React from 'react';
import { ActionButton } from './ActionButton';
import {
  EFFECT_META,
  isEndEffectKey,
  type EffectKey,
  type EndEffectConfig,
  type FxConfig,
  type MoveEffectConfig,
} from '../utils/fxConfig';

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

interface EffectControlsProps {
  effectKey: EffectKey;
  config: FxConfig;
  onChange: (next: FxConfig) => void;
  onResetEffect: (key: EffectKey) => void;
  onPreview?: (key: EffectKey) => void;
  previewLabel?: string;
}

export const EffectControls: React.FC<EffectControlsProps> = ({
  effectKey,
  config,
  onChange,
  onResetEffect,
  onPreview,
  previewLabel = 'Preview',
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
          label="Title Scale"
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
              label="Rays Intensity"
              value={endCfg.raysOpacity}
              min={0}
              max={2.0}
              step={0.05}
              display={`${Math.round(endCfg.raysOpacity * 100)}%`}
              onChange={(v) => updateEnd('raysOpacity', v)}
            />
            <SliderRow
              label="Spark Count"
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
          label="Fade Transition"
          value={endCfg.transitionMs}
          min={150}
          max={1200}
          step={30}
          display={`${endCfg.transitionMs}ms`}
          onChange={(v) => updateEnd('transitionMs', Math.round(v))}
        />

        <div className="fx-inline-actions">
          <ActionButton
            className="btn-secondary fx-small-btn"
            confirm={{
              title: `Reset ${meta.name}?`,
              message: 'Restore default text and animation settings for this effect?',
              confirmLabel: 'Reset',
              variant: 'red',
            }}
            onAction={() => onResetEffect(effectKey)}
          >
            Reset {meta.name}
          </ActionButton>
          {onPreview && (
            <button
              type="button"
              className={`fx-prev-btn ${meta.colorClass} fx-small-btn`}
              onClick={() => onPreview(effectKey)}
            >
              {previewLabel}
            </button>
          )}
        </div>
      </div>
    );
  }

  const moveCfg = config.moves[effectKey];
  return (
    <div className="fx-controls-stack">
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
        label="Text Scale"
        value={moveCfg.stampScale}
        min={0.5}
        max={1.8}
        step={0.05}
        display={`${moveCfg.stampScale.toFixed(2)}x`}
        onChange={(v) => updateMove('stampScale', v)}
      />

      <SliderRow
        label="Text Height"
        value={moveCfg.stampTopPercent}
        min={6}
        max={60}
        step={1}
        display={`${moveCfg.stampTopPercent}%`}
        onChange={(v) => updateMove('stampTopPercent', Math.round(v))}
      />

      <SliderRow
        label="Screen Wash"
        value={moveCfg.washIntensity}
        min={0}
        max={1.5}
        step={0.05}
        display={`${Math.round(moveCfg.washIntensity * 100)}%`}
        onChange={(v) => updateMove('washIntensity', v)}
      />

      <SliderRow
        label="Speed / Duration"
        value={moveCfg.durationScale}
        min={0.5}
        max={2.0}
        step={0.05}
        display={`${moveCfg.durationScale.toFixed(2)}x`}
        onChange={(v) => updateMove('durationScale', v)}
      />

      <SliderRow
        label="Camera Shake"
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
            label="Spark Count"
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

      <div className="fx-inline-actions">
        <ActionButton
          className="btn-secondary fx-small-btn"
          confirm={{
            title: `Reset ${meta.name}?`,
            message: 'Restore default text and animation settings for this effect?',
            confirmLabel: 'Reset',
            variant: 'red',
          }}
          onAction={() => onResetEffect(effectKey)}
        >
          Reset {meta.name}
        </ActionButton>
        {onPreview && (
          <button
            type="button"
            className={`fx-prev-btn ${meta.colorClass} fx-small-btn`}
            onClick={() => onPreview(effectKey)}
          >
            {previewLabel}
          </button>
        )}
      </div>
    </div>
  );
};
