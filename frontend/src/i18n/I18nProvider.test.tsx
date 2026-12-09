import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "./I18nProvider";
import { useI18n } from "./useI18n";

function Probe() {
  const { locale, t, formatNumber } = useI18n();
  return (
    <>
      <output data-testid="locale">{locale}</output>
      <output data-testid="message">{t("nav.about")}</output>
      <output data-testid="number">{formatNumber(1234.5)}</output>
    </>
  );
}

describe("I18nProvider", () => {
  it("define html lang e expõe o catálogo ativo", () => {
    render(
      <MemoryRouter initialEntries={["/es/quem-somos"]}>
        <I18nProvider>
          <Probe />
        </I18nProvider>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("locale")).toHaveTextContent("es-ES");
    expect(screen.getByTestId("message")).toHaveTextContent("Quiénes somos");
    expect(document.documentElement).toHaveAttribute("lang", "es-ES");
    expect(screen.getByTestId("number").textContent).toMatch(/1[.\s]?234,5/);
  });
});
