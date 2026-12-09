import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../../lib/api";
import { contatoFixture, paginaFixture, PII_FIXTURE, PROTOCOLO_A, PROTOCOLO_B } from "./fixturesTeste";
import ListaContatosPage from "./ListaContatosPage";
import { renderComProviders } from "./renderTeste";

const apiClientMock = vi.fn();

vi.mock("../../../lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../lib/api")>();
  return { ...original, apiClient: (...args: unknown[]) => apiClientMock(...args) };
});

function ultimaChamadaDeLista(): { params: Record<string, unknown> } {
  const chamadas = apiClientMock.mock.calls.filter(([endpoint]) => endpoint === "/admin/contatos");
  return chamadas[chamadas.length - 1]?.[1] as { params: Record<string, unknown> };
}

function renderizar(rota = "/admin/contatos") {
  return renderComProviders(<ListaContatosPage />, { rota });
}

const doisContatos = paginaFixture([
  contatoFixture({ protocolo: PROTOCOLO_A, statusAtendimento: "RECEBIDA", statusEmail: "FALHA" }),
  contatoFixture({
    protocolo: PROTOCOLO_B,
    nome: "Joaquim",
    sobrenome: "Prado",
    email: "joaquim@exemplo.test",
    statusAtendimento: "CONCLUIDA",
    statusEmail: "ENVIADO",
    perfil: "IMPRENSA_COMUNICACAO",
    motivo: "PESQUISA_ACADEMICA",
  }),
]);

