import type { Theme } from "@mui/material/styles";
import type { SxProps } from "@mui/system";
import { ax } from "../../theme";

/**
 * Padrões de estilos e tokens para as seções da Home.
 * Garante acessibilidade (WCAG 2.1 AA), foco visível, respeito a prefers-reduced-motion
 * e responsividade nos 5 breakpoints da especificação (320px, 375px, 768px, 1024px, 1440px).
 */

export const HOME_BREAKPOINTS = {
  xs: 320,
  sm: 375,
  md: 768,
  lg: 1024,
  xl: 1440,
} as const;

/**
 * Estilo de foco visível de alto contraste para controles interativos da Home.
 */
export const focusVisibleRing: SxProps<Theme> = {
  "&:focus-visible": {
    outline: `3px solid ${ax.focus}`,
    outlineOffset: 2,
    borderRadius: 1,
  },
};

/**
 * Foco visível sobre superfícies escuras (Dark backgrounds).
 */
export const focusVisibleRingInverted: SxProps<Theme> = {
  "&:focus-visible": {
    outline: `3px solid ${ax.inverseText}`,
    outlineOffset: 2,
    borderRadius: 1,
  },
};

/**
 * Dimensão mínima para alvos de toque em dispositivos móveis (44x44px).
 */
export const touchTargetMin: SxProps<Theme> = {
  minHeight: 44,
  minWidth: 44,
};

/**
 * Estilo de transição que desativa animações quando o usuário prefere redução de movimento.
 */
export const motionSafeTransition: SxProps<Theme> = {
  transition: "transform 0.2s ease, opacity 0.2s ease, box-shadow 0.2s ease",
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none !important",
    animation: "none !important",
  },
};

/**
 * Respiro padronizado de seções com espaçamento fluido para os breakpoints.
 */
export const sectionPadding: SxProps<Theme> = {
  py: { xs: 6, sm: 8, md: 10, lg: 12 },
  px: { xs: 2, sm: 3, md: 4 },
};
