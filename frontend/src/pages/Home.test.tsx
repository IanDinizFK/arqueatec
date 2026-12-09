import { render as renderRtl, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { ReactElement } from "react";
import { beforeEach, describe, it, expect, vi } from "vitest";
import Home from "./Home";
import { noticiaDto, paginaDto, SLUGS_EXEMPLO } from "../features/noticias/noticias.fixtures";

const apiMock = vi.hoisted(() => ({ listarNoticias: vi.fn(), buscarNoticia: vi.fn() }));
vi.mock("../features/noticias/api", () => apiMock);

const render = (ui: ReactElement) =>
  renderRtl(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {ui}
    </QueryClientProvider>,
  );

beforeEach(() => {
  apiMock.listarNoticias.mockReset();
  apiMock.listarNoticias.mockResolvedValue(paginaDto(SLUGS_EXEMPLO.map((slug) => noticiaDto(slug))));
});

describe("Home page component", () => {
  it("deve renderizar o hero com heading H1 principal, contexto de queimadas e CTAs", () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    const mainHeading = screen.getByRole("heading", { level: 1 });
    expect(mainHeading).toBeInTheDocument();
    expect(mainHeading).toHaveTextContent(/nofire/i);

    // Contexto de queimadas e hectares no Brasil
    expect(
      screen.getByText(/o desafio nacional das queimadas no brasil/i)
    ).toBeInTheDocument();

    // Botões CTA na Hero foram removidos a pedido do usuário
    expect(
      screen.queryByRole("link", { name: /conheça a tecnologia nofire/i })
    ).toBeNull();
  });

  it("deve renderizar todas as seções obrigatórias: Benefícios, Certificações, Como Funciona, Parceiros e Notícias", async () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    // 2. Benefícios
    expect(
      screen.getByRole("heading", { level: 2, name: /tecnologia para proteger operações reais/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Biodegradável & atóxico/i)).toBeInTheDocument();
    expect(screen.getByText(/economia de até -63% de água/i)).toBeInTheDocument();

    // 3. Certificações
    expect(
      screen.getByRole("heading", { level: 2, name: /rigor técnico em cada etapa/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/certificação abnt nbr 17044/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/abnt nbr 12713/i)).toBeInTheDocument();

    // 4. Como Funciona
    expect(
      screen.getByRole("heading", { level: 2, name: /do aceiro à barreira ativa/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/formação da película nanométrica/i)).toBeInTheDocument();

    // 5. Parceiros
    expect(
      screen.getByRole("heading", { level: 2, name: /parceiros & ecossistema de inovação/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText("UFPE").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Parque.Tec UFPE").length).toBeGreaterThanOrEqual(1);

    // 6. Notícias / Novidades
    expect(
      screen.getByRole("heading", { level: 2, name: /arqueatec em movimento/i })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: /artigo anterior/i })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: /próximo artigo/i })
    ).toBeInTheDocument();
  });

  it("não deve conter iframes, vídeos não autorizados ou números fictícios", () => {
    const { container } = render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector("video")).toBeNull();
    expect(screen.queryByText(/3420 t/i)).toBeNull();
  });

  it("deve garantir que todos os links internos da home apontem para destinos válidos", async () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    const validPaths = [
      "/tecnologia-exclusiva",
      "/fale-com-a-arqueatec",
      "/resultados-em-campo",
      "/quem-somos",
      ...SLUGS_EXEMPLO.map((slug) => `/noticias/${slug}`),
    ];

    await screen.findAllByRole("heading", { level: 3, name: /Título de noticia-missao-espanha/ });

    const links = screen.getAllByRole("link");
    expect(links.length).toBeGreaterThan(0);

    for (const link of links) {
      const href = link.getAttribute("href");
      if (href && href.startsWith("/")) {
        expect(validPaths).toContain(href);
      }
    }
  });
});
