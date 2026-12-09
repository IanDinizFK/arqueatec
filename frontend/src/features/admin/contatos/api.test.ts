import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../../lib/api";
import {
  alterarStatusContato,
  buscarContato,
  chavesContatosAdmin,
  classificarErroContato,
  contarRecebidas,
  exportarContatosCsv,
  lerLimiteExportacao,
  listarContatos,
  OPCOES_CACHE_CONTATOS,
  paraParametros,
  reprocessarEmailContato,
} from "./api";

const apiClientMock = vi.fn();

vi.mock("../../../lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../lib/api")>();
  return { ...original, apiClient: (...args: unknown[]) => apiClientMock(...args) };
});

describe("api de contatos", () => {
  beforeEach(() => {
    apiClientMock.mockReset();
    apiClientMock.mockResolvedValue({});
  });

  it("converte datas locais em instantes, com fim exclusivo (dia seguinte)", () => {
    const parametros = paraParametros({ status: "RECEBIDA", de: "2026-11-01", ate: "2026-11-30" });
    expect(parametros).toMatchObject({
      status: "RECEBIDA",
      inicio: "2026-11-01T03:00:00.000Z",
      fim: "2026-12-01T03:00:00.000Z",
    });
    expect(paraParametros({}).inicio).toBeUndefined();
  });

  it("lista com autenticação, filtros, página e tamanho", async () => {
    await listarContatos({ motivo: "COMPRA", perfil: "PRODUTOR", emailStatus: "FALHA", page: 2 });
    const [endpoint, opcoes] = apiClientMock.mock.calls[0] as [
      string,
      { auth: boolean; params: Record<string, unknown> },
    ];
    expect(endpoint).toBe("/admin/contatos");
    expect(opcoes.auth).toBe(true);
    expect(opcoes.params).toMatchObject({
      motivo: "COMPRA",
      perfil: "PRODUTOR",
      emailStatus: "FALHA",
      page: 2,
      size: 20,
    });
  });

  it("busca o detalhe com protocolo codificado", async () => {
    await buscarContato("a/b");
    expect(apiClientMock).toHaveBeenCalledWith("/admin/contatos/a%2Fb", expect.objectContaining({ auth: true }));
  });

  it("altera o estado com PATCH enviando versão", async () => {
    await alterarStatusContato("abc", "CONCLUIDA", 3);
    expect(apiClientMock).toHaveBeenCalledWith(
      "/admin/contatos/abc/status",
      expect.objectContaining({ method: "PATCH", auth: true, body: { status: "CONCLUIDA", versao: 3 } }),
    );
  });

  it("reprocessa o e-mail com POST", async () => {
    await reprocessarEmailContato("abc");
    expect(apiClientMock).toHaveBeenCalledWith(
      "/admin/contatos/abc/reprocessar-email",
      expect.objectContaining({ method: "POST", auth: true }),
    );
  });

  it("exporta como blob pedindo text/csv, sem page e size", async () => {
    await exportarContatosCsv({ status: "CONCLUIDA" });
    const [endpoint, opcoes] = apiClientMock.mock.calls[0] as [
      string,
      { responseType: string; headers: Record<string, string>; params: Record<string, unknown>; auth: boolean },
    ];
    expect(endpoint).toBe("/admin/contatos/exportacao");
    expect(opcoes.responseType).toBe("blob");
    expect(opcoes.headers.Accept).toBe("text/csv");
    expect(opcoes.auth).toBe(true);
    expect(opcoes.params).not.toHaveProperty("page");
    expect(opcoes.params.status).toBe("CONCLUIDA");
  });

  it("conta recebidas com size 1", async () => {
    await contarRecebidas();
    expect(apiClientMock).toHaveBeenCalledWith(
      "/admin/contatos",
      expect.objectContaining({ params: { status: "RECEBIDA", size: 1 } }),
    );
  });

  it("classifica erros", () => {
    expect(classificarErroContato(new ApiClientError(409, "CONTACT_VERSION_CONFLICT", "x"))).toBe("conflito-versao");
    expect(classificarErroContato(new ApiClientError(404, "NOT_FOUND", "x"))).toBe("nao-encontrado");
    expect(classificarErroContato(new ApiClientError(422, "EXPORT_LIMIT_EXCEEDED", "x"))).toBe("limite-exportacao");
    expect(classificarErroContato(new ApiClientError(400, "BAD_REQUEST", "x"))).toBe("validacao");
    expect(classificarErroContato(new Error("rede"))).toBe("outro");
  });

  it("lê limite e encontrados das propriedades extras do problema", () => {
    const erro = new ApiClientError(422, "EXPORT_LIMIT_EXCEEDED", "x", {
      status: 422,
      code: "EXPORT_LIMIT_EXCEEDED",
      message: "x",
      limite: 5000,
      encontrados: 7342,
    } as never);
    expect(lerLimiteExportacao(erro)).toEqual({ limite: 5000, encontrados: 7342 });
    expect(lerLimiteExportacao(new ApiClientError(422, "X", "x"))).toBeNull();
    expect(lerLimiteExportacao(new Error("x"))).toBeNull();
  });

  it("define chaves sob admin/contatos e política de cache curta", () => {
    expect(chavesContatosAdmin.lista({ page: 1 }).slice(0, 3)).toEqual(["admin", "contatos", "lista"]);
    expect(chavesContatosAdmin.detalhe("p")).toEqual(["admin", "contatos", "detalhe", "p"]);
    expect(OPCOES_CACHE_CONTATOS).toEqual({ staleTime: 30_000, gcTime: 300_000 });
  });
});
