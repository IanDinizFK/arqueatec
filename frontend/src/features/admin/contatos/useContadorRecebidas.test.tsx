import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chavesContatosAdmin } from "./api";
import { paginaFixture } from "./fixturesTeste";
import { criarQueryClientTeste } from "./renderTeste";
import { INTERVALO_CONTADOR_MS, useContadorRecebidas } from "./useContadorRecebidas";

const apiClientMock = vi.fn();

vi.mock("../../../lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../lib/api")>();
  return { ...original, apiClient: (...args: unknown[]) => apiClientMock(...args) };
});

function definirVisibilidade(estado: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, value: estado });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("useContadorRecebidas", () => {
  beforeEach(() => {
    apiClientMock.mockReset();
    apiClientMock.mockResolvedValue(paginaFixture([], { totalElements: 3, totalPages: 3, size: 1 }));
    definirVisibilidade("visible");
  });

  afterEach(() => {
    definirVisibilidade("visible");
  });

  function envolver() {
    const queryClient = criarQueryClientTeste();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    return { queryClient, wrapper };
  }

  it("devolve totalElements das solicitações RECEBIDA consultando size=1", async () => {
    const { wrapper } = envolver();
    const { result } = renderHook(() => useContadorRecebidas(), { wrapper });

    await waitFor(() => expect(result.current.data).toBe(3));
    expect(apiClientMock).toHaveBeenCalledWith(
      "/admin/contatos",
      expect.objectContaining({ auth: true, params: { status: "RECEBIDA", size: 1 } }),
    );
  });

  it("usa a mesma chave de cache da página inicial do painel, sob admin/contatos", async () => {
    const { wrapper, queryClient } = envolver();
    renderHook(() => useContadorRecebidas(), { wrapper });

    await waitFor(() => expect(queryClient.getQueryData(chavesContatosAdmin.contador)).toBeDefined());
    expect(chavesContatosAdmin.contador).toEqual(["admin", "contatos", "contagem", "RECEBIDA"]);
  });

  it("repete a consulta a cada 60 s apenas com a aba visível", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const { wrapper } = envolver();
      renderHook(() => useContadorRecebidas(), { wrapper });
      await waitFor(() => expect(apiClientMock).toHaveBeenCalledTimes(1));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(INTERVALO_CONTADOR_MS + 100);
      });
      expect(apiClientMock).toHaveBeenCalledTimes(2);

      act(() => definirVisibilidade("hidden"));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(INTERVALO_CONTADOR_MS * 3);
      });
      expect(apiClientMock).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
