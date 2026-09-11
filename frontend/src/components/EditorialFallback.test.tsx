import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { EditorialFallback } from "./EditorialFallback";

describe("EditorialFallback component", () => {
  it("deve renderizar o título e a mensagem com role='status' e aria-live='polite'", () => {
    render(
      <EditorialFallback
        title="Território em Homologação"
        message="Informações em processo de validação editorial."
        eyebrow="Aviso Institucional"
        id="test-fallback"
      />
    );

    const statusContainer = screen.getByRole("status");
    expect(statusContainer).toBeInTheDocument();
    expect(statusContainer).toHaveAttribute("aria-live", "polite");

    expect(
      screen.getByRole("heading", { level: 3, name: /território em homologação/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/informações em processo de validação editorial/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/aviso institucional/i)).toBeInTheDocument();
  });

  it("não deve renderizar elementos enganosos (iframes, gráficos ou métricas simuladas)", () => {
    const { container } = render(
      <EditorialFallback
        title="Conteúdo Pendente"
        message="Aguardando publicação."
      />
    );

    expect(container.querySelector("iframe")).toBeNull();
    expect(container.querySelector("video")).toBeNull();
    expect(screen.queryByText(/99%/i)).toBeNull();
    expect(screen.queryByText(/certificado/i)).toBeNull();
  });
});
