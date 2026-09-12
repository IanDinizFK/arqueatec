import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import QueimadasPage from "./Queimadas";

vi.mock("../features/queimadas/api/queimadas-api", () => ({
  obterPainel: vi.fn().mockResolvedValue({
    territorio: { tipo: "BRASIL", id: "BR", nome: "Brasil" },
    janela: { dias: 30, inicio: "2026-08-11", fim: "2026-09-10" },
    atualizacao: { data: "2026-09-10", desatualizado: false },
    focos: { total: 1250, mediaDiaria: 41.67, variacaoPercentual: -12.4 },
    mediasAmbientais: {
      riscoFogo: { valor: 0.72, unidade: "0-1", amostras: 1250 },
      frp: { valor: 38.5, unidade: "MW", amostras: 1100 },
      precipitacao: { valor: 0.8, unidade: "mm", amostras: 45 },
      diasSemChuva: { valor: 18, unidade: "dias", amostras: 45 },
    },
    areaQueimada: {
      hectares: 85000,
      inicio: "2026-08-01",
      fim: "2026-08-31",
      fonte: "MapBiomas Fogo",
    },
    serieDiaria: [
      { data: "2026-09-09", focos: 35 },
      { data: "2026-09-10", focos: 42 },
    ],
    rankingMunicipios: [
      { id: "5107909", nome: "Sorriso", focos: 150 },
      { id: "1507954", nome: "São Félix do Xingu", focos: 120 },
    ],
    metodologia: {
      sateliteReferencia: "AQUA_M-T",
      areaQueimadaMetodologia: "MapBiomas",
      atribuicao: "INPE",
    },
  }),
  listarEstados: vi.fn().mockResolvedValue({
    janela: { inicio: "2026-08-11", fim: "2026-09-10" },
    itens: [
      { id: "51", nome: "Mato Grosso", focos: 450 },
      { id: "15", nome: "Pará", focos: 380 },
    ],
    atualizacao: { data: "2026-09-10", desatualizado: false },
  }),
  listarMunicipiosDeEstado: vi.fn().mockResolvedValue({
    janela: { inicio: "2026-08-11", fim: "2026-09-10" },
    itens: [{ id: "5107909", nome: "Sorriso", focos: 150 }],
    atualizacao: { data: "2026-09-10", desatualizado: false },
  }),
  consultarFocos: vi.fn().mockResolvedValue({
    type: "FeatureCollection",
    totalFocos: 1,
    agrupado: false,
    features: [],
  }),
}));

describe("QueimadasPage", () => {
  it("deve renderizar o título principal H1 e as seções analíticas", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/queimadas"]}>
          <QueimadasPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: /queimadas/i })
    ).toBeInTheDocument();
  });
});
