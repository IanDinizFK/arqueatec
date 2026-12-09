/**
 * Paleta oficial Arqueatec / NoFire — ÚNICA fonte de valores de cor do site.
 *
 * Componentes NUNCA usam hex/rgb diretamente: consomem os tokens semânticos
 * expostos em `./tokens.ts` (variáveis CSS que mudam com o modo claro/escuro).
 */

/** Cores de marca (manual de identidade visual). */
export const BRAND = {
  azulMarinho: "#0A091B",
  verdeAgua: "#2ADAC6",
  brancoEspuma: "#E0F0F9",
  laranjaNoFire: "#E36211",
  verdeEletrico: "#C9F04A",
  branco: "#FFFFFF",
} as const;

/** Tipografia oficial: Merriweather (títulos) e Nunito (corpo). */
export const FONTS = {
  heading: `"Merriweather", Georgia, "Times New Roman", serif`,
  body: `"Nunito", "Segoe UI", system-ui, -apple-system, sans-serif`,
} as const;

/**
 * Tokens semânticos por modo. As chaves são idênticas nos dois esquemas
 * e viram variáveis CSS `--ax-<chave>`.
 *
 * Contraste (WCAG 2.1 AA) verificado contra `bg` e `surface` de cada modo:
 * - Variantes `*Text` são seguras para texto (≥ 4.5:1).
 * - Variantes `*Solid` são para preenchimentos/realces, com `on*` como texto.
 */
export interface SchemeTokens {
  /* Superfícies */
  bg: string;
  bgAlt: string;
  surface: string;
  surfaceRaised: string;
  surfaceSunken: string;
  overlay: string;
  headerBg: string;
  /* Texto */
  text: string;
  textMuted: string;
  textSubtle: string;
  /* Linhas */
  border: string;
  borderStrong: string;
  /* Marca — verde água */
  accentText: string;
  accentSolid: string;
  onAccent: string;
  accentTint: string;
  accentHover: string;
  /* Marca — laranja NoFire */
  fireText: string;
  fireSolid: string;
  onFire: string;
  fireTint: string;
  fireHover: string;
  /* Marca — verde elétrico */
  limeText: string;
  limeSolid: string;
  onLime: string;
  limeTint: string;
  limeHover: string;
  /* Estados */
  danger: string;
  dangerTint: string;
  success: string;
  successTint: string;
  /* Placa clara para logos de terceiros (texto escuro) em qualquer modo */
  logoPlate: string;
  /* Foco e sombra */
  focus: string;
  shadow: string;
  /* Superfícies institucionais escuras (hero, faixas de destaque) — escuras em ambos os modos */
  inverseBg: string;
  inverseSurface: string;
  inverseBorder: string;
  inverseText: string;
  inverseMuted: string;
  inverseAccent: string;
  inverseFire: string;
  inverseLime: string;
}

const inverse = {
  inverseBg: BRAND.azulMarinho,
  inverseSurface: "#15142E",
  inverseBorder: "rgba(224, 240, 249, 0.14)",
  inverseText: BRAND.brancoEspuma,
  inverseMuted: "#B4C3CD",
  inverseAccent: BRAND.verdeAgua,
  inverseFire: BRAND.laranjaNoFire,
  inverseLime: BRAND.verdeEletrico,
} as const;

export const LIGHT_TOKENS: SchemeTokens = {
  bg: BRAND.branco,
  bgAlt: "#F0F8FC",
  surface: BRAND.branco,
  surfaceRaised: "#F6FBFD",
  surfaceSunken: BRAND.brancoEspuma,
  overlay: "rgba(10, 9, 27, 0.55)",
  headerBg: "rgba(255, 255, 255, 0.9)",

  text: BRAND.azulMarinho,
  textMuted: "#3E4258",
  textSubtle: "#5C6178",

  border: "#D3E3EC",
  borderStrong: "#A9C2CF",

  accentText: "#0A7268",
  accentSolid: BRAND.verdeAgua,
  onAccent: BRAND.azulMarinho,
  accentTint: "rgba(42, 218, 198, 0.14)",
  accentHover: "#1FB3A3",

  fireText: "#B04607",
  fireSolid: BRAND.laranjaNoFire,
  onFire: BRAND.azulMarinho,
  fireTint: "rgba(227, 98, 17, 0.1)",
  fireHover: "#EB7A35",

  limeText: "#4A5C00",
  limeSolid: BRAND.verdeEletrico,
  onLime: BRAND.azulMarinho,
  limeTint: "rgba(201, 240, 74, 0.32)",
  limeHover: "#B5DB34",

  danger: "#B3261E",
  dangerTint: "rgba(179, 38, 30, 0.08)",
  success: "#0A7268",
  successTint: "rgba(42, 218, 198, 0.14)",

  logoPlate: BRAND.branco,
  focus: "#0A7268",
  shadow: "rgba(10, 9, 27, 0.12)",

  ...inverse,
};

export const DARK_TOKENS: SchemeTokens = {
  bg: BRAND.azulMarinho,
  bgAlt: "#0F0E24",
  surface: "#14132C",
  surfaceRaised: "#1B1A38",
  surfaceSunken: "#07061A",
  overlay: "rgba(3, 3, 12, 0.7)",
  headerBg: "rgba(10, 9, 27, 0.88)",

  text: BRAND.brancoEspuma,
  textMuted: "#B4C3CD",
  textSubtle: "#8D9BA8",

  border: "rgba(224, 240, 249, 0.12)",
  borderStrong: "rgba(224, 240, 249, 0.26)",

  accentText: BRAND.verdeAgua,
  accentSolid: BRAND.verdeAgua,
  onAccent: BRAND.azulMarinho,
  accentTint: "rgba(42, 218, 198, 0.12)",
  accentHover: "#5FE6D6",

  fireText: "#F07A30",
  fireSolid: BRAND.laranjaNoFire,
  onFire: BRAND.azulMarinho,
  fireTint: "rgba(227, 98, 17, 0.14)",
  fireHover: "#F07A30",

  limeText: BRAND.verdeEletrico,
  limeSolid: BRAND.verdeEletrico,
  onLime: BRAND.azulMarinho,
  limeTint: "rgba(201, 240, 74, 0.12)",
  limeHover: "#D8F77A",

  danger: "#FF8A80",
  dangerTint: "rgba(255, 138, 128, 0.12)",
  success: BRAND.verdeAgua,
  successTint: "rgba(42, 218, 198, 0.12)",

  logoPlate: BRAND.brancoEspuma,
  focus: BRAND.verdeAgua,
  shadow: "rgba(0, 0, 0, 0.45)",

  ...inverse,
};

/**
 * Escala térmica para visualização de dados (mapa, badges e legendas de queimadas).
 * Valores reais (não variáveis CSS) porque o MapLibre exige cores literais.
 * Do menor para o maior número de focos; legível sobre o mapa base escuro.
 */
export const FIRE_SCALE = {
  semFocos: "#5C6178",
  baixo: BRAND.verdeEletrico,
  moderado: "#F2B33D",
  elevado: BRAND.laranjaNoFire,
  critico: "#D9381E",
  extremo: "#A61B1B",
  contorno: BRAND.brancoEspuma,
} as const;

/** Gradiente da chama da marca NoFire (ilustração SVG — valores literais exigidos por `stop-color`). */
export const NOFIRE_FLAME = {
  base: "#B04607",
  deep: "#C9530C",
  core: BRAND.laranjaNoFire,
  bright: "#F28A3C",
  tip: "#FFD27A",
} as const;
