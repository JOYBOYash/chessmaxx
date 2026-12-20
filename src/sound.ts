import type { MoveGrade } from './utils/moveEvaluator';

/**
 * Hybrid audio engine for Chess Maxx:
 * 1. Preloads and plays the real MP3 files from `public/sounds/`
 *    (supports multiple variants such as `blunder`/`blunder2` and `check1`/`check2`)
 * 2. Gracefully falls back to synthesized Web Audio foley if a file is unavailable
 */

export type SoundKey =
  | 'click'
  | 'move'
  | 'capture'
  | 'castle'
  | 'check'
  | 'promote'
  | 'game-start'
  | 'victory'
  | 'defeat'
  | 'draw'
  | 'undo'
  | 'best'
  | 'excellent'
  | 'miss'
  | 'blunder';

const SOUND_FILES: Record<SoundKey, string[]> = {
  click: ['/sounds/good.mp3'],
  move: ['/sounds/move.mp3'],
  capture: ['/sounds/capture.mp3'],
  castle: ['/sounds/castle.mp3'],
  check: ['/sounds/check1.mp3', '/sounds/check2.mp3'],
  promote: ['/sounds/promote.mp3'],
  'game-start': ['/sounds/game-start.mp3'],
  victory: ['/sounds/victory.mp3'],
  defeat: ['/sounds/defeat.mp3'],
  draw: [],
  undo: ['/sounds/undo.mp3'],
  best: ['/sounds/best.mp3'],
  excellent: ['/sounds/excellent.mp3'],
  miss: ['/sounds/miss.mp3'],
  blunder: ['/sounds/blunder.mp3', '/sounds/blunder2.mp3'],
};

let audioCtx: AudioContext | null = null;
let muted = false;
let preloadStarted = false;

const rawBufferCache = new Map<string, ArrayBuffer>();
const decodedCache = new Map<string, AudioBuffer>();
const missingFiles = new Set<string>();
const lastVariantIndex = new Map<SoundKey, number>();

function getCtx(): AudioContext | null {
  if (muted) return null;
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundMuted(value: boolean) {
  muted = value;
}

export function isSoundMuted(): boolean {
  return muted;
}

function fetchFileBytes(url: string): Promise<ArrayBuffer | null> {
  if (missingFiles.has(url)) return Promise.resolve(null);
  const existing = rawBufferCache.get(url);
  if (existing) return Promise.resolve(existing);

  return fetch(url)
    .then((res) => {
      const ct = res.headers.get('content-type') ?? '';
      if (!res.ok || ct.includes('text/html')) {
        missingFiles.add(url);
        return null;
      }
      return res.arrayBuffer();
    })
    .then((bytes) => {
      if (bytes) rawBufferCache.set(url, bytes);
      return bytes;
    })
    .catch(() => {
      missingFiles.add(url);
      return null;
    });
}

async function decodeAndPlay(url: string, volume: number): Promise<boolean> {
  const ctx = getCtx();
  if (!ctx) return false;

  const ready = decodedCache.get(url);
  if (ready) {
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = ready;
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    return true;
  }

  const bytes = await fetchFileBytes(url);
  if (!bytes || muted) return false;
  try {
    const decoded = await ctx.decodeAudioData(bytes.slice(0));
    decodedCache.set(url, decoded);
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = decoded;
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    return true;
  } catch {
    missingFiles.add(url);
    return false;
  }
}

/**
 * Eagerly preloads every mapped MP3 in `public/sounds/` so even the very first
 * move, blunder, victory, or defeat plays with zero lag or fallback blip.
 */
export function preloadSounds(): void {
  if (preloadStarted || typeof window === 'undefined') return;
  preloadStarted = true;
  const urls = new Set<string>();
  Object.values(SOUND_FILES).forEach((list) => list.forEach((u) => urls.add(u)));
  urls.forEach((url) => {
    void fetchFileBytes(url);
  });
}

function pickUrl(key: SoundKey): string | null {
  const list = SOUND_FILES[key].filter((u) => !missingFiles.has(u));
  if (list.length === 0) return null;
  if (list.length === 1) return list[0];

  // Alternate cleanly between variants (e.g. blunder/blunder2, check1/check2)
  const prev = lastVariantIndex.get(key) ?? -1;
  const idx = (prev + 1) % list.length;
  lastVariantIndex.set(key, idx);
  return list[idx];
}

function tryPlayExternal(key: SoundKey, volume = 0.8): boolean {
  if (muted) return true;
  const url = pickUrl(key);
  if (!url) return false;

  const ready = decodedCache.get(url);
  if (ready) {
    const ctx = getCtx();
    if (!ctx) return false;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = ready;
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    return true;
  }

  // Decode + play immediately once ready (avoids firing synth blip over preloaded MP3)
  void decodeAndPlay(url, volume);
  return true;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0,
) {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 20), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playWoodClick(ctx: AudioContext, freq: number, gainPeak: number, duration: number, delay = 0) {
  const now = ctx.currentTime + delay;
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    const env = Math.pow(1 - i / bufferSize, 3.2);
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, now);
  filter.Q.setValueAtTime(3.2, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

export function playClickSound() {
  if (tryPlayExternal('click', 0.45)) return;
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 560, 640, 0.055, 'sine', 0.07, 0);
}

export function playStartSound() {
  if (tryPlayExternal('game-start', 0.72)) return;
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 440, 440, 0.09, 'triangle', 0.11, 0);
  playTone(ctx, 554.37, 554.37, 0.09, 'triangle', 0.11, 0.065);
  playTone(ctx, 659.25, 659.25, 0.2, 'triangle', 0.13, 0.13);
}

