import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicNoticiaDto } from "./api";
import { useNoticia, useNoticias, useNoticiasRelacionadas } from "./hooks";
import { ApiClientError } from "../../lib/api";

const apiMock = vi.hoisted(() => ({ listarNoticias: vi.fn(), buscarNoticia: vi.fn() }));
vi.mock("./api", () => apiMock);

const dto = (slug: string): PublicNoticiaDto => ({
  publicId: `id-${slug}`,
  slug,
  tag: "Tag",
  titulo: `Título ${slug}`,
  resumo: "Resumo",
  conteudo: "Texto",
  dataPublicacao: "2026-08-12T12:00:00Z",
});

const pagina = (slugs: string[]) => ({
  content: slugs.map(dto),
  page: 0,
  size: slugs.length,
  totalElements: slugs.length,
  totalPages: 1,
  first: true,
  last: true,
});

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

beforeEach(() => {
  apiMock.listarNoticias.mockReset();
  apiMock.buscarNoticia.mockReset();
});

describe("hooks de notícias", () => {
  it("useNoticias devolve o modelo de apresentação paginado", async () => {
    apiMock.listarNoticias.mockResolvedValue(pagina(["a", "b"]));

    const { result } = renderHook(() => useNoticias({ size: 3 }), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.itens.map((n) => n.slug)).toEqual(["a", "b"]);
    expect(apiMock.listarNoticias).toHaveBeenCalledWith({ size: 3 }, expect.anything());
  });

  it("useNoticia busca pelo slug e expõe 404 como erro tipado", async () => {
    apiMock.buscarNoticia.mockRejectedValue(new ApiClientError(404, "NOT_FOUND", "não encontrada"));

    const { result } = renderHook(() => useNoticia("x"), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ApiClientError);
    expect(apiMock.buscarNoticia).toHaveBeenCalledWith("x", expect.anything());
  });

  it("useNoticia não consulta sem slug", () => {
    renderHook(() => useNoticia(undefined), { wrapper });

    expect(apiMock.buscarNoticia).not.toHaveBeenCalled();
  });

  it("useNoticiasRelacionadas pede limite + 1 e exclui a notícia atual", async () => {
    apiMock.listarNoticias.mockResolvedValue(pagina(["a", "b", "c", "d"]));

    const { result } = renderHook(() => useNoticiasRelacionadas("b", 3), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(apiMock.listarNoticias).toHaveBeenCalledWith({ page: 0, size: 4 }, expect.anything());
    expect(result.current.data?.map((n) => n.slug)).toEqual(["a", "c", "d"]);
  });

  it("useNoticiasRelacionadas limita ao máximo quando a atual não está na página", async () => {
    apiMock.listarNoticias.mockResolvedValue(pagina(["a", "b", "c", "d"]));

    const { result } = renderHook(() => useNoticiasRelacionadas("z", 3), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(3);
  });
});
