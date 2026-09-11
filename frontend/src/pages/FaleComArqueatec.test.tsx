import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import FaleComArqueatec from "./FaleComArqueatec";
import { CONTACT_INFO } from "../config/navigation";

describe("FaleComArqueatec page component", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("deve renderizar o título H1 e o chip de Canais Oficiais de Contato", () => {
    render(
      <MemoryRouter>
        <FaleComArqueatec />
      </MemoryRouter>
    );

    const mainHeading = screen.getByRole("heading", { level: 1 });
    expect(mainHeading).toBeInTheDocument();
    expect(mainHeading).toHaveTextContent(/fale com a arqueatec/i);

    expect(screen.getByText(/canais oficiais de contato/i)).toBeInTheDocument();
  });

  it("deve declarar formalmente a experiência de Privacidade e Transparência (AC-001)", () => {
    render(
      <MemoryRouter>
        <FaleComArqueatec />
      </MemoryRouter>
    );

    // Badge e declaração
    expect(screen.getByText(/privacidade por padrão/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: /contato direto sem intermediários ou coleta oculta/i,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/esta página não contém formulários de captura/i)
    ).toBeInTheDocument();
  });

  it("deve disponibilizar todos os 3 canais oficiais confirmados com seus respectivos links (AC-002)", () => {
    render(
      <MemoryRouter>
        <FaleComArqueatec />
      </MemoryRouter>
    );

    // E-mail
    const emailLink = screen.getByRole("link", {
      name: new RegExp(`enviar e-mail para ${CONTACT_INFO.email}`, "i"),
    });
    expect(emailLink).toBeInTheDocument();
    expect(emailLink.getAttribute("href")).toContain(`mailto:${CONTACT_INFO.email}`);

    // LinkedIn
    const linkedinLink = screen.getByRole("link", {
      name: /perfil oficial da arqueatec no linkedin/i,
    });
    expect(linkedinLink).toBeInTheDocument();
    expect(linkedinLink).toHaveAttribute("href", CONTACT_INFO.linkedin);

    // Instagram
    const instagramLink = screen.getByRole("link", {
      name: /perfil oficial da arqueatec no instagram/i,
    });
    expect(instagramLink).toBeInTheDocument();
    expect(instagramLink).toHaveAttribute("href", CONTACT_INFO.instagram);
  });

  it("links externos devem ter target=_blank e rel=noopener noreferrer (AC-003)", () => {
    render(
      <MemoryRouter>
        <FaleComArqueatec />
      </MemoryRouter>
    );

    const linkedinLink = screen.getByRole("link", {
      name: /perfil oficial da arqueatec no linkedin/i,
    });
    expect(linkedinLink).toHaveAttribute("target", "_blank");
    expect(linkedinLink).toHaveAttribute("rel", "noopener noreferrer");

    const instagramLink = screen.getByRole("link", {
      name: /perfil oficial da arqueatec no instagram/i,
    });
    expect(instagramLink).toHaveAttribute("target", "_blank");
    expect(instagramLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("deve renderizar o formulário de contato com todos os campos estruturados (Nome, Sobrenome, E-mail, Telefone, Solicitante, Motivo, Produto, Mensagem, Consentimento e Enviar)", () => {
    render(
      <MemoryRouter>
        <FaleComArqueatec />
      </MemoryRouter>
    );

    // Formulário de contato
    expect(screen.getByRole("heading", { level: 2, name: /formulário de contato/i })).toBeInTheDocument();

    // Campos de entrada via roles acessíveis
    expect(screen.getByRole("textbox", { name: /^nome/i })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /sobrenome/i })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /localização\/uf/i })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /e-mail/i })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /telefone/i })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /solicitante/i })).toBeInTheDocument();
    expect(screen.getByText(/motivo do contato/i)).toBeInTheDocument();
    expect(screen.getByText(/^produto$/i)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /mensagem/i })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /eu dou meu consentimento/i })).toBeInTheDocument();

    // Botão Enviar
    const submitBtn = screen.getByRole("button", { name: /enviar/i });
    expect(submitBtn).toBeInTheDocument();
  });

  it("deve validar campos obrigatórios ao submeter formulário em branco", async () => {
    render(
      <MemoryRouter>
        <FaleComArqueatec />
      </MemoryRouter>
    );

    const submitBtn = screen.getByRole("button", { name: /enviar/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/por favor, informe seu nome/i)).toBeInTheDocument();
      expect(screen.getByText(/por favor, informe seu sobrenome/i)).toBeInTheDocument();
      expect(screen.getByText(/por favor, informe seu e-mail/i)).toBeInTheDocument();
      expect(screen.getByText(/por favor, informe seu telefone/i)).toBeInTheDocument();
      expect(screen.getByText(/é necessário confirmar o consentimento/i)).toBeInTheDocument();
    });
  });

  it("deve permitir copiar o endereço de e-mail e exibir feedback (AC-003, AC-005)", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    });

    render(
      <MemoryRouter>
        <FaleComArqueatec />
      </MemoryRouter>
    );

    const copyBtn = screen.getByRole("button", {
      name: new RegExp(`copiar endereço ${CONTACT_INFO.email}`, "i"),
    });
    expect(copyBtn).toBeInTheDocument();

    fireEvent.click(copyBtn);

    expect(writeTextMock).toHaveBeenCalledWith(CONTACT_INFO.email);
    await waitFor(() => {
      expect(screen.getAllByText(/copiado/i).length).toBeGreaterThan(0);
    });
  });

  it("deve conter links de navegação para Início e Tecnologia NoFire", () => {
    render(
      <MemoryRouter>
        <FaleComArqueatec />
      </MemoryRouter>
    );

    const homeLink = screen.getByRole("link", { name: /voltar ao início/i });
    expect(homeLink).toBeInTheDocument();
    expect(homeLink).toHaveAttribute("href", "/home");

    const techLink = screen.getByRole("link", { name: /tecnologia nofire/i });
    expect(techLink).toBeInTheDocument();
    expect(techLink).toHaveAttribute("href", "/tecnologia-exclusiva");
  });
});
