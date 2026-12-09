import type { Theme } from "@mui/material/styles";
import type { SxProps } from "@mui/system";
import { ax } from "../../theme";

/**
 * Padrões de estilos e tokens para a página Tecnologia Exclusiva NoFire.
 * Assegura conformidade com WCAG 2.1 AA, contraste >= 4.5:1, alvos de toque >= 44px
 * e adaptação aos 5 breakpoints definidos (320px, 375px, 768px, 1024px, 1440px).
 */

export const TECHNOLOGY_BREAKPOINTS = {
  xs: 320,
  sm: 375,
  md: 768,
  lg: 1024,
  xl: 1440,
} as const;

export const focusVisibleRing: SxProps<Theme> = {
  "&:focus-visible": {
    outline: `3px solid ${ax.focus}`,
    outlineOffset: 2,
    borderRadius: 1,
  },
};

export const focusVisibleRingInverted: SxProps<Theme> = {
  "&:focus-visible": {
    outline: `3px solid ${ax.inverseText}`,
    outlineOffset: 2,
    borderRadius: 1,
  },
};

export const touchTargetMin: SxProps<Theme> = {
  minHeight: 44,
  minWidth: 44,
};

export const motionSafeTransition: SxProps<Theme> = {
  transition: "transform 0.2s ease, opacity 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease",
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none !important",
    animation: "none !important",
  },
};
