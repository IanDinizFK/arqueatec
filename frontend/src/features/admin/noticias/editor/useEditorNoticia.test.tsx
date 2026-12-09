import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ApiClientError } from "../../../../lib/api";
import type { AdminNoticiaDto } from "../api";
import { useEditorNoticia } from "./useEditorNoticia";
import { gravarBackup } from "./useBackupLocal";
import { estadoInicial } from "./editorReducer";

vi.mock("../api", async (original) => {
  const real = await original<typeof import("../api")>();
  return {
    ...real,
    buscarNoticiaAdmin: vi.fn(),
    criarNoticia: vi.fn(),
    atualizarNoticia: vi.fn(),
    alterarEstadoNoticia: vi.fn(),
    excluirNoticia: vi.fn(),
  };
});

const api = await import("../api");

const servidor: AdminNoticiaDto = {
  publicId: "p1",
  slug: "safra",
  tag: "Campo",
  titulo: "Safra",
  resumo: "Resumo",
  conteudo: JSON.stringify({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Corpo" }] }] }),
  dataPublicacao: null,
  imagemPublicId: null,
  imagemUrl: null,
  imagemAlt: null,
  destino: null,
  estado: "RASCUNHO",
  ordem: 0,
  versao: 2,
  formatoConteudo: "DOCUMENTO_V1",
  imagensConteudo: [],
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function preencher(result: { current: ReturnType<typeof useEditorNoticia> }) {
  act(() => {
    result.current.despachar({ tipo: "alterar", campo: "titulo", valor: "Nova safra" });
    result.current.despachar({ tipo: "alterar", campo: "resumo", valor: "Resumo" });
    result.current.despachar({ tipo: "alterar", campo: "tag", valor: "Campo" });
    result.current.despachar({
      tipo: "alterarConteudo",
      conteudo: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Texto", marks: [] }] }] },
    });
  });
}

describe("useEditorNoticia", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(api.buscarNoticiaAdmin).mockResolvedValue(servidor);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("cria notícia como documento editorial e só chama o servidor ao salvar", async () => {
    const fetchEspiao = vi.spyOn(globalThis, "fetch");
    vi.mocked(api.criarNoticia).mockResolvedValue({ ...servidor, publicId: "novo", titulo: "Nova safra", slug: "nova-safra", versao: 0 });
    const { result } = renderHook(() => useEditorNoticia(null), { wrapper });

    preencher(result);
    expect(api.criarNoticia).not.toHaveBeenCalled();
    expect(fetchEspiao).not.toHaveBeenCalled();

    let resultado: Awaited<ReturnType<typeof result.current.salvar>> | undefined;
    await act(async () => {
      resultado = await result.current.salvar();
    });

    expect(resultado).toMatchObject({ ok: true });
    const payload = vi.mocked(api.criarNoticia).mock.calls[0]?.[0];
    expect(payload).toMatchObject({ slug: "nova-safra", formatoConteudo: "DOCUMENTO_V1", estado: "RASCUNHO" });
    expect(result.current.estado.sujo).toBe(false);
    expect(result.current.estado.publicId).toBe("novo");
    fetchEspiao.mockRestore();
  });

  it("bloqueia o envio com pendências e marca os campos", async () => {
    const { result } = renderHook(() => useEditorNoticia(null), { wrapper });

    let resultado: Awaited<ReturnType<typeof result.current.salvar>> | undefined;
    await act(async () => {
      resultado = await result.current.salvar("PUBLICADO");
    });

    expect(resultado).toEqual({ ok: false, motivo: "pendencias" });
    expect(Object.keys(result.current.estado.errosCampo)).toEqual(expect.arrayContaining(["titulo", "resumo", "tag", "conteudo"]));
    expect(api.criarNoticia).not.toHaveBeenCalled();
  });

  it("em 409 de versão abre o conflito e manter o texto adota a versão nova", async () => {
    const { result } = renderHook(() => useEditorNoticia("p1"), { wrapper });
    await waitFor(() => expect(result.current.estado.versao).toBe(2));
    act(() => result.current.despachar({ tipo: "alterar", campo: "titulo", valor: "Meu título" }));
    vi.mocked(api.atualizarNoticia).mockRejectedValueOnce(new ApiClientError(409, "NOTICIA_VERSION_CONFLICT", "conflito"));
    vi.mocked(api.buscarNoticiaAdmin).mockResolvedValue({ ...servidor, titulo: "Título do colega", versao: 3 });

    await act(async () => {
      await result.current.salvar();
    });

    expect(result.current.conflito?.servidor.versao).toBe(3);
    act(() => result.current.manterTextoLocal());
    expect(result.current.estado.versao).toBe(3);
    expect(result.current.estado.campos.titulo).toBe("Meu título");
    expect(result.current.estado.sujo).toBe(true);
  });

  it("usar a versão do servidor descarta o texto local", async () => {
    const { result } = renderHook(() => useEditorNoticia("p1"), { wrapper });
    await waitFor(() => expect(result.current.estado.versao).toBe(2));
    act(() => result.current.despachar({ tipo: "alterar", campo: "titulo", valor: "Meu título" }));
    vi.mocked(api.atualizarNoticia).mockRejectedValueOnce(new ApiClientError(409, "NOTICIA_VERSION_CONFLICT", "conflito"));
    vi.mocked(api.buscarNoticiaAdmin).mockResolvedValue({ ...servidor, titulo: "Título do colega", versao: 3 });
    await act(async () => {
      await result.current.salvar();
    });

    act(() => result.current.usarVersaoServidor());

    expect(result.current.estado.campos.titulo).toBe("Título do colega");
    expect(result.current.estado.sujo).toBe(false);
  });

  it("mostra conflito de slug no próprio campo", async () => {
    vi.mocked(api.criarNoticia).mockRejectedValueOnce(new ApiClientError(409, "NOTICIA_SLUG_CONFLICT", "slug"));
    const { result } = renderHook(() => useEditorNoticia(null), { wrapper });
    preencher(result);

    await act(async () => {
      await result.current.salvar();
    });

    expect(result.current.estado.errosCampo.slug).toBe("Este endereço já é usado por outra notícia.");
  });

  it("mapeia erros de campo do servidor, incluindo caminhos do corpo", async () => {
    vi.mocked(api.criarNoticia).mockRejectedValueOnce(
      new ApiClientError(400, "VALIDATION_ERROR", "inválido", {
        status: 400,
        code: "VALIDATION_ERROR",
        message: "inválido",
        fieldErrors: [
          { field: "conteudo.content[0].type", message: "Tipo de bloco não permitido." },
          { field: "imagemAlt", message: "Obrigatório" },
        ],
      }),
    );
    const { result } = renderHook(() => useEditorNoticia(null), { wrapper });
    preencher(result);

    await act(async () => {
      await result.current.salvar();
    });

    expect(result.current.estado.errosCampo).toMatchObject({
      "conteudo.content[0].type": "Tipo de bloco não permitido.",
      "capa.alt": "Obrigatório",
    });
    expect(result.current.mensagemErro).toBe("Revise os campos destacados.");
  });

  it("oferece restaurar a cópia local ao abrir", async () => {
    gravarBackup("p1", 2, { ...estadoInicial().campos, titulo: "Rascunho perdido" });
    const { result } = renderHook(() => useEditorNoticia("p1"), { wrapper });
    await waitFor(() => expect(result.current.backupRecuperavel).not.toBeNull());

    act(() => result.current.restaurarBackup());

    expect(result.current.estado.campos.titulo).toBe("Rascunho perdido");
    expect(result.current.estado.sujo).toBe(true);
    expect(result.current.backupRecuperavel).toBeNull();
  });
});
