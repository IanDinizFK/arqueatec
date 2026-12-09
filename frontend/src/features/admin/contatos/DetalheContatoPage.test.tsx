import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../../lib/api";
import DetalheContatoPage from "./DetalheContatoPage";
import { contatoFixture, PII_FIXTURE, PROTOCOLO_A } from "./fixturesTeste";
import { renderComProviders } from "./renderTeste";
import type { AdminContatoDto } from "./tipos";

const apiClientMock = vi.fn();

vi.mock("../../../lib/api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../../lib/api")>();
  return { ...original, apiClient: (...args: unknown[]) => apiClientMock(...args) };
});

function renderizar(busca = "") {
  return renderComProviders(<DetalheContatoPage />, {
    rota: `/admin/contatos/${PROTOCOLO_A}${busca}`,
    caminho: "/admin/contatos/:protocolo",
  });
}

describe("DetalheContatoPage", () => {
  beforeEach(() => {
    apiClientMock.mockReset();
  });

  it("mostra todas as seções e campos do contato", async () => {
    apiClientMock.mockResolvedValue(contatoFixture());
    renderizar();

    expect(screen.getByRole("status", { name: "Carregando contato" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { level: 1, name: "Contato" })).toBeInTheDocument();
    expect(await screen.findByText(`Protocolo ${PROTOCOLO_A}`)).toBeInTheDocument();

    const solicitante = screen.getByRole("region", { name: "Solicitante" });
    expect(within(solicitante).getByText("Marlene Quintanilha")).toBeInTheDocument();
    expect(within(solicitante).getByText(PII_FIXTURE.localizacao)).toBeInTheDocument();
    expect(within(solicitante).getByText(PII_FIXTURE.email)).toBeInTheDocument();
    expect(within(solicitante).getByText(PII_FIXTURE.telefone)).toBeInTheDocument();
    expect(within(solicitante).getByRole("link", { name: "Responder por e-mail" })).toBeInTheDocument();
    expect(within(solicitante).getByRole("link", { name: "WhatsApp" })).toBeInTheDocument();

    const pedido = screen.getByRole("region", { name: "Pedido" });
    expect(within(pedido).getByText("Produtor")).toBeInTheDocument();
    expect(within(pedido).getByText("Compra")).toBeInTheDocument();
    expect(within(pedido).getByText("NoFire Nanobiogel, NoFire Barreira")).toBeInTheDocument();
    expect(within(pedido).getByText(PII_FIXTURE.mensagem)).toBeInTheDocument();

    const consentimento = screen.getByRole("region", { name: "Consentimento" });
    expect(within(consentimento).getByText("contato-v1-2026-09-14")).toBeInTheDocument();
    expect(within(consentimento).getByText("10/11/2026 14:30")).toBeInTheDocument();
    expect(within(consentimento).getByText("09/05/2027")).toBeInTheDocument();

    const atendimento = screen.getByRole("region", { name: "Atendimento" });
    expect(within(atendimento).getByRole("combobox", { name: "Estado do atendimento" })).toHaveTextContent("Recebida");
    expect(within(atendimento).getByText("Enviado")).toBeInTheDocument();
    expect(within(atendimento).queryByRole("button", { name: "Reenviar e-mail" })).not.toBeInTheDocument();
  });

  it("volta para a lista preservando os filtros", async () => {
    apiClientMock.mockResolvedValue(contatoFixture());
    renderizar("?status=RECEBIDA&pagina=2");

    const voltar = await screen.findByRole("link", { name: "Voltar para contatos" });
    expect(voltar).toHaveAttribute("href", "/admin/contatos?status=RECEBIDA&pagina=2");
  });

  it("altera o estado enviando a versão e atualiza a tela", async () => {
    const atualizado = contatoFixture({ statusAtendimento: "EM_ATENDIMENTO", versao: 1 });
    apiClientMock.mockImplementation(async (_endpoint: string, opcoes?: { method?: string }) =>
      opcoes?.method === "PATCH" ? atualizado : contatoFixture({ versao: 0 }),
    );
    const usuario = userEvent.setup();
    renderizar();

    await usuario.click(await screen.findByRole("combobox", { name: "Estado do atendimento" }));
    await usuario.click(screen.getByRole("option", { name: "Em atendimento" }));

    await waitFor(() =>
      expect(apiClientMock).toHaveBeenCalledWith(
        `/admin/contatos/${PROTOCOLO_A}/status`,
        expect.objectContaining({ method: "PATCH", body: { status: "EM_ATENDIMENTO", versao: 0 } }),
      ),
    );
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Estado do atendimento" })).toHaveTextContent("Em atendimento"),
    );
  });

  it("em 409 mostra o aviso de conflito e refaz a consulta", async () => {
    let buscas = 0;
    apiClientMock.mockImplementation(async (_endpoint: string, opcoes?: { method?: string }) => {
      if (opcoes?.method === "PATCH") {
        throw new ApiClientError(409, "CONTACT_VERSION_CONFLICT", "conflito");
      }
      buscas += 1;
      return buscas === 1 ? contatoFixture({ versao: 0 }) : contatoFixture({ statusAtendimento: "CONCLUIDA", versao: 2 });
    });
    const usuario = userEvent.setup();
    renderizar();

    await usuario.click(await screen.findByRole("combobox", { name: "Estado do atendimento" }));
    await usuario.click(screen.getByRole("option", { name: "Em atendimento" }));

    expect(
      await screen.findByText("Outra pessoa alterou este contato. Os dados foram atualizados."),
    ).toBeInTheDocument();
    await waitFor(() => expect(buscas).toBe(2));
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Estado do atendimento" })).toHaveTextContent("Concluída"),
    );
  });

  it("oferece reenviar e-mail apenas com FALHA e refaz a consulta depois do 202", async () => {
    let falhou = true;
    apiClientMock.mockImplementation(async (_endpoint: string, opcoes?: { method?: string }) => {
      if (opcoes?.method === "POST") {
        falhou = false;
        return undefined;
      }
      return contatoFixture({ statusEmail: falhou ? "FALHA" : "ENVIADO" });
    });
    const usuario = userEvent.setup();
    renderizar();

    await usuario.click(await screen.findByRole("button", { name: "Reenviar e-mail" }));

    // O atraso real é de 3 s (plano §6.5); o padrão do componente é mantido aqui.
    await waitFor(() => expect(screen.queryByRole("button", { name: /Reenvi/ })).not.toBeInTheDocument(), {
      timeout: 5000,
    });
    expect(screen.getByText("Enviado")).toBeInTheDocument();
  }, 10_000);

  it("contato anonimizado: aviso, sem PII e sem ações", async () => {
    const anonimizado: AdminContatoDto = contatoFixture({
      nome: null,
      sobrenome: null,
      localizacao: null,
      email: null,
      telefone: null,
      mensagem: null,
      anonimizadoEm: "2026-11-01T12:00:00Z",
      statusEmail: "FALHA",
    });
    apiClientMock.mockResolvedValue(anonimizado);
    renderizar();

    expect(await screen.findByText(/Dados anonimizados em 01\/11\/2026/)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Solicitante" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Responder por e-mail" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "WhatsApp" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reenviar e-mail" })).not.toBeInTheDocument();
  });

  it("anonimizado que ainda traga PII do servidor não a exibe", async () => {
    apiClientMock.mockResolvedValue(contatoFixture({ anonimizadoEm: "2026-11-01T12:00:00Z" }));
    renderizar();

    await screen.findByText(/Dados anonimizados em/);
    expect(screen.queryByText(PII_FIXTURE.email)).not.toBeInTheDocument();
    expect(screen.queryByText(PII_FIXTURE.mensagem)).not.toBeInTheDocument();
    expect(screen.queryByText(/Marlene/)).not.toBeInTheDocument();
  });

  it("404 mostra estado sem PII e mantém o caminho de volta", async () => {
    apiClientMock.mockRejectedValue(new ApiClientError(404, "NOT_FOUND", "nao encontrado"));
    renderizar();

    expect(await screen.findByText("Contato não encontrado ou anonimizado.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar para contatos" })).toBeInTheDocument();
    expect(apiClientMock).toHaveBeenCalledTimes(1);
  });

  it("outros erros oferecem tentar de novo", async () => {
    apiClientMock.mockRejectedValueOnce(new ApiClientError(500, "HTTP_500", "erro"));
    apiClientMock.mockRejectedValueOnce(new ApiClientError(500, "HTTP_500", "erro"));
    apiClientMock.mockResolvedValue(contatoFixture());
    const usuario = userEvent.setup();
    renderizar();

    expect(await screen.findByText("Não foi possível carregar este contato.", {}, { timeout: 5000 })).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByRole("region", { name: "Solicitante" })).toBeInTheDocument();
  }, 10_000);
});
