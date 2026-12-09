import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import { ThemeProvider, useTheme, type Theme } from "@mui/material/styles";
import { ax } from "../../../../theme";
import type { LarguraPrevia, TemaPrevia } from "./BarraPreVisualizacao";
import { breakpointsParaQuadro } from "./breakpointsQuadro";

export interface CanvasPreVisualizacaoProps {
  readonly largura: LarguraPrevia;
  readonly tema: TemaPrevia;
  readonly children: ReactNode;
}

/** Largura do quadro do celular (AC-027-015: ≤ 390 px). */
export const LARGURA_CELULAR = 390;
/** Teto do quadro desktop: acima disso a página pública apenas ganharia margens. */
export const LARGURA_DESKTOP_MAX = 1440;

function larguraDaJanela(): number {
  return typeof window === "undefined" ? 1024 : window.innerWidth;
}

/**
 * Área de prévia: fundo rebaixado (`surfaceSunken`) com a "página" no centro (AC-027-001/015).
 *
 * Tema claro/escuro: o quadro recebe `data-theme`. `GlobalThemeStyles` declara os `--ax-*`
 * e o MUI declara os `--mui-palette-*` sob `[data-theme='light|dark']`, então tudo dentro do
 * quadro resolve as cores localmente, sem tocar no tema global nem no painel.
 *
 * Largura: o quadro tem a largura simulada e um `ThemeProvider` aninhado troca os breakpoints
 * (ver `breakpointsParaQuadro`), de modo que os componentes mostrem o layout da largura simulada.
 */
export function CanvasPreVisualizacao({ largura, tema, children }: CanvasPreVisualizacaoProps) {
  const quadro = useRef<HTMLDivElement>(null);
  const temaExterno = useTheme();
  const celular = largura === "celular";
  const nominal = celular ? LARGURA_CELULAR : LARGURA_DESKTOP_MAX;
  const [medida, setMedida] = useState<number | null>(null);
  const [janela, setJanela] = useState(larguraDaJanela);

  useEffect(() => {
    const no = quadro.current;
    if (!no) return undefined;
    const medir = () => {
      setMedida(Math.round(no.getBoundingClientRect().width));
      setJanela(larguraDaJanela());
    };
    medir();
    window.addEventListener("resize", medir);
    const observador = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(medir);
    observador?.observe(no);
    return () => {
      window.removeEventListener("resize", medir);
      observador?.disconnect();
    };
  }, [largura]);

  // Sem medida (primeira pintura ou jsdom), usa a largura nominal; nunca maior que a janela.
  const larguraQuadro = medida && medida > 0 ? medida : Math.min(nominal, janela);

  // Função como `theme`: o MUI a trata como tema completo e não cria um segundo CssVarsProvider.
  const temaDoQuadro = useMemo(
    () => (): Theme => ({
      ...temaExterno,
      breakpoints: breakpointsParaQuadro(temaExterno.breakpoints, janela, larguraQuadro),
    }),
    [temaExterno, janela, larguraQuadro],
  );

  return (
    <Box
      data-testid="canvas-previa"
      sx={{ bgcolor: ax.surfaceSunken, px: { xs: 1, sm: 3 }, py: { xs: 2, sm: 4 }, minWidth: 0 }}
    >
      <Box
        ref={quadro}
        data-testid="quadro-previa"
        data-theme={tema === "escuro" ? "dark" : "light"}
        data-largura={largura}
        sx={{
          mx: "auto",
          width: "100%",
          maxWidth: celular ? LARGURA_CELULAR : LARGURA_DESKTOP_MAX,
          overflow: "hidden",
          isolation: "isolate",
          bgcolor: ax.bg,
          color: ax.text,
          borderRadius: celular ? "16px" : "4px",
          boxShadow: `0 8px 32px ${ax.shadow}`,
        }}
      >
        <ThemeProvider theme={temaDoQuadro}>{children}</ThemeProvider>
      </Box>
    </Box>
  );
}
