import { useEffect, useState } from "react";

interface UseAnimatedCounterOptions {
  duration?: number;
  enabled?: boolean;
}

/**
 * useAnimatedCounter
 * Efeito de carregamento de números ("loteria"/odômetro) com interpolação fluida (60fps).
 * Respeita preferências de acessibilidade (prefers-reduced-motion) e ambientes de teste.
 */
export function useAnimatedCounter(
  targetNumber: number,
  options?: UseAnimatedCounterOptions
): number {
  const { duration = 1600, enabled = true } = options || {};

  // Em ambiente de teste ou movimento reduzido, entrega o número final instantaneamente
  const isTestEnv =
    typeof import.meta !== "undefined" &&
    (import.meta.env?.MODE === "test" || Boolean(import.meta.env?.VITEST));

  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const shouldSkipAnimation = !enabled || isTestEnv || prefersReduced;

  const [current, setCurrent] = useState(shouldSkipAnimation ? targetNumber : 0);

  useEffect(() => {
    if (shouldSkipAnimation) {
      setCurrent(targetNumber);
      return;
    }

    let startTimestamp: number | null = null;
    let animationFrameId: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const elapsed = timestamp - startTimestamp;
      const progress = Math.min(elapsed / duration, 1);

      // Curva de desaceleração suave (easeOutExpo)
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const nextValue = Math.round(easeProgress * targetNumber);

      setCurrent(nextValue);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      }
    };

    animationFrameId = requestAnimationFrame(step);

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [targetNumber, duration, shouldSkipAnimation]);

  return current;
}

export default useAnimatedCounter;
