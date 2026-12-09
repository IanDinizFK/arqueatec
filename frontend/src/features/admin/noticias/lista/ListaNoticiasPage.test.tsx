import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../../../lib/api";
import type { NoticiaPageDto } from "../../../noticias/api";
import type { AdminNoticiaDto } from "../api";
import { PREFIXO_BACKUP, TTL_BACKUP_MS } from "../editor/useBackupLocal";
import { ListaNoticiasPage } from "./ListaNoticiasPage";

const apiClientMock = vi.fn();

vi.mock("../../../../lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../../lib/api")>();
  return { ...original, apiClient: (...args: unknown[]) => apiClientMock(...args) };
});

function noticia(parcial: Partial<AdminNoticiaDto> = {}): AdminNoticiaDto {
  return {
    publicId: "n-1",
    slug: "queimada",
    tag: "Prevenção",
    titulo: "Queimada controlada",
    resumo: "Resumo",
    conteudo: "{}",
    dataPublicacao: new Date(2026, 2, 10, 15, 30).toISOString(),
    imagemPublicId: null,
    imagemUrl: null,
    imagemAlt: null,
    destino: null,
    estado: "PUBLICADO",
    ordem: 0,
    versao: 3,
    ...parcial,
  };
}

function pagina(itens: readonly AdminNoticiaDto[], extra: Partial<NoticiaPageDto<AdminNoticiaDto>> = {}): NoticiaPageDto<AdminNoticiaDto> {
  return { content: itens, page: 0, size: 20, totalElements: itens.length, totalPages: 1, first: true, last: true, ...extra };
}

const tres = pagina([
  noticia(),
  noticia({ publicId: "n-2", titulo: "Rascunho de teste", estado: "RASCUNHO", dataPublicacao: null, versao: 1 }),
  noticia({ publicId: "n-3", titulo: "Notícia antiga", estado: "ARQUIVADO", versao: 7 }),
]);

function Local() {
  const { pathname, search } = useLocation();
  return <p data-testid="local">{`${pathname}${search}`}</p>;
}

function renderizar(rota = "/admin/noticias") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const resultado = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[rota]}>
        <Local />
        <Routes>
          <Route path="/admin/noticias" element={<ListaNoticiasPage />} />
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { ...resultado, client };
}

function chamadasDeLista(): { params: Record<string, unknown> }[] {
  return apiClientMock.mock.calls.filter(([endpoint, opcoes]) => endpoint === "/admin/noticias" && !opcoes.method).map(([, opcoes]) => opcoes);
}

function ultimaChamadaDeLista() {
  const chamadas = chamadasDeLista();
  return chamadas[chamadas.length - 1];
}

