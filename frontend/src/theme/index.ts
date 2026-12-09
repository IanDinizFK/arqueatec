import { createTheme } from "@mui/material/styles";
import type { SchemeTokens } from "./palette";
import { BRAND, DARK_TOKENS, FONTS, LIGHT_TOKENS } from "./palette";

/** Seletor do modo ativo aplicado em `<html>` pelo MUI (`data-theme="light|dark"`). */
export const COLOR_SCHEME_ATTRIBUTE = "data-theme";
export const COLOR_SCHEME_STORAGE_KEY = "arqueatec-color-scheme";

const schemePalette = (t: SchemeTokens, mode: "light" | "dark") => ({
  palette: {
    mode,
    primary: {
      main: t.accentText,
      light: BRAND.verdeAgua,
      dark: mode === "light" ? "#07554E" : "#1FB3A3",
      contrastText: mode === "light" ? BRAND.branco : BRAND.azulMarinho,
    },
    secondary: {
      main: t.fireText,
      light: BRAND.laranjaNoFire,
      dark: mode === "light" ? "#8A3705" : BRAND.laranjaNoFire,
      contrastText: mode === "light" ? BRAND.branco : BRAND.azulMarinho,
    },
    error: { main: t.danger },
    success: { main: t.success },
    warning: { main: t.fireText },
    info: { main: t.accentText },
    background: { default: t.bg, paper: t.surface },
    text: { primary: t.text, secondary: t.textMuted, disabled: t.textSubtle },
    divider: t.border,
  },
});

const headingStyle = { fontFamily: FONTS.heading, fontWeight: 700, textWrap: "balance" } as const;

const theme = createTheme({
  cssVariables: { colorSchemeSelector: `[${COLOR_SCHEME_ATTRIBUTE}='%s']` },
  colorSchemes: {
    light: schemePalette(LIGHT_TOKENS, "light"),
    dark: schemePalette(DARK_TOKENS, "dark"),
  },
  typography: {
    fontFamily: FONTS.body,
    h1: { ...headingStyle, fontWeight: 900 },
    h2: headingStyle,
    h3: headingStyle,
    h4: headingStyle,
    h5: headingStyle,
    h6: headingStyle,
    button: { fontFamily: FONTS.body, textTransform: "none", fontWeight: 700 },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiButtonBase: {
      styleOverrides: {
        root: {
          "&:focus-visible": { outline: "2px solid var(--ax-focus)", outlineOffset: 2 },
        },
      },
    },
    MuiLink: {
      styleOverrides: {
        root: {
          "&:focus-visible": {
            outline: "2px solid var(--ax-focus)",
            outlineOffset: 2,
            borderRadius: 2,
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: "none" } },
    },
  },
});

export default theme;
export { ax, tint } from "./tokens";
export { BRAND, FONTS } from "./palette";
