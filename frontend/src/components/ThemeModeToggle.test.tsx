import { describe, expect, it, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material/styles";
import theme, { COLOR_SCHEME_STORAGE_KEY } from "../theme";
import ThemeModeToggle from "./ThemeModeToggle";

const renderToggle = () =>
  render(
    <ThemeProvider theme={theme} defaultMode="light" modeStorageKey={COLOR_SCHEME_STORAGE_KEY}>
      <ThemeModeToggle />
    </ThemeProvider>,
  );

describe("ThemeModeToggle", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  it("alterna entre modo claro e escuro e persiste a escolha", async () => {
    const user = userEvent.setup();
    renderToggle();

    const toDark = screen.getByRole("button", { name: "Ativar modo escuro" });
    expect(toDark).toHaveAttribute("aria-pressed", "false");

    await user.click(toDark);

    const toLight = await screen.findByRole("button", { name: "Ativar modo claro" });
    expect(toLight).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)).toBe("dark");

    await user.click(toLight);
    expect(await screen.findByRole("button", { name: "Ativar modo escuro" })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
  });
});
