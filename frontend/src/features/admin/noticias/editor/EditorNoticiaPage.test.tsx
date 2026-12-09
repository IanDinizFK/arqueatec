import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router-dom";
import { ApiClientError } from "../../../../lib/api";
import type { AdminNoticiaDto } from "../api";
import { gravarBackup } from "./useBackupLocal";
import { camposDaNoticia } from "./editorReducer";

vi.mock("../api", async (original) => {
  const real = await original<typeof import("../api")>();
  return {
    ...real,
    buscarNoticiaAdmin: vi.fn(),
    criarNoticia: vi.fn(),
    atualizarNoticia: vi.fn(),
    alterarEstadoNoticia: vi.fn(),
    excluirNoticia: vi.fn(),
    enviarImagem: vi.fn(),
  };
});

const api = await import("../api");
const { default: EditorNoticiaPage } = await import("./EditorNoticiaPage");

const servidor: AdminNoticiaDto = {
  publicId: "p1",
  slug: "safra",
  tag: "Campo",
  titulo: "Título do servidor",
  resumo: "Resumo do servidor",
  conteudo: JSON.stringify({
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "CORPO DO SERVIDOR" }] }],
  }),
  dataPublicacao: null,
  imagemPublicId: null,
  imagemUrl: null,
  imagemAlt: null,
  destino: null,
  estado: "RASCUNHO",
  ordem: 0,
  versao: 4,
  formatoConteudo: "DOCUMENTO_V1",
  imagensConteudo: [],
};

function Local() {
  return <span data-testid="local">{useLocation().pathname}</span>;
}

function montar(rota: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(
    [
      {
        path: "/admin/noticias/*",
        element: (
          <>
            <Local />
            <EditorNoticiaPageRotas />
          </>
        ),
      },
    ],
    { initialEntries: [rota] },
  );
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

import { Route, Routes } from "react-router-dom";
function EditorNoticiaPageRotas() {
  return (
    <Routes>
      <Route path="nova" element={<EditorNoticiaPage />} />
      <Route path=":publicId" element={<EditorNoticiaPage />} />
    </Routes>
  );
}

describe("EditorNoticiaPage", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(api.buscarNoticiaAdmin).mockResolvedValue(servidor);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("abre notícia existente com o corpo carregado no editor (review B-027-1)", async () => {
    montar("/admin/noticias/p1");

    const corpo = await screen.findByRole("textbox", { name: "Corpo da notícia" });
    expect(corpo).toHaveTextContent("CORPO DO SERVIDOR");
    expect(screen.getByDisplayValue("Título do servidor")).toBeInTheDocument();
  });

  it("permite editar e salvar o texto sobre a publicação", async () => {
    vi.mocked(api.atualizarNoticia).mockImplementation(async (_id, _versao, payload) => ({
      ...servidor, contextoPublicacao: payload.contextoPublicacao, versao: 5,
    }));
    const usuario = userEvent.setup();
    montar("/admin/noticias/p1");
    const campo = await screen.findByRole("textbox", { name: "Sobre esta publicação" });
    await usuario.clear(campo);
    await usuario.type(campo, "Contexto da notícia");
    await usuario.click(screen.getByRole("button", { name: /Detalhes/ }));
    await usuario.click(await screen.findByRole("button", { name: /Salvar rascunho|Salvar alterações/ }));
    await waitFor(() => expect(api.atualizarNoticia).toHaveBeenCalledWith("p1", 4, expect.objectContaining({ contextoPublicacao: "Contexto da notícia" })));
  });

  it("depois de criar, vai para a notícia salva sem aviso falso de saída (review B-027-2)", async () => {
    vi.mocked(api.criarNoticia).mockImplementation(async (payload) => ({
      ...servidor,
      publicId: "novo",
      versao: 0,
      titulo: payload.titulo,
      resumo: payload.resumo,
      tag: payload.tag,
      slug: payload.slug,
      conteudo: payload.conteudo,
    }));
    vi.mocked(api.buscarNoticiaAdmin).mockImplementation(async () => ({ ...servidor, publicId: "novo", versao: 0 }));
    // Preenche todos os campos (inclusive o corpo, que o jsdom não deixa digitar no ProseMirror)
    // por uma cópia local de notícia nova; o fluxo criar → navegar é o mesmo.
    gravarBackup(null, null, { ...camposDaNoticia(servidor), titulo: "Nova safra", slug: "nova-safra", slugManual: false });
    montar("/admin/noticias/nova");
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole("button", { name: "Restaurar" }));
    await usuario.type(screen.getByRole("textbox", { name: /^Título/ }), "!");
    await usuario.click(screen.getByRole("button", { name: /Detalhes/ }));
    await usuario.click(await screen.findByRole("button", { name: /Salvar rascunho/ }));

    await waitFor(() => expect(screen.getByTestId("local")).toHaveTextContent("/admin/noticias/novo"));
    expect(screen.queryByRole("dialog", { name: "Sair sem salvar?" })).not.toBeInTheDocument();
    expect(vi.mocked(api.criarNoticia).mock.calls[0]?.[0]).toMatchObject({ formatoConteudo: "DOCUMENTO_V1" });
  });

  it("restaurar cópia feita sobre versão antiga leva ao conflito em vez de sobrescrever (review B-027-4)", async () => {
    gravarBackup("p1", 3, { ...camposDaNoticia(servidor), titulo: "Meu texto antigo" });
    vi.mocked(api.atualizarNoticia).mockRejectedValue(new ApiClientError(409, "NOTICIA_VERSION_CONFLICT", "conflito"));
    montar("/admin/noticias/p1");
    const usuario = userEvent.setup();

    await usuario.click(await screen.findByRole("button", { name: "Restaurar" }));
    await usuario.click(screen.getByRole("button", { name: /Detalhes/ }));
    await usuario.click(await screen.findByRole("button", { name: /Salvar rascunho|Salvar alterações/ }));

    await waitFor(() => expect(api.atualizarNoticia).toHaveBeenCalled());
    expect(vi.mocked(api.atualizarNoticia).mock.calls[0]?.[1]).toBe(3);
    expect(await screen.findByRole("dialog", { name: /Outra pessoa salvou/ })).toBeInTheDocument();
  });
});
