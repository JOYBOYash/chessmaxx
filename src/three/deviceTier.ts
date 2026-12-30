export type DeviceTier = 'low' | 'mid' | 'high';

export interface DeviceProfile {
  tier: DeviceTier;
  maxDpr: number;
  shadowSize: number;
  shadowSoft: boolean;
  antialias: boolean;
  powerPref: WebGLPowerPreference;
  targetFps: number;
  stockfishDepth: number;
  stockfishMultiPv: number;
}

let cached: DeviceProfile | null = null;

/**
 * Classifies client device capability once using standard browser hints so
 * low-end phones stay smooth, cool, and responsive without losing desktop quality.
 */
export function getDeviceProfile(): DeviceProfile {
  if (cached) return cached;

  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const cores = nav?.hardwareConcurrency ?? 4;
  const memory = (nav as (Navigator & { deviceMemory?: number }) | undefined)?.deviceMemory ?? 4;
  const coarse =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(hover: none) and (pointer: coarse)').matches
      : false;
  const narrow = typeof window !== 'undefined' ? window.innerWidth <= 900 : false;
  const isMobileLike = coarse || narrow;

  if (memory <= 2 || cores <= 2) {
    cached = {
      tier: 'low',
      maxDpr: 1.0,
      shadowSize: 512,
      shadowSoft: false,
      antialias: false,
      powerPref: 'default',
      targetFps: 30,
      stockfishDepth: 8,
      stockfishMultiPv: 3,
    };
  } else if (isMobileLike || memory <= 4 || cores <= 4) {
    cached = {
      tier: isMobileLike ? 'low' : 'mid',
      maxDpr: isMobileLike ? 1.0 : 1.25,
      shadowSize: isMobileLike ? 512 : 768,
      shadowSoft: false,
      antialias: true,
      powerPref: 'default',
      targetFps: isMobileLike ? 30 : 60,
      stockfishDepth: isMobileLike ? 8 : 9,
      stockfishMultiPv: isMobileLike ? 3 : 4,
    };
  } else {
    cached = {
      tier: 'high',
      maxDpr: 1.5,
      shadowSize: 1024,
      shadowSoft: true,
      antialias: true,
      powerPref: 'high-performance',
      targetFps: 60,
      stockfishDepth: 11,
      stockfishMultiPv: 5,
    };
  }

  return cached;
}
