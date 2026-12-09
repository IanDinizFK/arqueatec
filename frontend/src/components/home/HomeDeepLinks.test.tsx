import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect } from "vitest";
import { HomeDeepLinks } from "./HomeDeepLinks";

describe("HomeDeepLinks component", () => {
  it("deve renderizar o destaque de campo com link para '/resultados-em-campo'", () => {
    render(
      <MemoryRouter>
        <HomeDeepLinks />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", {
        level: 3,
        name: /NoFire no III Estágio de Combate a Incêndio Florestal/i,
      })
    ).toBeInTheDocument();

    const campoLink = screen.getByRole("link", {
      name: /ver registro e vídeo/i,
    });
    expect(campoLink).toBeInTheDocument();
    expect(campoLink).toHaveAttribute("href", "/resultados-em-campo");
  });

  it("deve renderizar o bloco de conexão com link válido para '/fale-com-a-arqueatec'", () => {
    render(
      <MemoryRouter>
        <HomeDeepLinks />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", {
        level: 3,
        name: /pronto para proteger sua operação com o nofire/i,
      })
    ).toBeInTheDocument();

    const contactLink = screen.getByRole("link", {
      name: /fale com a arqueatec/i,
    });
    expect(contactLink).toBeInTheDocument();
    expect(contactLink).toHaveAttribute("href", "/fale-com-a-arqueatec");
  });
});
