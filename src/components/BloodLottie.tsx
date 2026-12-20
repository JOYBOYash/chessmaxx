import React, { useEffect, useRef } from 'react';
import lottie, { type AnimationItem } from 'lottie-web';

export type BloodLottieVariant =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'stem'
  | 'wide';

const STEM_LETTERS = new Set(['F', 'I', 'J', 'P', 'T', 'Y', 'V', '1', '4', '7']);

export function resolveBloodLottieVariant(ch: string): BloodLottieVariant | null {
  if (/^\s$/.test(ch)) return null;
  if (/^[0-9]$/.test(ch)) return ch as BloodLottieVariant;
  if (STEM_LETTERS.has(ch.toUpperCase())) return 'stem';
  return 'wide';
}

const jsonCache = new Map<BloodLottieVariant, Promise<unknown>>();

function loadLottieJson(variant: BloodLottieVariant): Promise<unknown> {
  const cached = jsonCache.get(variant);
  if (cached) return cached;
  const req = fetch(`/lotties/blood-drip-${variant}.json`)
    .then((res) => {
      if (!res.ok) throw new Error(`Missing Lottie asset: ${variant}`);
      return res.json();
    })
    .catch((err) => {
      jsonCache.delete(variant);
      throw err;
    });
  jsonCache.set(variant, req);
  return req;
}

interface BloodLottieProps {
  variant: BloodLottieVariant;
  speed?: number;
  startOffset?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const BloodLottie: React.FC<BloodLottieProps> = ({
  variant,
  speed = 1,
  startOffset = 0,
  className,
  style,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<AnimationItem | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    let cancelled = false;

    loadLottieJson(variant)
      .then((data) => {
        if (cancelled || !hostRef.current) return;
        animRef.current?.destroy();
        const anim = lottie.loadAnimation({
          container: hostRef.current,
          renderer: 'svg',
          loop: true,
          autoplay: true,
          animationData: structuredClone(data) as object,
          rendererSettings: {
            preserveAspectRatio: 'xMidYMin meet',
          },
        });
        anim.setSpeed(speed);
        if (startOffset > 0 && anim.totalFrames > 0) {
          anim.goToAndPlay(Math.floor(anim.totalFrames * (startOffset % 1)), true);
        }
        animRef.current = anim;
      })
      .catch(() => {
        // Silently skip if asset fails to load
      });

    return () => {
      cancelled = true;
      animRef.current?.destroy();
      animRef.current = null;
    };
  }, [variant, startOffset]);

  useEffect(() => {
    animRef.current?.setSpeed(speed);
  }, [speed]);

  return (
    <div
      ref={hostRef}
      className={className}
      style={style}
      aria-hidden="true"
    />
  );
};