describe("ListaNoticiasPage", () => {
  beforeEach(() => {
    apiClientMock.mockReset();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("mostra o título, o carregamento e os cards de notícias", async () => {
    apiClientMock.mockResolvedValue(tres);
    renderizar();

    expect(screen.getByRole("heading", { level: 1, name: "Notícias" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nova notícia" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Carregando notícias" })).toBeInTheDocument();

    const lista = await screen.findByRole("list", { name: "Notícias" });
    expect(within(lista).getAllByRole("listitem")).toHaveLength(3);
    expect(within(lista).getAllByText("Resumo")[0]).toBeInTheDocument();
    expect(screen.getByText("3 notícias")).toBeInTheDocument();
  });

  it("estados em texto: Publicada, Rascunho e Arquivada; data é exibida quando disponível", async () => {
    apiClientMock.mockResolvedValue(tres);
    renderizar();

    const cartoes = within(await screen.findByRole("list", { name: "Notícias" })).getAllByRole("listitem");
    expect(within(cartoes[0] as HTMLElement).getByText("Publicada")).toHaveAttribute("data-estado", "PUBLICADO");
    expect(within(cartoes[1] as HTMLElement).getByText("Rascunho")).toBeInTheDocument();
    expect(within(cartoes[2] as HTMLElement).getByText("Arquivada")).toBeInTheDocument();
    expect(within(cartoes[0] as HTMLElement).getByText(/10\/03\/2026/)).toBeInTheDocument();
  });

  it("lista com a primeira página (page 0, size 20) e sem filtros", async () => {
    apiClientMock.mockResolvedValue(tres);
    renderizar();
    await screen.findByRole("list", { name: "Notícias" });

    expect(ultimaChamadaDeLista().params).toEqual({ q: undefined, estado: undefined, page: 0, size: 20 });
  });

  it("mostra a capa e as ações da notícia no card", async () => {
    apiClientMock.mockResolvedValue(pagina([noticia({ imagemUrl: "/api/v1/public/imagens/capa", imagemAlt: "Brigada em campo" })]));
    renderizar();

    const card = within(await screen.findByRole("listitem"));
    expect(card.getByRole("img", { name: "Brigada em campo" }).getAttribute("src")).toMatch(/\/api\/v1\/public\/imagens\/capa$/);
    expect(card.getByRole("link", { name: "Editar notícia: Queimada controlada" })).toHaveAttribute("href", "/admin/noticias/n-1");
    expect(card.getByRole("button", { name: "Excluir notícia: Queimada controlada" })).toHaveTextContent("Apagar");
  });

  it("Nova notícia navega para /admin/noticias/nova", async () => {
    const user = userEvent.setup();
    apiClientMock.mockResolvedValue(tres);
    renderizar();

    await user.click(screen.getByRole("button", { name: "Nova notícia" }));

    expect(screen.getByTestId("local")).toHaveTextContent("/admin/noticias/nova");
  });

  it("Editar leva ao editor da notícia pelo publicId", async () => {
    const user = userEvent.setup();
    apiClientMock.mockResolvedValue(tres);
    renderizar();

    await user.click(await screen.findByRole("link", { name: "Editar notícia: Queimada controlada" }));

    expect(screen.getByTestId("local")).toHaveTextContent("/admin/noticias/n-1");
  });

  it("busca com atraso de 300 ms: um único pedido com q e a URL atualizada", async () => {
    apiClientMock.mockResolvedValue(tres);
    renderizar();
    await screen.findByRole("list", { name: "Notícias" });
    const antes = chamadasDeLista().length;

    // userEvent sem relógio falso: digitar leva menos de 300 ms entre teclas.
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Buscar por título"), "fogo");

    expect(chamadasDeLista()).toHaveLength(antes);
    await waitFor(() => expect(screen.getByTestId("local")).toHaveTextContent("/admin/noticias?q=fogo"), { timeout: 2000 });
    await waitFor(() => expect(ultimaChamadaDeLista().params).toMatchObject({ q: "fogo", page: 0 }));
    expect(chamadasDeLista()).toHaveLength(antes + 1);
  });

  it("filtro de estado atualiza a URL e a consulta; 'Todas' limpa", async () => {
    const user = userEvent.setup();
    apiClientMock.mockResolvedValue(tres);
    renderizar();
    await screen.findByRole("list", { name: "Notícias" });

    await user.selectOptions(screen.getByLabelText("Estado"), "Publicada");
    await waitFor(() => expect(ultimaChamadaDeLista().params).toMatchObject({ estado: "PUBLICADO", page: 0 }));
    expect(screen.getByTestId("local")).toHaveTextContent("/admin/noticias?estado=PUBLICADO");

    await user.selectOptions(screen.getByLabelText("Estado"), "Todas");
    await waitFor(() => expect(screen.getByTestId("local")).toHaveTextContent(/^\/admin\/noticias$/));
  });

  it("restaura busca, estado e página a partir da URL", async () => {
    apiClientMock.mockResolvedValue(pagina(tres.content, { page: 2, totalElements: 60, totalPages: 3, first: false }));
    renderizar("/admin/noticias?q=fogo&estado=RASCUNHO&pagina=3");

    expect(screen.getByLabelText("Buscar por título")).toHaveValue("fogo");
    expect(screen.getByLabelText("Estado")).toHaveValue("RASCUNHO");
    await screen.findByRole("list", { name: "Notícias" });
    expect(ultimaChamadaDeLista().params).toEqual({ q: "fogo", estado: "RASCUNHO", page: 2, size: 20 });
  });

  it("pagina de 20 em 20 e atualiza a URL", async () => {
    const user = userEvent.setup();
    apiClientMock.mockResolvedValue(pagina(tres.content, { totalElements: 45, totalPages: 3 }));
    renderizar();

    const paginacao = await screen.findByRole("navigation", { name: "Paginação de notícias" });
    await user.click(within(paginacao).getByRole("button", { name: "Ir para a página 2" }));

    expect(screen.getByTestId("local")).toHaveTextContent("?pagina=2");
    await waitFor(() => expect(ultimaChamadaDeLista().params).toMatchObject({ page: 1 }));
  });

  it("vazio sem filtros convida a escrever a primeira notícia", async () => {
    apiClientMock.mockResolvedValue(pagina([]));
    renderizar();

    expect(await screen.findByText("Nenhuma notícia ainda. Escreva a primeira.")).toBeInTheDocument();
  });

  it("vazio com filtros oferece limpar", async () => {
    const user = userEvent.setup();
    apiClientMock.mockResolvedValue(pagina([]));
    renderizar("/admin/noticias?estado=ARQUIVADO");

    expect(await screen.findByText("Nenhuma notícia com estes filtros.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));

    await waitFor(() => expect(screen.getByTestId("local")).toHaveTextContent(/^\/admin\/noticias$/));
    expect(screen.getByLabelText("Estado")).toHaveValue("");
  });

  it("erro de carregamento mostra mensagem e permite tentar de novo", async () => {
    const user = userEvent.setup();
    apiClientMock.mockRejectedValueOnce(new ApiClientError(500, "ERRO", "falha"));
    apiClientMock.mockResolvedValue(tres);
    renderizar();

    expect(await screen.findByText("Não foi possível carregar as notícias.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByRole("list", { name: "Notícias" })).toBeInTheDocument();
  });

  it("Arquivar só existe em publicada e confirma nomeando o título", async () => {
    const user = userEvent.setup();
    apiClientMock.mockResolvedValue(tres);
    renderizar();
    await screen.findByRole("list", { name: "Notícias" });

    expect(screen.getAllByRole("button", { name: /^Arquivar notícia/ })).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Arquivar notícia: Queimada controlada" }));

    const dialogo = await screen.findByRole("dialog", { name: "Arquivar notícia?" });
    expect(dialogo).toHaveTextContent("“Queimada controlada” sai do site e continua salva no painel.");
  });

  it("confirmar arquivar chama PATCH com a versão, invalida a lista e avisa", async () => {
    const user = userEvent.setup();
    apiClientMock.mockImplementation((_endpoint: string, opcoes: { method?: string }) =>
      Promise.resolve(opcoes.method === "PATCH" ? noticia({ estado: "ARQUIVADO" }) : tres),
    );
    renderizar();
    await screen.findByRole("list", { name: "Notícias" });
    const antes = chamadasDeLista().length;

    await user.click(screen.getByRole("button", { name: "Arquivar notícia: Queimada controlada" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Arquivar" }));

    await waitFor(() =>
      expect(apiClientMock).toHaveBeenCalledWith("/admin/noticias/n-1/estado", expect.objectContaining({ method: "PATCH", body: { estado: "ARQUIVADO", versao: 3 } })),
    );
    expect(await screen.findByText("Notícia arquivada")).toBeInTheDocument();
    await waitFor(() => expect(chamadasDeLista().length).toBeGreaterThan(antes));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("Excluir é destrutivo: confirma nomeando o título e só então chama DELETE", async () => {
    const user = userEvent.setup();
    apiClientMock.mockImplementation((_endpoint: string, opcoes: { method?: string }) =>
      Promise.resolve(opcoes.method === "DELETE" ? undefined : tres),
    );
    renderizar();
    await screen.findByRole("list", { name: "Notícias" });

    await user.click(screen.getByRole("button", { name: "Excluir notícia: Rascunho de teste" }));
    const dialogo = await screen.findByRole("dialog", { name: "Excluir notícia?" });
    expect(dialogo).toHaveTextContent("“Rascunho de teste” será apagada para sempre");
    expect(apiClientMock).not.toHaveBeenCalledWith(expect.stringContaining("/n-2"), expect.anything());

    await user.click(within(dialogo).getByRole("button", { name: "Excluir" }));

    await waitFor(() =>
      expect(apiClientMock).toHaveBeenCalledWith("/admin/noticias/n-2", expect.objectContaining({ method: "DELETE", params: { versao: 1 } })),
    );
    expect(await screen.findByText("Notícia excluída")).toBeInTheDocument();
  });

  it("cancelar a exclusão não chama a API", async () => {
    const user = userEvent.setup();
    apiClientMock.mockResolvedValue(tres);
    renderizar();
    await screen.findByRole("list", { name: "Notícias" });

    await user.click(screen.getByRole("button", { name: "Excluir notícia: Rascunho de teste" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Cancelar" }));

    expect(apiClientMock.mock.calls.some(([, opcoes]) => opcoes?.method === "DELETE")).toBe(false);
  });

  it("falha ao excluir mantém o diálogo aberto com a mensagem", async () => {
    const user = userEvent.setup();
    apiClientMock.mockImplementation((_endpoint: string, opcoes: { method?: string }) =>
      opcoes.method === "DELETE" ? Promise.reject(new ApiClientError(409, "CONFLITO", "conflito")) : Promise.resolve(tres),
    );
    renderizar();
    await screen.findByRole("list", { name: "Notícias" });

    await user.click(screen.getByRole("button", { name: "Excluir notícia: Rascunho de teste" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Excluir" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível excluir a notícia. Tente de novo.");
    expect(screen.getByRole("dialog", { name: "Excluir notícia?" })).toBeInTheDocument();
  });

  it("abaixo de 600 px mantém cards com ações acessíveis", async () => {
    vi.stubGlobal("matchMedia", (consulta: string) => ({
      matches: consulta.includes("max-width:599.95px"),
      media: consulta,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
    }));
    apiClientMock.mockResolvedValue(tres);
    renderizar();

    const lista = await screen.findByRole("list", { name: "Notícias" });
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const cartoes = within(lista).getAllByRole("listitem");
    expect(cartoes).toHaveLength(3);
    expect(within(cartoes[0] as HTMLElement).getByRole("link", { name: "Editar notícia: Queimada controlada" })).toBeInTheDocument();
    expect(within(cartoes[0] as HTMLElement).getByText("Publicada")).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("limpa os backups locais expirados uma vez ao abrir a lista", async () => {
    const velho = Date.now() - TTL_BACKUP_MS - 1000;
    window.localStorage.setItem(`${PREFIXO_BACKUP}velha`, JSON.stringify({ v: 1, versaoOrigem: 1, salvoEm: velho, campos: {} }));
    window.localStorage.setItem(`${PREFIXO_BACKUP}recente`, JSON.stringify({ v: 1, versaoOrigem: 1, salvoEm: Date.now(), campos: {} }));
    apiClientMock.mockResolvedValue(tres);
    renderizar();
    await screen.findByRole("list", { name: "Notícias" });

    expect(window.localStorage.getItem(`${PREFIXO_BACKUP}velha`)).toBeNull();
    expect(window.localStorage.getItem(`${PREFIXO_BACKUP}recente`)).not.toBeNull();
  });
});