export function playMoveSound() {
  if (tryPlayExternal('move', 0.78)) return;
  const ctx = getCtx();
  if (!ctx) return;
  playWoodClick(ctx, 980, 0.28, 0.045, 0);
  playTone(ctx, 260, 125, 0.06, 'sine', 0.16, 0);
}

export function playCaptureSound() {
  if (tryPlayExternal('capture', 0.85)) return;
  const ctx = getCtx();
  if (!ctx) return;
  playWoodClick(ctx, 1450, 0.42, 0.06, 0);
  playWoodClick(ctx, 620, 0.28, 0.09, 0.015);
  playTone(ctx, 190, 68, 0.11, 'triangle', 0.25, 0);
}

export function playCastleSound() {
  if (tryPlayExternal('castle', 0.82)) return;
  const ctx = getCtx();
  if (!ctx) return;
  playWoodClick(ctx, 920, 0.24, 0.045, 0);
  playTone(ctx, 250, 130, 0.055, 'sine', 0.15, 0);
  playWoodClick(ctx, 1180, 0.26, 0.05, 0.095);
  playTone(ctx, 320, 165, 0.065, 'sine', 0.16, 0.095);
}

export function playPromoteSound() {
  if (tryPlayExternal('promote', 0.82)) return;
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 523.25, 523.25, 0.09, 'triangle', 0.12, 0);
  playTone(ctx, 659.25, 659.25, 0.09, 'triangle', 0.12, 0.06);
  playTone(ctx, 783.99, 783.99, 0.1, 'triangle', 0.12, 0.12);
  playTone(ctx, 1046.5, 1046.5, 0.26, 'triangle', 0.14, 0.18);
}

export function playCheckSound() {
  if (tryPlayExternal('check', 0.85)) return;
  const ctx = getCtx();
  if (!ctx) return;
  playWoodClick(ctx, 1200, 0.22, 0.05, 0);
  playTone(ctx, 587.33, 587.33, 0.08, 'triangle', 0.14, 0);
  playTone(ctx, 830.61, 783.99, 0.18, 'triangle', 0.16, 0.07);
}

export function playGradeStinger(grade: MoveGrade) {
  if (grade === 'best') {
    if (tryPlayExternal('best', 0.8)) return;
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, 659.25, 659.25, 0.1, 'triangle', 0.11, 0.04);
    playTone(ctx, 880, 880, 0.1, 'triangle', 0.12, 0.1);
    playTone(ctx, 1174.66, 1174.66, 0.16, 'triangle', 0.12, 0.16);
    playTone(ctx, 1318.51, 1318.51, 0.3, 'sine', 0.13, 0.21);
  } else if (grade === 'excellent') {
    if (tryPlayExternal('excellent', 0.72)) return;
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, 587.33, 587.33, 0.09, 'triangle', 0.1, 0.05);
    playTone(ctx, 880, 880, 0.2, 'triangle', 0.11, 0.11);
  } else if (grade === 'miss') {
    if (tryPlayExternal('miss', 0.68)) return;
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, 340, 265, 0.15, 'triangle', 0.11, 0.05);
  } else if (grade === 'blunder') {
    if (tryPlayExternal('blunder', 0.78)) return;
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, 220, 170, 0.15, 'sawtooth', 0.07, 0.04);
    playTone(ctx, 185, 125, 0.24, 'triangle', 0.12, 0.15);
  }
}

export function playGameOverSound(outcome: 'victory' | 'defeat' | 'draw') {
  if (outcome === 'draw') {
    if (tryPlayExternal('draw', 0.8)) return;
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, 440, 440, 0.12, 'triangle', 0.12, 0);
    playTone(ctx, 392, 392, 0.24, 'triangle', 0.12, 0.12);
    return;
  }
  if (outcome === 'defeat') {
    if (tryPlayExternal('defeat', 0.85)) return;
    const ctx = getCtx();
    if (!ctx) return;
    playTone(ctx, 220, 130, 0.28, 'triangle', 0.14, 0);
    playTone(ctx, 165, 92, 0.42, 'triangle', 0.15, 0.18);
    return;
  }
  if (tryPlayExternal('victory', 0.85)) return;
  const ctx = getCtx();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    playTone(ctx, freq, freq, i === notes.length - 1 ? 0.38 : 0.11, 'triangle', 0.13, i * 0.085);
  });
}

export function playUndoSound() {
  if (tryPlayExternal('undo', 0.68)) return;
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 390, 230, 0.075, 'sine', 0.12, 0);
}
