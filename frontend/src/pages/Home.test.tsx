import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect } from "vitest";
import Home from "./Home";
import { HOME_APPROVED_CONTENT } from "../features/home/home-content";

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

  it("deve renderizar todas as seções obrigatórias: Benefícios, Certificações, Como Funciona, Parceiros e Notícias", () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    // 2. Benefícios
    expect(
      screen.getByRole("heading", { level: 2, name: /benefícios da tecnologia nofire/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Biodegradável & atóxico/i)).toBeInTheDocument();
    expect(screen.getByText(/economia de até -63% de água/i)).toBeInTheDocument();

    // 3. Certificações
    expect(
      screen.getByRole("heading", { level: 2, name: /certificações & validações técnicas/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/certificação abnt nbr 17044/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/abnt nbr 12713/i)).toBeInTheDocument();

    // 4. Como Funciona
    expect(
      screen.getByRole("heading", { level: 2, name: /como funciona o nofire/i })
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
      screen.getByRole("heading", { level: 2, name: /notícias & novidades/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /artigo anterior/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /próximo artigo/i })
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

  it("deve garantir que todos os links internos da home apontem para destinos válidos", () => {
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
      ...HOME_APPROVED_CONTENT.news.map((noticia) => `/noticias/${noticia.id}`),
    ];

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
