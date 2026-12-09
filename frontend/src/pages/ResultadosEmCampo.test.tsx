import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import ResultadosEmCampo from "./ResultadosEmCampo";

const renderPage = () =>
  render(
    <MemoryRouter>
      <ResultadosEmCampo />
    </MemoryRouter>,
  );

describe("ResultadosEmCampo", () => {
  it("abre com uma narrativa editorial baseada em registros reais", () => {
    renderPage();

    expect(screen.getByRole("heading", { level: 1, name: /do laboratório para o campo/i })).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /aplicação do nofire em lavoura com pulverização mecanizada/i }),
    ).toHaveAttribute("src", "/assets/field/aplicacao-nofire.png");
    expect(screen.getAllByText(/3º comando regional/i).length).toBeGreaterThan(0);
    expect(screen.getByText("20")).toBeInTheDocument();
    expect(screen.getByText("< 7%")).toBeInTheDocument();
    expect(screen.getByText("> 35 °C")).toBeInTheDocument();
  });

  it("diferencia protocolo e demonstração com texto", () => {
    renderPage();

    expect(screen.getByText("Protocolo em campo")).toBeInTheDocument();
    expect(screen.getByText("Aplicação demonstrativa")).toBeInTheDocument();
    expect(screen.getAllByText(/como interpretar este registro/i)).toHaveLength(2);
  });

  it("não cria iframe antes da ação nem placeholder técnico", () => {
    const { container } = renderPage();

    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.queryByText(/VIDEO_ID/i)).toBeNull();
    expect(screen.getAllByText(/o player do youtube só é carregado após sua ação/i).length).toBeGreaterThan(0);
  });

  it("mantém origem, incubação e apoios identificados", () => {
    renderPage();

    expect(screen.getByText(/tecnologia desenvolvida na universidade federal de pernambuco/i)).toBeInTheDocument();
    expect(screen.getByText(/incubascience\/cetene/i)).toBeInTheDocument();
    expect(screen.getByText(/secti pernambuco, facepe, frontier tech hub/i)).toBeInTheDocument();
  });

  it("oferece caminhos para contato e tecnologia", () => {
    renderPage();

    expect(screen.getByRole("link", { name: /fale com a arqueatec/i })).toHaveAttribute("href", "/fale-com-a-arqueatec");
    expect(screen.getByRole("link", { name: /tecnologia exclusiva nofire/i })).toHaveAttribute("href", "/tecnologia-exclusiva");
  });
});
