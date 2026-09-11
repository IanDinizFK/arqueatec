import React from "react";
import type { BoxProps } from "@mui/material";
import { Box } from "@mui/material";
import useReveal from "../../hooks/useReveal";

export type ScrollRevealVariant = "fadeUp" | "slideLeft" | "slideRight" | "scale" | "fade";

export interface ScrollRevealProps extends BoxProps {
  children: React.ReactNode;
  variant?: ScrollRevealVariant;
  delay?: number; // em segundos
  duration?: number; // em segundos
  distance?: number; // em pixels
  threshold?: number;
  rootMargin?: string;
}

/**
 * ScrollReveal
 * Componente modular que monitora a entrada do elemento no viewport
 * e dispara animação suave apenas quando o scroll do usuário atinge o item.
 * Evita o disparo antecipado de seções inteiras.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = "fadeUp",
  delay = 0,
  duration = 0.65,
  distance = 28,
  threshold = 0.1,
  rootMargin = "0px 0px -40px 0px",
  sx,
  ...props
}) => {
  const { ref, isVisible } = useReveal<HTMLDivElement>({
    threshold,
    rootMargin,
    triggerOnce: true,
  });

  const getInitialTransform = () => {
    switch (variant) {
      case "slideLeft":
        return `translateX(-${distance}px)`;
      case "slideRight":
        return `translateX(${distance}px)`;
      case "scale":
        return "scale(0.95)";
      case "fade":
        return "none";
      case "fadeUp":
      default:
        return `translateY(${distance}px)`;
    }
  };

  return (
    <Box
      ref={ref}
      sx={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "none" : getInitialTransform(),
        transition: `opacity ${duration}s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s, transform ${duration}s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s`,
        willChange: isVisible ? "auto" : "opacity, transform",
        "@media (prefers-reduced-motion: reduce)": {
          opacity: 1,
          transform: "none",
          transition: "none",
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </Box>
  );
};

export default ScrollReveal;
