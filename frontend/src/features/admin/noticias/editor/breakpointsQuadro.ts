import { createTheme, type Theme } from "@mui/material/styles";

/**
 * Breakpoints do MUI medem a janela, não o quadro. Para que `sm`, `md` e `lg` reajam à
 * largura do quadro simulado, cada limite é deslocado pela diferença entre janela e quadro:
 * `@media (min-width: md + janela - quadro)` só vale quando `quadro >= md`. Os `values`
 * originais são preservados porque o `Container` os usa como largura máxima real.
 */
export function breakpointsParaQuadro(base: Theme["breakpoints"], janela: number, quadro: number): Theme["breakpoints"] {
  const deslocamento = Math.max(0, janela - quadro);
  const { xs, sm, md, lg, xl } = base.values;
  const deslocados = createTheme({
    breakpoints: { values: { xs, sm: sm + deslocamento, md: md + deslocamento, lg: lg + deslocamento, xl: xl + deslocamento } },
  }).breakpoints;
  return { ...deslocados, values: base.values };
}
