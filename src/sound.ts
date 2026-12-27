import type { MoveGrade } from './utils/moveEvaluator';

/**
 * Clean minimal audio engine for Chess Maxx.
 * Strictly plays ONLY the 6 approved sound effects:
 *   1. click      (/sounds/good.mp3)
 *   2. matchStart (/sounds/game-start.mp3)
 *   3. excellent  (/sounds/excellent.mp3)
 *   4. blunder    (/sounds/blunder.mp3, /sounds/blunder2.mp3)
 *   5. victory    (/sounds/victory.mp3)
 *   6. defeat     (/sounds/defeat.mp3)
 */

export type SoundKey =
  | 'click'
  | 'game-start'
  | 'excellent'
  | 'blunder'
  | 'victory'
  | 'defeat';

const SOUND_FILES: Record<SoundKey, string[]> = {
  click: ['/sounds/good.mp3'],
  'game-start': ['/sounds/game-start.mp3'],
  excellent: ['/sounds/excellent.mp3'],
  blunder: ['/sounds/blunder.mp3', '/sounds/blunder2.mp3'],
  victory: ['/sounds/victory.mp3'],
  defeat: ['/sounds/defeat.mp3'],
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
  const prev = lastVariantIndex.get(key) ?? -1;
  const idx = (prev + 1) % list.length;
  lastVariantIndex.set(key, idx);
  return list[idx];
}

function playSound(key: SoundKey, volume = 0.78): void {
  if (muted) return;
  const url = pickUrl(key);
  if (!url) return;

  const ready = decodedCache.get(url);
  if (ready) {
    const ctx = getCtx();
    if (!ctx) return;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = ready;
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    return;
  }

  void decodeAndPlay(url, volume);
}

export function playClickSound() {
  playSound('click', 0.44);
}

export function playStartSound() {
  playSound('game-start', 0.74);
}

export function playGradeStinger(grade: MoveGrade) {
  if (grade === 'excellent') {
    playSound('excellent', 0.76);
  } else if (grade === 'blunder') {
    playSound('blunder', 0.8);
  }
}

export function playGameOverSound(outcome: 'victory' | 'defeat' | 'draw') {
  if (outcome === 'victory') {
    playSound('victory', 0.84);
  } else if (outcome === 'defeat') {
    playSound('defeat', 0.84);
  }
}

// Intentionally silent per user preference (only click, match start, excellent, blunder, victory, defeat play)
export function playMoveSound() {}
export function playCaptureSound() {}
export function playCastleSound() {}
export function playPromoteSound() {}
export function playCheckSound() {}
export function playUndoSound() {}
