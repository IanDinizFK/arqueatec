import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../../lib/api";
import { chavesContatosAdmin } from "./api";
import { criarQueryClientTeste } from "./renderTeste";
import { ReenviarEmailButton } from "./ReenviarEmailButton";

const apiClientMock = vi.fn();

vi.mock("../../../lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../lib/api")>();
  return { ...original, apiClient: (...args: unknown[]) => apiClientMock(...args) };
});

function renderizar(statusEmail: "PENDENTE" | "ENVIADO" | "FALHA", atrasoMs = 10) {
  const queryClient = criarQueryClientTeste();
  const invalidar = vi.spyOn(queryClient, "invalidateQueries");
  render(
    <QueryClientProvider client={queryClient}>
      <ReenviarEmailButton protocolo="abc" statusEmail={statusEmail} atrasoMs={atrasoMs} />
    </QueryClientProvider>,
  );
  return { invalidar };
}

describe("ReenviarEmailButton", () => {
  beforeEach(() => {
    apiClientMock.mockReset();
  });

  it.each(["PENDENTE", "ENVIADO"] as const)("não aparece com e-mail %s", (status) => {
    renderizar(status);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("com FALHA, reprocessa (202) e refaz a consulta do detalhe depois do atraso", async () => {
    apiClientMock.mockResolvedValue(undefined);
    const usuario = userEvent.setup();
    const { invalidar } = renderizar("FALHA");

    await usuario.click(screen.getByRole("button", { name: "Reenviar e-mail" }));

    expect(apiClientMock).toHaveBeenCalledWith(
      "/admin/contatos/abc/reprocessar-email",
      expect.objectContaining({ method: "POST", auth: true }),
    );
    expect(await screen.findByText(/Reenvio solicitado/)).toBeInTheDocument();
    await waitFor(() =>
      expect(invalidar).toHaveBeenCalledWith({ queryKey: chavesContatosAdmin.detalhe("abc") }),
    );
    await waitFor(() => expect(screen.getByRole("button", { name: "Reenviar e-mail" })).toBeEnabled());
  });

  it("mostra erro quando o pedido falha", async () => {
    apiClientMock.mockRejectedValue(new ApiClientError(500, "HTTP_500", "erro"));
    const usuario = userEvent.setup();
    renderizar("FALHA");

    await usuario.click(screen.getByRole("button", { name: "Reenviar e-mail" }));

    expect(await screen.findByText("Não foi possível pedir o reenvio. Tente de novo.")).toBeInTheDocument();
  });
});
