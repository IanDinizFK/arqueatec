import { render, screen } from "@testing-library/react";
import { ThemeProvider, createTheme, useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { afterEach, describe, expect, it, vi } from "vitest";
import { breakpointsParaQuadro } from "./breakpointsQuadro";
import { CanvasPreVisualizacao, LARGURA_CELULAR } from "./CanvasPreVisualizacao";

function Sonda() {
  const tema = useTheme();
  return (
    <p data-testid="sonda">
      {tema.breakpoints.up("sm")}|{tema.breakpoints.down("md")}|{tema.breakpoints.values.lg}
    </p>
  );
}

function JanelaDe(largura: number) {
  vi.stubGlobal("innerWidth", largura);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CanvasPreVisualizacao", () => {
  it("coloca o conteúdo num quadro centrado sobre o fundo rebaixado", () => {
    render(
      <CanvasPreVisualizacao largura="desktop" tema="claro">
        <p>Conteúdo</p>
      </CanvasPreVisualizacao>,
    );

    expect(screen.getByTestId("canvas-previa")).toContainElement(screen.getByTestId("quadro-previa"));
    expect(screen.getByTestId("quadro-previa")).toContainElement(screen.getByText("Conteúdo"));
  });

  it("tema escuro e claro escopam data-theme só no quadro, sem tocar no <html>", () => {
    const { rerender } = render(
      <CanvasPreVisualizacao largura="desktop" tema="escuro">
        <p>Conteúdo</p>
      </CanvasPreVisualizacao>,
    );
    const quadro = screen.getByTestId("quadro-previa");

    expect(quadro).toHaveAttribute("data-theme", "dark");
    expect(document.documentElement).not.toHaveAttribute("data-theme");

    rerender(
      <CanvasPreVisualizacao largura="desktop" tema="claro">
        <p>Conteúdo</p>
      </CanvasPreVisualizacao>,
    );
    expect(screen.getByTestId("quadro-previa")).toHaveAttribute("data-theme", "light");
  });

  it("celular limita o quadro a 390 px; desktop não", () => {
    const { rerender } = render(
      <CanvasPreVisualizacao largura="celular" tema="claro">
        <p>Conteúdo</p>
      </CanvasPreVisualizacao>,
    );
    expect(screen.getByTestId("quadro-previa")).toHaveStyle({ maxWidth: `${LARGURA_CELULAR}px` });
    expect(screen.getByTestId("quadro-previa")).toHaveAttribute("data-largura", "celular");

    rerender(
      <CanvasPreVisualizacao largura="desktop" tema="claro">
        <p>Conteúdo</p>
      </CanvasPreVisualizacao>,
    );
    expect(screen.getByTestId("quadro-previa")).toHaveStyle({ maxWidth: "1440px" });
  });

  it("celular: breakpoints de sm para cima ficam fora do alcance da janela", () => {
    JanelaDe(1280);
    render(
      <CanvasPreVisualizacao largura="celular" tema="claro">
        <Sonda />
      </CanvasPreVisualizacao>,
    );

    // deslocamento = 1280 - 390 = 890: sm = 600 + 890
    expect(screen.getByTestId("sonda")).toHaveTextContent("@media (min-width:1490px)|@media (max-width:1789.95px)|1200");
  });

  it("não altera o tema fora do quadro", () => {
    JanelaDe(1280);
    render(
      <>
        <Sonda />
        <CanvasPreVisualizacao largura="celular" tema="claro">
          <p>Dentro</p>
        </CanvasPreVisualizacao>
      </>,
    );

    expect(screen.getByTestId("sonda")).toHaveTextContent("@media (min-width:600px)|@media (max-width:899.95px)|1200");
  });

  it("useMediaQuery com breakpoints do quadro reflete o layout simulado (mobile no celular)", () => {
    JanelaDe(1280);
    const consultas: string[] = [];
    vi.stubGlobal("matchMedia", (consulta: string) => {
      consultas.push(consulta);
      return { matches: false, media: consulta, addEventListener: () => undefined, removeEventListener: () => undefined };
    });
    function Consulta() {
      const tema = useTheme();
      useMediaQuery(tema.breakpoints.up("md"));
      return null;
    }

    render(
      <CanvasPreVisualizacao largura="celular" tema="claro">
        <Consulta />
      </CanvasPreVisualizacao>,
    );

    expect(consultas).toContain("(min-width:1790px)");
  });

  it("funciona dentro de um tema com variáveis CSS, preservando as cores do tema externo", () => {
    const externo = createTheme({ cssVariables: { colorSchemeSelector: "[data-theme='%s']" }, colorSchemes: { light: true, dark: true } });
    function Cor() {
      const tema = useTheme();
      return <p data-testid="cor">{tema.vars ? "vars" : "sem-vars"}</p>;
    }

    render(
      <ThemeProvider theme={externo}>
        <CanvasPreVisualizacao largura="celular" tema="escuro">
          <Cor />
        </CanvasPreVisualizacao>
      </ThemeProvider>,
    );

    expect(screen.getByTestId("cor")).toHaveTextContent("vars");
  });
});

describe("breakpointsParaQuadro", () => {
  const base = createTheme().breakpoints;

  it("sem diferença entre janela e quadro, mantém os limites originais", () => {
    const igual = breakpointsParaQuadro(base, 1024, 1024);

    expect(igual.up("md")).toBe(base.up("md"));
    expect(igual.values).toEqual(base.values);
  });

  it("desloca os limites pela diferença e preserva values para o Container", () => {
    const deslocado = breakpointsParaQuadro(base, 1500, 700);

    expect(deslocado.up("md")).toBe("@media (min-width:1700px)");
    expect(deslocado.values.lg).toBe(1200);
  });

  it("nunca desloca para baixo quando o quadro parece maior que a janela", () => {
    expect(breakpointsParaQuadro(base, 500, 800).up("sm")).toBe(base.up("sm"));
  });
});
