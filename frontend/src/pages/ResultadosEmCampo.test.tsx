import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect } from "vitest";
import ResultadosEmCampo from "./ResultadosEmCampo";

describe("ResultadosEmCampo page component", () => {
  it("deve renderizar o título principal H1 e o badge institucional", () => {
    render(
      <MemoryRouter>
        <ResultadosEmCampo />
      </MemoryRouter>
    );

    const mainHeading = screen.getByRole("heading", { level: 1 });
    expect(mainHeading).toBeInTheDocument();
    expect(mainHeading).toHaveTextContent(/resultados em campo/i);

    expect(screen.getByText(/transparência metodológica & rigor técnico/i)).toBeInTheDocument();
  });

  it("deve renderizar os registros aprovados com protocolo antes do resultado (AC-001, AC-002)", () => {
    render(
      <MemoryRouter>
        <ResultadosEmCampo />
      </MemoryRouter>
    );

    // Seção H2
    expect(
      screen.getByRole("heading", { level: 2, name: /protocolos de campo autorizados/i })
    ).toBeInTheDocument();

    // H3 dos registros
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: /demonstração controlada em faixa de aceiro de biomassa/i,
      })
    ).toBeInTheDocument();

    // Protocolos explícitos (cenário, método, limitações)
    expect(screen.getAllByText(/cenário & condições do terreno/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/método de aplicação/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/limitações e condições de interpretação/i).length).toBeGreaterThan(0);

    // Tipos textuais explícitos (não apenas cor)
    expect(screen.getByText("Demonstração Controlada")).toBeInTheDocument();
    expect(screen.getAllByText("Teste Padronizado").length).toBeGreaterThanOrEqual(1);
  });

  it("não deve renderizar iframes de vídeo quebrados ou com VIDEO_ID (AC-004, AC-005)", () => {
    const { container } = render(
      <MemoryRouter>
        <ResultadosEmCampo />
      </MemoryRouter>
    );

    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.queryByText(/VIDEO_ID/i)).toBeNull();
  });

  it("deve renderizar o estado de homologação audiovisual neutro (AC-005)", () => {
    render(
      <MemoryRouter>
        <ResultadosEmCampo />
      </MemoryRouter>
    );

    expect(screen.getByText(/registros audiovisuais em validação técnica/i)).toBeInTheDocument();
    expect(screen.getByText(/publicação condicionada à homologação técnica formal/i)).toBeInTheDocument();
  });

  it("deve conter CTA para Fale com a Arqueatec e Tecnologia Exclusiva (AC-006)", () => {
    render(
      <MemoryRouter>
        <ResultadosEmCampo />
      </MemoryRouter>
    );

    const contatoCta = screen.getByRole("link", {
      name: /fale com a arqueatec/i,
    });
    expect(contatoCta).toBeInTheDocument();
    expect(contatoCta).toHaveAttribute("href", "/fale-com-a-arqueatec");

    const techCta = screen.getByRole("link", {
      name: /tecnologia exclusiva nofire/i,
    });
    expect(techCta).toBeInTheDocument();
    expect(techCta).toHaveAttribute("href", "/tecnologia-exclusiva");
  });
});
