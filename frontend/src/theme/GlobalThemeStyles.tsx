import GlobalStyles from "@mui/material/GlobalStyles";
import { DARK_TOKENS, FONTS, LIGHT_TOKENS } from "./palette";
import { COLOR_SCHEME_ATTRIBUTE } from "./index";
import { toCssVars } from "./tokens";

const lightVars = toCssVars(LIGHT_TOKENS);
const darkVars = toCssVars(DARK_TOKENS);

/**
 * Estilo global do site: declara a paleta (`--ax-*`) para os dois modos e as fontes oficiais.
 * Antes de o MUI definir o atributo de modo, respeita `prefers-color-scheme`.
 */
export function GlobalThemeStyles() {
  return (
    <GlobalStyles
      styles={{
        ":root": { ...lightVars, colorScheme: "light" },
        "@media (prefers-color-scheme: dark)": {
          [`:root:not([${COLOR_SCHEME_ATTRIBUTE}])`]: { ...darkVars, colorScheme: "dark" },
        },
        [`[${COLOR_SCHEME_ATTRIBUTE}='light']`]: { ...lightVars, colorScheme: "light" },
        [`[${COLOR_SCHEME_ATTRIBUTE}='dark']`]: { ...darkVars, colorScheme: "dark" },

        "html, body, #root": { height: "100%" },
        body: {
          margin: 0,
          backgroundColor: "var(--ax-bg)",
          color: "var(--ax-text)",
          fontFamily: FONTS.body,
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
        },
        /* Todo título semântico usa Merriweather, inclusive Typography com variante de corpo */
        "h1, h2, h3, h4, h5, h6, h1.MuiTypography-root, h2.MuiTypography-root, h3.MuiTypography-root, h4.MuiTypography-root, h5.MuiTypography-root, h6.MuiTypography-root":
          { fontFamily: FONTS.heading },
        a: { color: "inherit", textDecoration: "none" },
        img: { maxWidth: "100%", display: "block" },
        "*": { boxSizing: "border-box" },
        "::selection": { background: "var(--ax-accentSolid)", color: "var(--ax-onAccent)" },
        "::-webkit-scrollbar": { width: 10, height: 10 },
        "::-webkit-scrollbar-thumb": { backgroundColor: "var(--ax-borderStrong)", borderRadius: 8 },
        "::-webkit-scrollbar-track": { backgroundColor: "transparent" },
        "select, option": { backgroundColor: "var(--ax-surface)", color: "var(--ax-text)" },
        ".container": { maxWidth: 1200, margin: "0 auto", padding: "0 16px" },
        /* Foco visível obrigatório em elementos interativos (AC-003) */
        ":focus-visible": { outline: "2px solid var(--ax-focus)", outlineOffset: "2px" },
        /* Redução de movimento respeitando preferência do usuário (AC-006) */
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": {
            animationDuration: "0.01ms !important",
            animationIterationCount: "1 !important",
            transitionDuration: "0.01ms !important",
            scrollBehavior: "auto !important",
          },
        },
      }}
    />
  );
}
