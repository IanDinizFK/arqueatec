import type { SxProps, Theme } from "@mui/material";

/**
 * Paleta semântica e tokens de design para QueimadasR.
 * Derivada da identidade institucional azul da Arqueatec, com o coral térmico
 * reservado para ocorrências de fogo e ações prioritárias.
 * com garantia rigorosa de contraste (WCAG 2.1 AA) e sinalização dupla (cor + texto/ícone).
 */
export const QUEIMADAS_TOKENS = {
  colors: {
    // Superfícies institucionais claras; o mapa preserva o contraste de instrumento.
    canvasBg: "#F3F8FB",
    surfaceCard: "#FFFFFF",
    surfaceElevated: "#EAF3F8",
    surfaceHover: "#DDECF4",

    // Bordas e divisores sutis
    borderSubtle: "rgba(13, 71, 105, 0.14)",
    borderActive: "rgba(13, 71, 105, 0.30)",
    borderHighlight: "#C94127",

    // Tipografia em alto contraste
    textPrimary: "#12344D",
    textSecondary: "#49677A",
    textMuted: "#647C8B",
    textInverse: "#FFFFFF",

    // Acentos e interações
    accentAmber: "#C94127",
    accentAmberHover: "#A9321D",
    accentCyan: "#1976D2",
    accentFocus: "#0B6FA4",

    // Rampa térmica de 5 faixas de severidade de queimadas (acessível + rótulo textual)
    severity: {
      baixo: {
        color: "#047857", // Esmeralda escura
        label: "Baixo",
        min: 1,
        max: 10,
      },
      moderado: {
        color: "#B45309", // Âmbar acessível em superfície clara
        label: "Moderado",
        min: 11,
        max: 50,
      },
      elevado: {
        color: "#C2410C", // Laranja fogo
        label: "Elevado",
        min: 51,
        max: 200,
      },
      critico: {
        color: "#DC2626", // Vermelho
        label: "Crítico",
        min: 201,
        max: 500,
      },
      extremo: {
        color: "#991B1B", // Vermelho escuro / rubi
        label: "Extremo",
        min: 501,
        max: Infinity,
      },
      zero: {
        color: "#64748B", // Cinza neutro
        label: "Zero focos",
        min: 0,
        max: 0,
      },
      indisponivel: {
        color: "#4B5563",
        label: "Indisponível",
      },
    },
  },

  // Alturas reservadas para prevenir Cumulative Layout Shift (CLS)
  layout: {
    heroMinHeight: { xs: 240, md: 280 },
    mapHeight: { xs: 440, sm: 520, md: 620 },
    chartHeight: { xs: 260, sm: 300, md: 340 },
    metricCardMinHeight: 140,
    filterBarHeight: 64,
  },

  // Acessibilidade e foco visível
  a11y: {
    minTouchTarget: 44, // WCAG 2.1 Target Size (44x44px)
    focusOutline: "3px solid #0B6FA4",
    focusOutlineOffset: "2px",
  },
} as const;

/**
 * Função utilitária para determinar a cor e faixa de severidade com base no número de focos.
 */
export function getFaixaSeveridade(totalFocos: number | null | undefined): {
  readonly color: string;
  readonly label: string;
} {
  if (totalFocos === null || totalFocos === undefined) {
    return QUEIMADAS_TOKENS.colors.severity.indisponivel;
  }
  if (totalFocos <= 0) {
    return QUEIMADAS_TOKENS.colors.severity.zero;
  }
  if (totalFocos <= 10) {
    return QUEIMADAS_TOKENS.colors.severity.baixo;
  }
  if (totalFocos <= 50) {
    return QUEIMADAS_TOKENS.colors.severity.moderado;
  }
  if (totalFocos <= 200) {
    return QUEIMADAS_TOKENS.colors.severity.elevado;
  }
  if (totalFocos <= 500) {
    return QUEIMADAS_TOKENS.colors.severity.critico;
  }
  return QUEIMADAS_TOKENS.colors.severity.extremo;
}

/**
 * Estilos reutilizáveis Sx para componentes da feature QueimadasR.
 */
export const queimadasStyles = {
  // Container de página inteira no tema de observatório
  pageContainer: {
    backgroundColor: QUEIMADAS_TOKENS.colors.canvasBg,
    color: QUEIMADAS_TOKENS.colors.textPrimary,
    minHeight: "100vh",
    pb: 8,
    fontFamily: "inherit",
  } satisfies SxProps<Theme>,

  // Cards analíticos e superfícies
  card: {
    backgroundColor: QUEIMADAS_TOKENS.colors.surfaceCard,
    border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
    borderRadius: 2,
    p: { xs: 2, sm: 2.5, md: 3 },
    boxShadow: "0 12px 32px rgba(13, 71, 105, 0.08)",
    transition: "transform 0.15s ease, border-color 0.15s ease",
    "&:hover": {
      borderColor: QUEIMADAS_TOKENS.colors.borderActive,
    },
  } satisfies SxProps<Theme>,

  // Valores numéricos tabulares
  numericValue: {
    fontVariantNumeric: "tabular-nums",
    letterSpacing: "-0.02em",
    fontWeight: 700,
  } satisfies SxProps<Theme>,

  // Botões de filtro acessíveis (alvo mínimo 44x44px)
  filterButton: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 1.5,
    textTransform: "none",
    fontWeight: 600,
    fontVariantNumeric: "tabular-nums",
    "&:focus-visible": {
      outline: QUEIMADAS_TOKENS.a11y.focusOutline,
      outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
    },
  } satisfies SxProps<Theme>,

  // Painel de mapa interativo com altura reservada
  mapContainer: {
    width: "100%",
    height: QUEIMADAS_TOKENS.layout.mapHeight,
    position: "relative",
    borderRadius: 2,
    overflow: "hidden",
    border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
    backgroundColor: "#080C14",
  } satisfies SxProps<Theme>,

  // Tabela acessível oculta para leitores de tela ou modo alternativo
  visuallyHidden: {
    position: "absolute",
    width: "1px",
    height: "1px",
    padding: 0,
    margin: "-1px",
    overflow: "hidden",
    clip: "rect(0, 0, 0, 0)",
    whiteSpace: "nowrap",
    border: 0,
  } satisfies SxProps<Theme>,
} as const;
