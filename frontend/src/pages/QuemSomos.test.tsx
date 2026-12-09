import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect } from "vitest";
import QuemSomos from "./QuemSomos";

describe("QuemSomos page component", () => {
  it("deve renderizar o título principal H1 e o eyebrow institucional", () => {
    render(
      <MemoryRouter>
        <QuemSomos />
      </MemoryRouter>
    );

    const mainHeading = screen.getByRole("heading", { level: 1 });
    expect(mainHeading).toBeInTheDocument();
    expect(mainHeading).toHaveTextContent(/quem somos/i);

    expect(screen.getByText(/ciência de fronteira/i)).toBeInTheDocument();
  });

  it("deve renderizar os blocos narrativos e pilares institucionais com headings semânticos (AC-001, AC-004)", () => {
    render(
      <MemoryRouter>
        <QuemSomos />
      </MemoryRouter>
    );

    // H2 da trajetória
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: /nossa trajetória e compromisso/i,
      })
    ).toBeInTheDocument();

    // H3 dos blocos narrativos
    expect(
      screen.getByRole("heading", { level: 3, name: /origem e propósito institucional/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: /rigor científico e desenvolvimento próprio/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: /responsabilidade ecológica e segurança operacional/i,
      })
    ).toBeInTheDocument();

    // Pilares
    expect(
      screen.getByRole("heading", { level: 3, name: /pilares da atuação arqueatec/i })
    ).toBeInTheDocument();
  });

  it("deve renderizar os cartões dos integrantes autorizados com nome, cargo e credenciais (AC-002, AC-004)", () => {
    render(
      <MemoryRouter>
        <QuemSomos />
      </MemoryRouter>
    );

    // H2 da equipe
    expect(
      screen.getByRole("heading", { level: 2, name: /liderança e corpo técnico/i })
    ).toBeInTheDocument();

    // José Yago Rodrigues (CEO da Arqueatec e Doutor em Ciência de Materiais)
    expect(
      screen.getByRole("heading", { level: 3, name: /josé yago rodrigues/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/ceo & fundador/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/doutor em ciência de materiais/i).length).toBeGreaterThanOrEqual(1);

    // Link público para LinkedIn do Dr. José Yago Rodrigues
    const linkedInLink = screen.getByRole("link", {
      name: /perfil de (dr\. )?josé yago rodrigues no linkedin/i,
    });
    expect(linkedInLink).toBeInTheDocument();
    expect(linkedInLink).toHaveAttribute("href", "https://www.linkedin.com/in/jose-yago-rodrigues-b39a224a/");

    // Link público para Lattes (Brenda Violane ou Dra. Ilária Martina)
    const lattesLink = screen.getByRole("link", {
      name: /currículo lattes de brenda violane/i,
    });
    expect(lattesLink).toBeInTheDocument();
    expect(lattesLink).toHaveAttribute("href", "http://lattes.cnpq.br/6819005894179919");

    // Outros integrantes
    expect(
      screen.getByRole("heading", { level: 3, name: /severino alves/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: /currículo lattes de prof\. dr\. severino alves júnior/i,
      })
    ).toHaveAttribute("href", "http://lattes.cnpq.br/9563158536061549");

    expect(
      screen.getByRole("heading", { level: 3, name: /brenda violane/i })
    ).toBeInTheDocument();

    // Não deve conter termos provisórios legados
    expect(screen.queryByText(/nome do co-ceo/i)).toBeNull();
  });

  it("deve conter CTAs válidos para Tecnologia Exclusiva, Resultados em Campo e Contato (AC-006)", () => {
    render(
      <MemoryRouter>
        <QuemSomos />
      </MemoryRouter>
    );

    const techCta = screen.getByRole("link", {
      name: /ver tecnologia exclusiva nofire/i,
    });
    expect(techCta).toBeInTheDocument();
    expect(techCta).toHaveAttribute("href", "/tecnologia-exclusiva");

    const resultsCta = screen.getByRole("link", {
      name: /ver resultados em campo/i,
    });
    expect(resultsCta).toBeInTheDocument();
    expect(resultsCta).toHaveAttribute("href", "/resultados-em-campo");

    const contactCta = screen.getByRole("link", {
      name: /fale com a arqueatec/i,
    });
    expect(contactCta).toBeInTheDocument();
    expect(contactCta).toHaveAttribute("href", "/fale-com-a-arqueatec");
  });
});
