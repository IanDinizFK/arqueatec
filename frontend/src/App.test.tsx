import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppRoutes } from "./App";

vi.mock("./features/queimadas/api/queimadas-api", () => ({
  obterPainel: vi.fn().mockResolvedValue({
    territorio: { tipo: "BRASIL", id: "BR", nome: "Brasil" },
    janela: { dias: 30, inicio: "2026-08-11", fim: "2026-09-10" },
    atualizacao: { data: "2026-09-10", desatualizado: false },
    focos: { total: 100, mediaDiaria: 3.33, variacaoPercentual: 0 },
    mediasAmbientais: {
      riscoFogo: { valor: 0.5, unidade: "0-1", amostras: 100 },
      frp: { valor: 30, unidade: "MW", amostras: 100 },
      precipitacao: { valor: 2.0, unidade: "mm", amostras: 100 },
      diasSemChuva: { valor: 10, unidade: "dias", amostras: 100 },
    },
    areaQueimada: { hectares: 1000, inicio: "2026-08-01", fim: "2026-08-31", fonte: "MapBiomas" },
    serieDiaria: [],
    rankingMunicipios: [],
    metodologia: { sateliteReferencia: "AQUA", areaQueimadaMetodologia: "MapBiomas", atribuicao: "INPE" },
  }),
  listarEstados: vi.fn().mockResolvedValue({
    janela: { inicio: "2026-08-11", fim: "2026-09-10" },
    itens: [],
    atualizacao: { data: "2026-09-10", desatualizado: false },
  }),
  listarMunicipiosDeEstado: vi.fn().mockResolvedValue({
    janela: { inicio: "2026-08-11", fim: "2026-09-10" },
    itens: [],
    atualizacao: { data: "2026-09-10", desatualizado: false },
  }),
  consultarFocos: vi.fn().mockResolvedValue({
    type: "FeatureCollection",
    totalFocos: 0,
    agrupado: false,
    features: [],
  }),
}));

vi.mock("./features/noticias/api", () => ({
  listarNoticias: vi.fn().mockResolvedValue({
    content: [],
    page: 0,
    size: 4,
    totalElements: 0,
    totalPages: 0,
    first: true,
    last: true,
  }),
  buscarNoticia: vi.fn().mockResolvedValue({
    publicId: "7d1f0a76-0000-4000-8000-000000000001",
    slug: "noticia-missao-espanha",
    tag: "Expansão Global",
    titulo: "Missão Global.PE Espanha: Arqueatec Leva NoFire à Europa",
    resumo: "Resumo da missão.",
    conteudo: "Primeiro parágrafo.\nSegundo parágrafo.",
    dataPublicacao: "2026-08-12T12:00:00Z",
    formatoConteudo: "TEXTO",
    imagensConteudo: [],
  }),
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
  },
});

function renderWithProviders(initialEntries: string[]) {
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("App routing integration", () => {
  it("deve renderizar a página inicial na rota '/'", () => {
    renderWithProviders(["/"]);

    expect(screen.getByRole("main")).toBeInTheDocument();
  });

  it("deve renderizar a página inicial na rota '/home'", () => {
    renderWithProviders(["/home"]);

    expect(screen.getByRole("main")).toBeInTheDocument();
  });

  it("deve renderizar a página Quem Somos em '/quem-somos'", () => {
    renderWithProviders(["/quem-somos"]);

    expect(
      screen.getByRole("heading", { level: 1, name: "Quem Somos" })
    ).toBeInTheDocument();
  });

  it("deve renderizar a página Tecnologia Exclusiva em '/tecnologia-exclusiva'", () => {
    renderWithProviders(["/tecnologia-exclusiva"]);

    expect(
      screen.getByRole("heading", { level: 1, name: "Tecnologia Exclusiva" })
    ).toBeInTheDocument();
  });

  it("deve renderizar a página Resultados em Campo em '/resultados-em-campo'", () => {
    renderWithProviders(["/resultados-em-campo"]);

    expect(
      screen.getByRole("heading", { level: 1, name: "Do laboratório para o campo" })
    ).toBeInTheDocument();
  });

  it("deve renderizar a página Fale com a Arqueatec em '/fale-com-a-arqueatec'", () => {
    renderWithProviders(["/fale-com-a-arqueatec"]);

    expect(
      screen.getByRole("heading", { level: 1, name: "Fale com a Arqueatec" })
    ).toBeInTheDocument();
  });

  it("deve renderizar a página Painel de Queimadas no Brasil em '/queimadas' com heading H1 próprio", async () => {
    renderWithProviders(["/queimadas"]);

    // Esperar pelo loading ou conteúdo
    expect(screen.getByRole("status", { name: /carregando painel de queimadas no brasil/i })).toBeInTheDocument();

    expect(
      await screen.findByRole("heading", { level: 1, name: /queimadas/i }, { timeout: 10000 })
    ).toBeInTheDocument();
  }, 15000);

  it("deve renderizar o detalhe de uma notícia publicada vinda da API", async () => {
    renderWithProviders(["/noticias/noticia-missao-espanha"]);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /missão global\.pe espanha/i,
      })
    ).toBeInTheDocument();
  });

  it("deve renderizar a página 404 para rota desconhecida sem redirecionamento silencioso", () => {
    renderWithProviders(["/rota-inexistente-12345"]);

    expect(
      screen.getByRole("heading", { level: 1, name: "Página não encontrada" })
    ).toBeInTheDocument();
    expect(screen.getByText(/404 · não encontrado/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /ir para a página inicial/i })
    ).toBeInTheDocument();
  });
});
