import type { SxProps, Theme } from "@mui/material";
import { ax } from "../../../theme";

/** Idioma do conteúdo editorial: o backend guarda as notícias somente em PT-BR (spec 026, Q6). */
export const IDIOMA_CONTEUDO = "pt-BR";

/** Texto oculto visualmente, mas lido por tecnologias assistivas. */
export const textoSomenteLeitor: SxProps<Theme> = {
  position: "absolute",
  width: "1px",
  height: "1px",
  p: 0,
  m: "-1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
};

const corpoBase = {
  fontSize: { xs: "1.0625rem", sm: "1.15rem" },
  lineHeight: 1.85,
  color: ax.textMuted,
  textWrap: "pretty",
} as const;

/** Parágrafo do corpo; `capitular` aplica a letra capitular ao primeiro parágrafo. */
export const estiloParagrafo = (capitular: boolean): SxProps<Theme> => ({
  m: 0,
  mb: 3,
  ...corpoBase,
  textAlign: "justify",
  hyphens: "auto",
  ...(capitular
    ? {
        "&::first-letter": {
          float: "left",
          mr: 1.25,
          mt: 0.7,
          color: "primary.dark",
          fontSize: "3.8rem",
          fontWeight: 800,
          lineHeight: 0.75,
        },
      }
    : {}),
});

/** Parágrafo dentro de citação ou item de lista (sem justificação nem capitular). */
export const estiloParagrafoAninhado: SxProps<Theme> = {
  m: 0,
  mb: 1.5,
  ...corpoBase,
  "&:last-child": { mb: 0 },
};

export const estiloTitulo = (nivel: 2 | 3): SxProps<Theme> => ({
  m: 0,
  mt: nivel === 2 ? 6 : 4,
  mb: 2,
  color: "text.primary",
  fontSize: nivel === 2 ? { xs: "1.5rem", sm: "1.75rem" } : { xs: "1.25rem", sm: "1.4rem" },
  fontWeight: 800,
  lineHeight: 1.25,
  letterSpacing: "-0.02em",
  textWrap: "balance",
});

export const estiloLista: SxProps<Theme> = {
  m: 0,
  mb: 3,
  pl: 3.5,
  "& > li": { mb: 1, pl: 0.5 },
  "& > li::marker": { color: "primary.dark", fontWeight: 700 },
  "& ul, & ol": { mt: 1, mb: 0 },
};

export const estiloCitacao: SxProps<Theme> = {
  m: 0,
  mb: 3,
  py: 0.5,
  pl: { xs: 2.5, sm: 3 },
  borderLeft: `4px solid ${ax.fireSolid}`,
  fontStyle: "italic",
};

export const estiloFigura: SxProps<Theme> = {
  m: 0,
  mb: 4,
  "& img": {
    display: "block",
    width: "100%",
    height: "auto",
    borderRadius: "4px 4px 24px 4px",
    bgcolor: ax.surfaceSunken,
  },
  "& figcaption": {
    mt: 1.25,
    color: ax.textMuted,
    fontSize: "0.9rem",
    lineHeight: 1.5,
  },
};

export const estiloLinkEditorial: SxProps<Theme> = {
  color: "primary.main",
  fontWeight: 600,
  textUnderlineOffset: "0.2em",
  "&:focus-visible": { outline: `3px solid ${ax.focus}`, outlineOffset: 2, borderRadius: "2px" },
};
