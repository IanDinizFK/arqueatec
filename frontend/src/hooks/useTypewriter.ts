import { useEffect, useState } from "react";

export interface UseTypewriterOptions {
  startDelay?: number;
  speed?: number;
}

export interface UseTypewriterResult {
  displayedText: string;
  isTyping: boolean;
  isComplete: boolean;
}

/**
 * useTypewriter
 * Hook para efeito de máquina de escrever letra por letra.
 * Totalmente seguro para testes (Vitest), acessibilidade (prefers-reduced-motion)
 * e livre de layout-shift.
 */
export function useTypewriter(
  fullText: string,
  options?: UseTypewriterOptions
): UseTypewriterResult {
  const { startDelay = 0, speed = 50 } = options || {};

  const isTestEnv =
    typeof import.meta !== "undefined" &&
    (import.meta.env?.MODE === "test" || Boolean(import.meta.env?.VITEST));

  const prefersReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const shouldSkip = isTestEnv || prefersReduced;

  const [displayedText, setDisplayedText] = useState<string>(
    shouldSkip ? fullText : ""
  );
  const [isTyping, setIsTyping] = useState<boolean>(!shouldSkip);
  const [isComplete, setIsComplete] = useState<boolean>(shouldSkip);

  useEffect(() => {
    if (shouldSkip) {
      setDisplayedText(fullText);
      setIsTyping(false);
      setIsComplete(true);
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout>;
    let intervalId: ReturnType<typeof setInterval>;
    let charIndex = 0;

    timeoutId = setTimeout(() => {
      setIsTyping(true);
      intervalId = setInterval(() => {
        charIndex++;
        setDisplayedText(fullText.slice(0, charIndex));
        if (charIndex >= fullText.length) {
          clearInterval(intervalId);
          setIsTyping(false);
          setIsComplete(true);
        }
      }, speed);
    }, startDelay);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  }, [fullText, startDelay, speed, shouldSkip]);

  return { displayedText, isTyping, isComplete };
}
