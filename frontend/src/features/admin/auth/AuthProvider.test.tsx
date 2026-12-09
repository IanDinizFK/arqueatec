import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "./AuthProvider";
import { __resetSessaoParaTestes, logout } from "./session";
import { useAuth } from "./useAuth";

const apiClientMock = vi.fn();

vi.mock("../../../lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../lib/api")>();
  return { ...original, apiClient: (...args: unknown[]) => apiClientMock(...args) };
});

function EstadoDaSessao() {
  const { sessao } = useAuth();
  return <p data-testid="sessao">{sessao.status}</p>;
}

describe("AuthProvider — limpeza de cache no logout", () => {
  beforeEach(() => {
    __resetSessaoParaTestes();
    apiClientMock.mockReset();
    apiClientMock.mockImplementation(async (endpoint: string) => {
      if (endpoint === "/auth/refresh") {
        return {
          accessToken: "token-de-teste",
          accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
          usuario: { publicId: "u-1", roles: ["ADMIN"] },
        };
      }
      return undefined;
    });
  });

  afterEach(() => {
    __resetSessaoParaTestes();
  });

  it("remove as consultas de contatos (PII) e as demais do painel quando a sessão fica anônima", async () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <EstadoDaSessao />
        </AuthProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("sessao")).toHaveTextContent("autenticado"));

    queryClient.setQueryData(["admin", "contatos", "lista", { page: 0 }], { content: [{ email: "x@y.test" }] });
    queryClient.setQueryData(["admin", "contatos", "detalhe", "abc"], { email: "x@y.test" });
    queryClient.setQueryData(["admin", "contatos", "contagem", "RECEBIDA"], { totalElements: 2 });
    queryClient.setQueryData(["admin", "noticias", "lista", {}], { content: [] });
    queryClient.setQueryData(["publico", "noticias"], { content: [] });

    await act(async () => {
      await logout();
    });

    await waitFor(() => expect(screen.getByTestId("sessao")).toHaveTextContent("anonimo"));
    expect(queryClient.getQueryCache().findAll({ queryKey: ["admin", "contatos"] })).toHaveLength(0);
    expect(queryClient.getQueryCache().findAll({ queryKey: ["admin"] })).toHaveLength(0);
    expect(queryClient.getQueryData(["publico", "noticias"])).toBeDefined();
  });
});
