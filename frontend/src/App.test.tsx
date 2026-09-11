import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect } from "vitest";
import { AppRoutes } from "./App";

describe("App routing integration", () => {
  it("deve renderizar a página inicial na rota '/'", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(screen.getByRole("main")).toBeInTheDocument();
  });

  it("deve renderizar a página inicial na rota '/home'", () => {
    render(
      <MemoryRouter initialEntries={["/home"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(screen.getByRole("main")).toBeInTheDocument();
  });

  it("deve renderizar a página Quem Somos em '/quem-somos'", () => {
    render(
      <MemoryRouter initialEntries={["/quem-somos"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Quem Somos" })
    ).toBeInTheDocument();
  });

  it("deve renderizar a página Tecnologia Exclusiva em '/tecnologia-exclusiva'", () => {
    render(
      <MemoryRouter initialEntries={["/tecnologia-exclusiva"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Tecnologia Exclusiva" })
    ).toBeInTheDocument();
  });

  it("deve renderizar a página Resultados em Campo em '/resultados-em-campo'", () => {
    render(
      <MemoryRouter initialEntries={["/resultados-em-campo"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Resultados em Campo" })
    ).toBeInTheDocument();
  });

  it("deve renderizar a página Fale com a Arqueatec em '/fale-com-a-arqueatec'", () => {
    render(
      <MemoryRouter initialEntries={["/fale-com-a-arqueatec"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Fale com a Arqueatec" })
    ).toBeInTheDocument();
  });

  it("deve renderizar o detalhe de uma notícia publicada", () => {
    render(
      <MemoryRouter initialEntries={["/noticias/noticia-missao-espanha"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /missão global\.pe espanha/i,
      })
    ).toBeInTheDocument();
  });

  it("deve renderizar a página 404 para rota desconhecida sem redirecionamento silencioso", () => {
    render(
      <MemoryRouter initialEntries={["/rota-inexistente-12345"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Página não encontrada" })
    ).toBeInTheDocument();
    expect(screen.getByText(/erro 404/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /ir para a página inicial/i })
    ).toBeInTheDocument();
  });
});
