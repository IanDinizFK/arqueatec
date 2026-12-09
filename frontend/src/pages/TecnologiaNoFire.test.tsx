import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect } from "vitest";
import TecnologiaNoFire from "./TecnologiaNoFire";

describe("TecnologiaNoFire page component", () => {
  it("deve renderizar o título principal H1 e o badge institucional", () => {
    render(
      <MemoryRouter>
        <TecnologiaNoFire />
      </MemoryRouter>
    );

    const mainHeading = screen.getByRole("heading", { level: 1 });
    expect(mainHeading).toBeInTheDocument();
    expect(mainHeading).toHaveTextContent(/tecnologia exclusiva/i);

    expect(screen.getByText(/ciência aplicada à proteção ativa nofire/i)).toBeInTheDocument();
    expect(screen.getByText(/barreiras retardantes e inibir o avanço do fogo/i)).toBeInTheDocument();
    expect(screen.getByText(/tecnologia patenteada & rigor científico/i)).toBeInTheDocument();
  });

  it("deve renderizar os três blocos temáticos com headings H2 distintos (AC-001)", () => {
    render(
      <MemoryRouter>
        <TecnologiaNoFire />
      </MemoryRouter>
    );

    const h2Headings = screen.getAllByRole("heading", { level: 2 });
    expect(h2Headings.length).toBeGreaterThanOrEqual(3);

    // Bloco 1: Benefícios
    expect(
      screen.getByRole("heading", { level: 2, name: /benefícios tecnológicos e operacionais/i })
    ).toBeInTheDocument();

    // Bloco 2: Aplicações
    expect(
      screen.getByRole("heading", { level: 2, name: /aplicações estratégicas do nofire/i })
    ).toBeInTheDocument();

    // Bloco 3: Como Funciona
    expect(
      screen.getByRole("heading", { level: 2, name: /como a tecnologia nofire funciona/i })
    ).toBeInTheDocument();
  });

  it("deve exibir os itens com headings H3 semânticos (AC-004)", () => {
    render(
      <MemoryRouter>
        <TecnologiaNoFire />
      </MemoryRouter>
    );

    // Exemplo de benefício
    expect(
      screen.getByRole("heading", { level: 3, name: /inibição e retardo da combustão/i })
    ).toBeInTheDocument();

    // Exemplo de aplicação
    expect(
      screen.getByRole("heading", { level: 3, name: /proteção de lavouras/i })
    ).toBeInTheDocument();

    // Exemplo de etapa de funcionamento
    expect(
      screen.getByRole("heading", { level: 3, name: /1\. aplicação e formação de película/i })
    ).toBeInTheDocument();
  });

  it("deve conter CTAs com links válidos para Resultados em Campo e Contato (AC-003, AC-006)", () => {
    render(
      <MemoryRouter>
        <TecnologiaNoFire />
      </MemoryRouter>
    );

    const resultadosCta = screen.getByRole("link", {
      name: /ver resultados em campo/i,
    });
    expect(resultadosCta).toBeInTheDocument();
    expect(resultadosCta).toHaveAttribute("href", "/resultados-em-campo");

    const contatoCta = screen.getByRole("link", {
      name: /fale com a arqueatec/i,
    });
    expect(contatoCta).toBeInTheDocument();
    expect(contatoCta).toHaveAttribute("href", "/fale-com-a-arqueatec");
  });

  it("não deve renderizar vídeos, iframes ou métricas simuladas (AC-002, AC-003)", () => {
    const { container } = render(
      <MemoryRouter>
        <TecnologiaNoFire />
      </MemoryRouter>
    );

    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector("video")).toBeNull();
    expect(screen.queryByText(/99\.9%/i)).toBeNull();
  });

  it("não deve renderizar contêineres vazios de detalhe técnico", () => {
    const { container } = render(
      <MemoryRouter>
        <TecnologiaNoFire />
      </MemoryRouter>
    );

    expect(container.querySelectorAll("p:empty, span:empty")).toHaveLength(0);
  });
});
