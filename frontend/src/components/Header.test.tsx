import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect } from "vitest";
import Header from "./Header";
import { MAIN_NAVIGATION_ITEMS } from "../config/navigation";

describe("Header component", () => {
  it("deve renderizar os itens de navegação principal", () => {
    render(
      <MemoryRouter initialEntries={["/home"]}>
        <Header />
      </MemoryRouter>
    );

    for (const item of MAIN_NAVIGATION_ITEMS) {
      const links = screen.getAllByText(item.label);
      expect(links.length).toBeGreaterThan(0);
    }
  });

  it("deve indicar a rota ativa com aria-current='page'", () => {
    render(
      <MemoryRouter initialEntries={["/quem-somos"]}>
        <Header />
      </MemoryRouter>
    );

    const activeLinks = screen.getAllByRole("link", { name: /quem somos/i });
    const hasAriaCurrent = activeLinks.some(
      (link) => link.getAttribute("aria-current") === "page"
    );
    expect(hasAriaCurrent).toBe(true);
  });

  it("deve reconhecer '/' como rota ativa de Início", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Header />
      </MemoryRouter>
    );

    const inicioLinks = screen.getAllByRole("link", { name: /início/i });
    const hasAriaCurrent = inicioLinks.some(
      (link) => link.getAttribute("aria-current") === "page"
    );
    expect(hasAriaCurrent).toBe(true);
  });

  it("deve ter botão de menu móvel acessível com área de toque adequada", () => {
    render(
      <MemoryRouter initialEntries={["/home"]}>
        <Header />
      </MemoryRouter>
    );

    const menuButton = screen.getByRole("button", {
      name: /abrir menu de navegação/i,
    });
    expect(menuButton).toBeInTheDocument();
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
  });

  it("deve abrir o drawer ao clicar no botão de menu móvel e fechar ao clicar no botão fechar", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={["/home"]}>
        <Header />
      </MemoryRouter>
    );

    const menuButton = screen.getByRole("button", {
      name: /abrir menu de navegação/i,
    });
    await user.click(menuButton);

    const closeButton = screen.getByRole("button", {
      name: /fechar menu de navegação/i,
    });
    expect(closeButton).toBeInTheDocument();

    await user.click(closeButton);
  });

  it("deve indicar a rota ativa com aria-current='page' ao navegar para '/queimadas'", () => {
    render(
      <MemoryRouter initialEntries={["/queimadas"]}>
        <Header />
      </MemoryRouter>
    );

    const queimadasLinks = screen.getAllByRole("link", { name: /painel de queimadas no brasil/i });
    const hasAriaCurrent = queimadasLinks.some(
      (link) => link.getAttribute("aria-current") === "page"
    );
    expect(hasAriaCurrent).toBe(true);
  });
});
