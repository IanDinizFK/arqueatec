import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import LanguageSelector from "./LanguageSelector";
import { I18nProvider } from "../i18n/I18nProvider";

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}</output>;
}

describe("LanguageSelector", () => {
  it("permite trocar idioma por teclado e preserva a rota equivalente", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/quem-somos"]}>
        <I18nProvider>
          <LanguageSelector />
          <LocationProbe />
        </I18nProvider>
      </MemoryRouter>,
    );

    const button = screen.getByRole("button", { name: /idioma atual/i });
    await user.click(button);
    await user.keyboard("{ArrowDown}{Enter}");

    expect(screen.getByTestId("location")).toHaveTextContent("/en/quem-somos");
    expect(screen.getByRole("button", { name: /current language: english/i })).toBeInTheDocument();
  });
});
