import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AppRoutes } from "./App";

describe("Site público", () => {
  it.each(["/admin", "/admin/login", "/admin/contatos"])("não monta o painel nem chama autenticação em %s", async (rota) => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[rota]}><AppRoutes /></MemoryRouter></QueryClientProvider>);
    expect(screen.queryByRole("heading", { name: "Entrar no painel" })).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/auth/"))).toBe(false);
    fetchMock.mockRestore();
  });
});
