import type { SchemeTokens } from "./palette";
import { LIGHT_TOKENS } from "./palette";

/**
 * Referências tipadas às variáveis CSS globais de cor (`--ax-*`).
 * Uso em `sx`: `{ color: ax.text, bgcolor: ax.surface }`.
 * Os valores mudam automaticamente entre modo claro e escuro.
 */
export const ax = Object.fromEntries(
  Object.keys(LIGHT_TOKENS).map((key) => [key, `var(--ax-${key})`]),
) as { readonly [K in keyof SchemeTokens]: string };

/** Transparência sobre um token: `tint(ax.accentSolid, 20)` → 20% de opacidade. */
export const tint = (token: string, percent: number): string =>
  `color-mix(in srgb, ${token} ${percent}%, transparent)`;

/** Converte o mapa de tokens em declarações de variáveis CSS. */
export const toCssVars = (tokens: SchemeTokens): Record<string, string> =>
  Object.fromEntries(Object.entries(tokens).map(([key, value]) => [`--ax-${key}`, value]));
