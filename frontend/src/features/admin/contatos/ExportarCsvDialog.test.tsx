import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../../lib/api";
import { ExportarCsvDialog } from "./ExportarCsvDialog";
import { AVISO_LGPD_CSV, resumirFiltros } from "./resumoFiltros";
import { criarQueryClientTeste } from "./renderTeste";
import type { FiltrosListaContatos } from "./tipos";

const apiClientMock = vi.fn();

vi.mock("../../../lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../lib/api")>();
  return { ...original, apiClient: (...args: unknown[]) => apiClientMock(...args) };
});

function renderizar(filtros: FiltrosListaContatos = {}) {
  const aoFechar = vi.fn();
  const aoBaixar = vi.fn();
  render(
    <QueryClientProvider client={criarQueryClientTeste()}>
      <ExportarCsvDialog open filtros={filtros} aoFechar={aoFechar} aoBaixar={aoBaixar} />
    </QueryClientProvider>,
  );
  return { aoFechar, aoBaixar };
}

describe("ExportarCsvDialog", () => {
  const criarUrl = vi.fn(() => "blob:csv-falso");
  const revogarUrl = vi.fn();
  let cliques: HTMLAnchorElement[];

  beforeEach(() => {
    apiClientMock.mockReset();
    criarUrl.mockClear();
    revogarUrl.mockClear();
    cliques = [];
    Object.defineProperty(URL, "createObjectURL", { configurable: true, writable: true, value: criarUrl });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, writable: true, value: revogarUrl });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      cliques.push(this);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("mostra o aviso LGPD e o resumo dos filtros ativos", () => {
    renderizar({ status: "CONCLUIDA", de: "2026-11-01", ate: "2026-11-30" });

    expect(screen.getByText(AVISO_LGPD_CSV)).toBeInTheDocument();
    expect(screen.getByText("Estado do atendimento: Concluída")).toBeInTheDocument();
    expect(screen.getByText("Período: 01/11/2026 a 30/11/2026")).toBeInTheDocument();
  });

  it("resume ausência de filtros", () => {
    expect(resumirFiltros({})).toEqual([]);
    renderizar();
    expect(screen.getByText(/Todos os contatos, sem filtros/)).toBeInTheDocument();
  });

  it("exige marcar Entendi antes de baixar", async () => {
    const usuario = userEvent.setup();
    renderizar();

    await usuario.click(screen.getByRole("button", { name: "Baixar CSV" }));

    expect(screen.getByText("Marque “Entendi” para baixar o arquivo.")).toBeInTheDocument();
    expect(apiClientMock).not.toHaveBeenCalled();
  });

  it("baixa o blob com nome gerado no front e libera a URL", async () => {
    apiClientMock.mockResolvedValue(new Blob(["a;b"], { type: "text/csv" }));
    const usuario = userEvent.setup();
    const { aoBaixar, aoFechar } = renderizar({ status: "RECEBIDA" });

    await usuario.click(screen.getByRole("checkbox", { name: "Entendi" }));
    await usuario.click(screen.getByRole("button", { name: "Baixar CSV" }));

    await waitFor(() => expect(aoBaixar).toHaveBeenCalled());
    expect(aoFechar).toHaveBeenCalled();
    expect(apiClientMock).toHaveBeenCalledWith(
      "/admin/contatos/exportacao",
      expect.objectContaining({ responseType: "blob", auth: true }),
    );
    expect(criarUrl).toHaveBeenCalledTimes(1);
    expect(cliques).toHaveLength(1);
    expect(cliques[0]?.download).toMatch(/^contatos-\d{4}-\d{2}-\d{2}\.csv$/);
    // A URL é liberada depois do clique (revogar no mesmo tick cancela o download em alguns navegadores).
    expect(revogarUrl).not.toHaveBeenCalled();
    await waitFor(() => expect(revogarUrl).toHaveBeenCalledWith("blob:csv-falso"), { timeout: 2_000 });
  });

  it("sugere reduzir o período no 422 e não baixa nada", async () => {
    apiClientMock.mockRejectedValue(
      new ApiClientError(422, "EXPORT_LIMIT_EXCEEDED", "limite", {
        status: 422,
        code: "EXPORT_LIMIT_EXCEEDED",
        message: "limite",
        limite: 5000,
        encontrados: 7342,
      } as never),
    );
    const usuario = userEvent.setup();
    const { aoBaixar } = renderizar();

    await usuario.click(screen.getByRole("checkbox", { name: "Entendi" }));
    await usuario.click(screen.getByRole("button", { name: "Baixar CSV" }));

    expect(await screen.findByText(/7342 contatos e o limite por arquivo é 5000\. Reduza o período/)).toBeInTheDocument();
    expect(aoBaixar).not.toHaveBeenCalled();
    expect(criarUrl).not.toHaveBeenCalled();
  });

  it("mostra erro genérico para outras falhas", async () => {
    apiClientMock.mockRejectedValue(new ApiClientError(500, "HTTP_500", "erro"));
    const usuario = userEvent.setup();
    renderizar();

    await usuario.click(screen.getByRole("checkbox", { name: "Entendi" }));
    await usuario.click(screen.getByRole("button", { name: "Baixar CSV" }));

    expect(await screen.findByText("Não foi possível gerar o arquivo. Tente de novo.")).toBeInTheDocument();
  });
});