describe("ListaContatosPage", () => {
  beforeEach(() => {
    apiClientMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("mostra título, carregamento acessível e depois as colunas da AC-028-001", async () => {
    apiClientMock.mockResolvedValue(doisContatos);
    renderizar();

    expect(screen.getByRole("heading", { level: 1, name: "Contatos" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Carregando contatos" })).toBeInTheDocument();

    const tabela = await screen.findByRole("table", { name: "Contatos recebidos" });
    const cabecalhos = within(tabela).getAllByRole("columnheader").map((c) => c.textContent);
    expect(cabecalhos).toEqual([
      "Protocolo",
      "Recebido em",
      "Nome",
      "E-mail",
      "Perfil",
      "Motivo",
      "Atendimento",
      "E-mail enviado",
    ]);

    const linhas = within(tabela).getAllByRole("row");
    expect(linhas).toHaveLength(3);
    const segunda = within(linhas[2] as HTMLElement);
    expect(segunda.getByText("9D0E5A77")).toBeInTheDocument();
    expect(segunda.getByText("Joaquim Prado")).toBeInTheDocument();
    expect(segunda.getByText("joaquim@exemplo.test")).toBeInTheDocument();
    expect(segunda.getByText("Imprensa / Comunicação")).toBeInTheDocument();
    expect(segunda.getByText("Pesquisa acadêmica")).toBeInTheDocument();
    expect(segunda.getByText("Concluída")).toBeInTheDocument();
    expect(segunda.getByText("Enviado")).toBeInTheDocument();
    expect(screen.getByText("2 contatos")).toBeInTheDocument();
  });

  it("destaca RECEBIDA com selo Novo e sinaliza e-mail com falha", async () => {
    apiClientMock.mockResolvedValue(doisContatos);
    renderizar();

    const tabela = await screen.findByRole("table");
    const [, nova, concluida] = within(tabela).getAllByRole("row") as [HTMLElement, HTMLElement, HTMLElement];

    expect(within(nova).getByText("Novo")).toBeInTheDocument();
    expect(nova).toHaveAttribute("data-novo", "true");
    expect(within(nova).getByText("Falhou")).toBeInTheDocument();
    expect(within(concluida).queryByText("Novo")).not.toBeInTheDocument();
    expect(concluida).not.toHaveAttribute("data-novo");
  });

  it("liga cada protocolo ao detalhe preservando a busca atual", async () => {
    apiClientMock.mockResolvedValue(doisContatos);
    renderizar("/admin/contatos?status=RECEBIDA");

    const link = await screen.findByRole("link", { name: "Abrir contato 3F2B8C1E" });
    expect(link).toHaveAttribute("href", `/admin/contatos/${PROTOCOLO_A}?status=RECEBIDA`);
    expect(link).toHaveAttribute("title", PROTOCOLO_A);
  });

  it("lê filtros da URL e os envia ao backend (datas viram instantes)", async () => {
    apiClientMock.mockResolvedValue(doisContatos);
    renderizar("/admin/contatos?status=EM_ATENDIMENTO&email=FALHA&motivo=COMPRA&perfil=PRODUTOR&de=2026-11-01&ate=2026-11-10&pagina=2");

    await screen.findByRole("table");
    expect(ultimaChamadaDeLista().params).toEqual({
      status: "EM_ATENDIMENTO",
      emailStatus: "FALHA",
      motivo: "COMPRA",
      perfil: "PRODUTOR",
      inicio: "2026-11-01T03:00:00.000Z",
      fim: "2026-11-11T03:00:00.000Z",
      page: 1,
      size: 20,
    });
    expect(screen.getByRole("combobox", { name: "Estado do atendimento" })).toHaveTextContent("Em atendimento");
    expect(screen.getByRole("combobox", { name: "Estado do e-mail" })).toHaveTextContent("Falhou");
    expect(screen.getByLabelText("Recebidos a partir de")).toHaveValue("2026-11-01");
  });

  it("alterar um filtro atualiza a URL sem dados pessoais e zera a página", async () => {
    apiClientMock.mockResolvedValue(doisContatos);
    const usuario = userEvent.setup();
    renderizar("/admin/contatos?pagina=3");

    await screen.findByRole("table");
    await usuario.click(screen.getByRole("combobox", { name: "Motivo" }));
    await usuario.click(screen.getByRole("option", { name: "Candidatura" }));

    await waitFor(() => expect(screen.getByTestId("local-atual")).toHaveTextContent("/admin/contatos?motivo=CANDIDATURA"));
    expect(screen.getByTestId("local-atual").textContent).not.toContain(PII_FIXTURE.email);
    await waitFor(() => expect(ultimaChamadaDeLista().params).toMatchObject({ motivo: "CANDIDATURA", page: 0 }));
  });

  it("limpa os filtros", async () => {
    apiClientMock.mockResolvedValue(doisContatos);
    const usuario = userEvent.setup();
    renderizar("/admin/contatos?status=RECEBIDA");

    await screen.findByRole("table");
    await usuario.click(screen.getByRole("button", { name: "Limpar filtros" }));

    await waitFor(() => expect(screen.getByTestId("local-atual")).toHaveTextContent(/^\/admin\/contatos$/));
    expect(screen.queryByRole("button", { name: "Limpar filtros" })).not.toBeInTheDocument();
  });

  it("não consulta nem exporta com período invertido e explica o erro", async () => {
    apiClientMock.mockResolvedValue(doisContatos);
    renderizar("/admin/contatos?de=2026-11-10&ate=2026-11-01");

    expect(
      await screen.findByText("A data final deve ser igual ou posterior à data inicial."),
    ).toBeInTheDocument();
    expect(apiClientMock).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Exportar CSV" })).toBeDisabled();
  });

  it("pagina: troca de página atualiza a URL", async () => {
    apiClientMock.mockResolvedValue(paginaFixture([contatoFixture()], { totalElements: 45, totalPages: 3 }));
    const usuario = userEvent.setup();
    renderizar();

    await screen.findByRole("table");
    await usuario.click(screen.getByRole("button", { name: "Ir para a página 2" }));

    await waitFor(() => expect(screen.getByTestId("local-atual")).toHaveTextContent("/admin/contatos?pagina=2"));
    await waitFor(() => expect(ultimaChamadaDeLista().params).toMatchObject({ page: 1 }));
  });

  it("estado vazio sem filtros convida à ação; com filtros oferece limpar", async () => {
    apiClientMock.mockResolvedValue(paginaFixture([]));
    const { unmount } = renderizar();
    expect(await screen.findByText("Nenhuma solicitação ainda.")).toBeInTheDocument();
    expect(screen.getByText(/formulário do site aparecem aqui/)).toBeInTheDocument();
    unmount();

    renderizar("/admin/contatos?status=CANCELADA");
    expect(await screen.findByText("Nenhum contato com estes filtros.")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Limpar filtros" }).length).toBeGreaterThan(0);
  });

  it("erro mostra alerta e permite tentar de novo", async () => {
    apiClientMock.mockRejectedValueOnce(new ApiClientError(500, "HTTP_500", "erro"));
    apiClientMock.mockResolvedValue(doisContatos);
    const usuario = userEvent.setup();
    renderizar();

    expect(await screen.findByText("Não foi possível carregar os contatos.")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByRole("table")).toBeInTheDocument();
  });

  it("abre o diálogo de exportação com o aviso LGPD", async () => {
    apiClientMock.mockResolvedValue(doisContatos);
    const usuario = userEvent.setup();
    renderizar("/admin/contatos?status=RECEBIDA");

    await screen.findByRole("table");
    await usuario.click(screen.getByRole("button", { name: "Exportar CSV" }));

    const dialogo = await screen.findByRole("dialog", { name: "Exportar contatos em CSV" });
    expect(within(dialogo).getByText(/Este arquivo contém dados pessoais/)).toBeInTheDocument();
    expect(within(dialogo).getByText("Estado do atendimento: Recebida")).toBeInTheDocument();
  });

  it("no celular exibe cartões empilhados em vez de tabela", async () => {
    vi.stubGlobal(
      "matchMedia",
      (consulta: string) => ({
        matches: consulta.includes("max-width:599"),
        media: consulta,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
        onchange: null,
      }),
    );
    apiClientMock.mockResolvedValue(doisContatos);
    renderizar();

    const lista = await screen.findByRole("list", { name: "Contatos recebidos" });
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const itens = within(lista).getAllByRole("listitem");
    expect(itens).toHaveLength(2);
    expect(within(itens[0] as HTMLElement).getByText("Novo")).toBeInTheDocument();
    expect(within(itens[0] as HTMLElement).getByText("Falhou")).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
