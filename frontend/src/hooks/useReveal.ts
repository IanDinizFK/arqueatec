import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";

type UseRevealOptions = {
  threshold?: number | number[];
  rootMargin?: string;
  triggerOnce?: boolean;
};

const useReveal = <T extends HTMLElement = HTMLElement>(options?: UseRevealOptions) => {
  const { threshold = 0.35, rootMargin = "0px", triggerOnce = true } = options || {};
  const elementRef = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = elementRef.current;

    if (!node) {
      return;
    }

    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            if (triggerOnce) {
              observer.disconnect();
            }
          } else if (!triggerOnce) {
            setIsVisible(false);
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [rootMargin, threshold, triggerOnce]);

  return { ref: elementRef as MutableRefObject<T | null>, isVisible };
};

export default useReveal;
