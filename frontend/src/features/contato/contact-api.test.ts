import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { criarSolicitacaoContato, type CriarContatoRequest } from "./contact-api";

describe("contact-api", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        protocolo: "8df86db3-fdcc-4f1a-8c58-d2078376976e",
        status: "RECEBIDA",
        recebidoEm: "2026-09-14T12:00:00Z",
        prazoResposta: "Até 2 dias úteis",
      }),
    } as Response);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("envia o contrato público com chave de idempotência", async () => {
    const payload: CriarContatoRequest = {
      nome: "Ana",
      sobrenome: "Silva",
      localizacao: "Recife / PE",
      email: "ana@example.com",
      telefone: "(81) 99999-9999",
      perfil: "PRODUTOR",
      motivo: "COMPRA",
      produtos: ["NoFire Nanobiogel"],
      mensagem: "Gostaria de conversar.",
      consentimento: true,
      versaoAviso: "contato-v1-2026-09-14",
      website: "",
    };

    await criarSolicitacaoContato(payload, "8f6f2b50-6a34-4ea8-93be-56c22992c87d");

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/public/contatos"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(payload),
        headers: expect.objectContaining({
          "Idempotency-Key": "8f6f2b50-6a34-4ea8-93be-56c22992c87d",
        }),
      }),
    );
  });
});
