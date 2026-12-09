import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../lib/api";
import { buscarNoticia, listarNoticias } from "./api";

const fetchMock = vi.fn();

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

beforeEach(() => vi.stubEnv("VITE_API_BASE_URL", "/api/v1"));

afterEach(() => {
  vi.unstubAllEnvs();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("api de notícias públicas", () => {
  it("lista com paginação e filtros, omitindo parâmetros vazios", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(
      jsonResponse({ content: [], page: 0, size: 3, totalElements: 0, totalPages: 0, first: true, last: true }),
    );

    await listarNoticias({ page: 0, size: 3, q: "", tag: "Certificação" });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/public/noticias?page=0&size=3&tag=Certifica%C3%A7%C3%A3o");
    expect(init.credentials).toBe("omit");
    expect(init.method).toBe("GET");
  });

  it("busca por slug codificando o identificador", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(jsonResponse({ slug: "a-b" }));

    await buscarNoticia("a b");

    expect((fetchMock.mock.calls[0] as [string])[0]).toBe("/api/v1/public/noticias/a%20b");
  });

  it("propaga 404 como ApiClientError tipado", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockImplementation(() =>
      Promise.resolve(jsonResponse({ code: "NOT_FOUND", message: "Notícia não encontrada" }, 404)),
    );

    await expect(buscarNoticia("inexistente")).rejects.toMatchObject({ status: 404, code: "NOT_FOUND" });
    await expect(buscarNoticia("inexistente")).rejects.toBeInstanceOf(ApiClientError);
  });
});
