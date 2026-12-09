import { useEffect, useRef, useState } from "react";

export interface UseAnimatedCounterOptions {
  duration?: number;
  enabled?: boolean;
  decimals?: number;
}

/**
 * useAnimatedCounter
 * Efeito de contagem animada fluida (60fps) com interpolação easeOutExpo.
 * Suporta inteiros e decimais, transição suave ao alterar valores,
 * e respeita estritamente acessibilidade (prefers-reduced-motion) e testes automatizados.
 */
export function useAnimatedCounter(
  targetNumber: number | null | undefined,
  options?: UseAnimatedCounterOptions
): number | null | undefined {
  const { duration = 1200, enabled = true, decimals = 0 } = options || {};

  const isTestEnv =
    typeof import.meta !== "undefined" &&
    (import.meta.env?.MODE === "test" || Boolean(import.meta.env?.VITEST));

  const prefersReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const isInvalid =
    targetNumber === null || targetNumber === undefined || Number.isNaN(targetNumber);
  const shouldSkipAnimation = isInvalid || !enabled || isTestEnv || prefersReduced;

  const prevValueRef = useRef<number>(isInvalid ? 0 : targetNumber ?? 0);
  const isFirstMountRef = useRef<boolean>(true);

  const [current, setCurrent] = useState<number | null | undefined>(() => {
    if (isInvalid) return targetNumber;
    return shouldSkipAnimation ? targetNumber : 0;
  });

  useEffect(() => {
    if (isInvalid) {
      setCurrent(targetNumber);
      return;
    }

    if (shouldSkipAnimation) {
      setCurrent(targetNumber);
      prevValueRef.current = targetNumber;
      return;
    }

    const startValue = isFirstMountRef.current ? 0 : prevValueRef.current;
    isFirstMountRef.current = false;

    const delta = targetNumber - startValue;
    if (delta === 0) {
      setCurrent(targetNumber);
      return;
    }

    let startTimestamp: number | null = null;
    let animationFrameId: number;

    const factor = decimals > 0 ? Math.pow(10, decimals) : 1;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const elapsed = timestamp - startTimestamp;
      const progress = Math.min(elapsed / duration, 1);

      // Curva easeOutExpo para desaceleração realista e moderna
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const rawValue = startValue + delta * easeProgress;

      const rounded =
        decimals > 0
          ? Math.round(rawValue * factor) / factor
          : Math.round(rawValue);

      setCurrent(rounded);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        prevValueRef.current = targetNumber;
      }
    };

    animationFrameId = requestAnimationFrame(step);

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
      prevValueRef.current = targetNumber;
    };
  }, [targetNumber, duration, decimals, shouldSkipAnimation, isInvalid]);

  return current;
}

export default useAnimatedCounter;
