import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../../lib/api";
import { DefinirContatosNovosContext } from "../contadores";
import AdminInicio from "./AdminInicio";

const apiClientMock = vi.fn();

vi.mock("../../../lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../lib/api")>();
  return { ...original, apiClient: (...args: unknown[]) => apiClientMock(...args) };
});

function pagina(totalElements: number) {
  return { content: [], page: 0, size: 1, totalElements, totalPages: totalElements, first: true, last: true };
}

function renderizar(definirContatos: (n: number | undefined) => void = () => undefined) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const resultado = render(
    <QueryClientProvider client={queryClient}>
      <DefinirContatosNovosContext.Provider value={definirContatos}>
        <MemoryRouter>
          <AdminInicio />
        </MemoryRouter>
      </DefinirContatosNovosContext.Provider>
    </QueryClientProvider>,
  );
  return { ...resultado, queryClient };
}

describe("AdminInicio", () => {
  beforeEach(() => {
    apiClientMock.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("mostra título, estados de carregamento acessíveis e depois as duas áreas com contagens", async () => {
    apiClientMock.mockImplementation(async (endpoint: string) =>
      endpoint === "/admin/noticias" ? pagina(3) : pagina(2),
    );

    renderizar();

    expect(screen.getByRole("heading", { level: 1, name: "Início" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Carregando notícias" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Carregando contatos" })).toBeInTheDocument();

    const noticias = await screen.findByRole("region", { name: "Notícias" });
    await waitFor(() => expect(within(noticias).getByText("rascunhos aguardando publicação.")).toBeInTheDocument());
    expect(within(noticias).getByText("3")).toBeInTheDocument();
    expect(within(noticias).getByRole("link", { name: "Ver rascunhos" })).toHaveAttribute(
      "href",
      "/admin/noticias?estado=RASCUNHO",
    );

    const contatos = screen.getByRole("region", { name: "Contatos" });
    expect(await within(contatos).findByText("solicitações recebidas para atender.")).toBeInTheDocument();
    expect(within(contatos).getByRole("link", { name: "Atender solicitações" })).toHaveAttribute(
      "href",
      "/admin/contatos?status=RECEBIDA",
    );
  });

  it("consulta as contagens com autenticação, filtro e size=1, sob chaves de cache administrativas", async () => {
    apiClientMock.mockResolvedValue(pagina(0));

    const { queryClient } = renderizar();
    await screen.findByText("Nenhum rascunho no momento. Escreva a próxima notícia.");

    expect(apiClientMock).toHaveBeenCalledWith("/admin/noticias", {
      auth: true,
      params: { estado: "RASCUNHO", size: 1 },
    });
    expect(apiClientMock).toHaveBeenCalledWith("/admin/contatos", {
      auth: true,
      params: { status: "RECEBIDA", size: 1 },
    });
    const chaves = queryClient.getQueryCache().getAll().map((consulta) => consulta.queryKey);
    expect(chaves.every((chave) => chave[0] === "admin")).toBe(true);
    expect(chaves.some((chave) => chave[0] === "admin" && chave[1] === "contatos")).toBe(true);
  });

  it("usa singular quando há apenas um item", async () => {
    apiClientMock.mockResolvedValue(pagina(1));

    renderizar();

    expect(await screen.findByText("rascunho aguardando publicação.")).toBeInTheDocument();
    expect(screen.getByText("solicitação recebida para atender.")).toBeInTheDocument();
  });

  it("convida à ação quando não há itens", async () => {
    apiClientMock.mockResolvedValue(pagina(0));

    renderizar();

    expect(await screen.findByText("Nenhum rascunho no momento. Escreva a próxima notícia.")).toBeInTheDocument();
    expect(screen.getByText("Nenhuma solicitação nova. Tudo em dia.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para notícias" })).toHaveAttribute("href", "/admin/noticias");
    expect(screen.getByRole("link", { name: "Ir para contatos" })).toHaveAttribute("href", "/admin/contatos");
  });

  it("informa a quantidade de contatos novos ao menu", async () => {
    apiClientMock.mockImplementation(async (endpoint: string) =>
      endpoint === "/admin/noticias" ? pagina(0) : pagina(5),
    );
    const definir = vi.fn();

    renderizar(definir);

    await waitFor(() => expect(definir).toHaveBeenCalledWith(5));
  });

  it("mostra erro anunciado em cada área e permite tentar de novo", async () => {
    const user = userEvent.setup();
    apiClientMock.mockImplementation(async (endpoint: string) => {
      if (endpoint === "/admin/noticias") throw new ApiClientError(500, "INTERNAL_ERROR", "Falha");
      return pagina(2);
    });

    renderizar();

    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent("Não foi possível carregar os rascunhos.");
    expect(await screen.findByText("solicitações recebidas para atender.")).toBeInTheDocument();

    apiClientMock.mockImplementation(async () => pagina(4));
    await user.click(within(alerta).getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("rascunhos aguardando publicação.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
