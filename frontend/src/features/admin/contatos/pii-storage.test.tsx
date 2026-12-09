import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../auth/AuthProvider";
import { __resetSessaoParaTestes, logout } from "../auth/session";
import { contatoFixture, paginaFixture, PII_FIXTURE, PROTOCOLO_A } from "./fixturesTeste";
import { criarQueryClientTeste } from "./renderTeste";
import { ContatosRoutes } from "./rotas";

const apiClientMock = vi.fn();

vi.mock("../../../lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../lib/api")>();
  return { ...original, apiClient: (...args: unknown[]) => apiClientMock(...args) };
});

function conteudo(storage: Storage): string {
  return JSON.stringify(Object.fromEntries(Object.keys(storage).map((chave) => [chave, storage.getItem(chave)])));
}

function expectSemPii(texto: string) {
  for (const valor of Object.values(PII_FIXTURE)) {
    expect(texto).not.toContain(valor);
  }
  expect(texto).not.toContain("Quintanilha");
  expect(texto).not.toContain("99876");
}

/** AC-028-012: dados pessoais só em memória e fora de storage, logs e URL. */
describe("PII de contatos fora de storage, logs e URL", () => {
  const espioes = (["log", "info", "warn", "error", "debug"] as const).map((metodo) =>
    vi.spyOn(console, metodo).mockImplementation(() => undefined),
  );

  beforeEach(() => {
    __resetSessaoParaTestes();
    window.localStorage.clear();
    window.sessionStorage.clear();
    espioes.forEach((e) => e.mockClear());
    apiClientMock.mockReset();
    apiClientMock.mockImplementation(async (endpoint: string) => {
      if (endpoint === "/auth/refresh") {
        return {
          accessToken: "token-de-teste",
          accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
          usuario: { publicId: "u-1", roles: ["ADMIN"] },
        };
      }
      if (endpoint === "/admin/contatos") {
        return paginaFixture([contatoFixture()]);
      }
      if (endpoint === `/admin/contatos/${PROTOCOLO_A}`) {
        return contatoFixture();
      }
      return undefined;
    });
  });

  afterEach(() => {
    __resetSessaoParaTestes();
  });

  it("não grava PII em storage nem usa console ao navegar lista, detalhe e após o logout", async () => {
    const queryClient = criarQueryClientTeste();
    const usuario = userEvent.setup();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter
            initialEntries={["/admin/contatos?status=RECEBIDA"]}
            future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
          >
            <Routes>
              <Route path="/admin/contatos/*" element={<ContatosRoutes />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    );

    // Lista renderizada com PII em memória.
    expect(await screen.findByText(`${PII_FIXTURE.nome} ${PII_FIXTURE.sobrenome}`)).toBeInTheDocument();
    expect(screen.getByText(PII_FIXTURE.email)).toBeInTheDocument();
    expectSemPii(conteudo(window.localStorage));
    expectSemPii(conteudo(window.sessionStorage));

    // Detalhe renderizado com PII (telefone, mensagem...).
    await usuario.click(screen.getByRole("link", { name: "Abrir contato 3F2B8C1E" }));
    expect(await screen.findByText(PII_FIXTURE.mensagem)).toBeInTheDocument();
    expect(screen.getByText(PII_FIXTURE.telefone)).toBeInTheDocument();
    expectSemPii(conteudo(window.localStorage));
    expectSemPii(conteudo(window.sessionStorage));
    expectSemPii(document.title);
    expect(queryClient.getQueryCache().findAll({ queryKey: ["admin", "contatos"] }).length).toBeGreaterThan(0);

    // Logout: o cache com PII é descartado e nada vaza para storage.
    await act(async () => {
      await logout();
    });
    await waitFor(() =>
      expect(queryClient.getQueryCache().findAll({ queryKey: ["admin", "contatos"] })).toHaveLength(0),
    );
    expectSemPii(conteudo(window.localStorage));
    expectSemPii(conteudo(window.sessionStorage));

    for (const espiao of espioes) {
      expect(espiao).not.toHaveBeenCalled();
    }
  });
});
