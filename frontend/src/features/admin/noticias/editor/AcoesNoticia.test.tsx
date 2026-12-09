import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AcoesNoticia, type AcoesNoticiaProps } from "./AcoesNoticia";
import { DialogConfirmacao } from "./DialogConfirmacao";

function montar(extra: Partial<AcoesNoticiaProps> = {}) {
  const acoes = { onSalvar: vi.fn(), onPublicar: vi.fn(), onArquivar: vi.fn(), onExcluir: vi.fn() };
  render(
    <AcoesNoticia
      estadoEditorial="RASCUNHO"
      existe
      sujo
      salvando={false}
      pendenciasPublicar={0}
      {...acoes}
      {...extra}
    />,
  );
  return acoes;
}

describe("AcoesNoticia", () => {
  it("rascunho: salva direto, sem confirmação, e mostra o estado do que foi alterado", async () => {
    const user = userEvent.setup();
    const { onSalvar } = montar();

    expect(screen.getByText("Alterações não salvas")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Salvar rascunho" }));

    expect(onSalvar).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("anuncia o estado de salvamento em região educada e mostra 'Tudo salvo' sem alterações", () => {
    montar({ sujo: false });

    const status = screen.getByText("Tudo salvo");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("button", { name: "Salvar rascunho" })).toBeDisabled();
  });

  it("notícia nova e intacta não diz 'Tudo salvo'", () => {
    montar({ existe: false, sujo: false });

    expect(screen.getByText("Notícia ainda não salva")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar rascunho" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Excluir" })).not.toBeInTheDocument();
  });

  it("publicar pede confirmação 'Publicar notícia?' com aviso de que vai ao ar", async () => {
    const user = userEvent.setup();
    const { onPublicar } = montar();

    await user.click(screen.getByRole("button", { name: "Publicar" }));
    const dialogo = await screen.findByRole("dialog", { name: "Publicar notícia?" });
    expect(within(dialogo).getByText(/vai ao ar imediatamente/)).toBeInTheDocument();
    expect(onPublicar).not.toHaveBeenCalled();

    await user.click(within(dialogo).getByRole("button", { name: "Publicar" }));
    expect(onPublicar).toHaveBeenCalledTimes(1);
  });

  it("cancelar a confirmação não executa a ação", async () => {
    const user = userEvent.setup();
    const { onPublicar } = montar();

    await user.click(screen.getByRole("button", { name: "Publicar" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Cancelar" }));

    expect(onPublicar).not.toHaveBeenCalled();
  });

  it("bloqueia Publicar com pendências e mostra o motivo, não só o botão desabilitado", () => {
    montar({ pendenciasPublicar: 2 });

    const publicar = screen.getByRole("button", { name: "Publicar" });
    expect(publicar).toBeDisabled();
    const motivo = screen.getByText("Faltam 2 pendências para publicar. Resolva-as na lista acima.");
    expect(publicar).toHaveAccessibleDescription(motivo.textContent ?? "");
  });

  it("usa o singular com uma pendência", () => {
    montar({ pendenciasPublicar: 1 });

    expect(screen.getByText(/Falta 1 pendência para publicar/)).toBeInTheDocument();
  });

  it("notícia publicada: 'Salvar alterações' confirma que vai ao ar na hora e não oferece Publicar", async () => {
    const user = userEvent.setup();
    const { onSalvar } = montar({ estadoEditorial: "PUBLICADO" });

    expect(screen.queryByRole("button", { name: "Publicar" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
    const dialogo = await screen.findByRole("dialog");
    expect(within(dialogo).getByText("As alterações vão ao ar imediatamente. Salvar?")).toBeInTheDocument();
    expect(onSalvar).not.toHaveBeenCalled();

    await user.click(within(dialogo).getByRole("button", { name: "Salvar alterações" }));
    expect(onSalvar).toHaveBeenCalledTimes(1);
  });

  it("arquivar só aparece em publicada e pede confirmação", async () => {
    const user = userEvent.setup();
    const { onArquivar } = montar({ estadoEditorial: "PUBLICADO" });

    await user.click(screen.getByRole("button", { name: "Arquivar" }));
    await user.click(within(await screen.findByRole("dialog", { name: "Arquivar notícia?" })).getByRole("button", { name: "Arquivar" }));

    expect(onArquivar).toHaveBeenCalledTimes(1);
  });

  it("não oferece Arquivar para rascunho", () => {
    montar();

    expect(screen.queryByRole("button", { name: "Arquivar" })).not.toBeInTheDocument();
  });

  it("excluir é destrutivo: confirmação nomeia a ação e o foco inicial fica em Cancelar", async () => {
    const user = userEvent.setup();
    const { onExcluir } = montar();

    await user.click(screen.getByRole("button", { name: "Excluir" }));
    const dialogo = await screen.findByRole("dialog", { name: "Excluir notícia?" });
    expect(within(dialogo).getByText(/não pode ser desfeita/)).toBeInTheDocument();
    expect(within(dialogo).getByRole("button", { name: "Cancelar" })).toHaveFocus();
    expect(onExcluir).not.toHaveBeenCalled();

    await user.click(within(dialogo).getByRole("button", { name: "Excluir" }));
    expect(onExcluir).toHaveBeenCalledTimes(1);
  });

  it("enquanto salva, desabilita as ações e marca o grupo como ocupado", () => {
    montar({ salvando: true, estadoEditorial: "RASCUNHO" });

    expect(screen.getByRole("group", { name: "Ações da notícia" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Salvar rascunho" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Salvar rascunho" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Publicar" })).toBeDisabled();
    expect(screen.getByText("Salvando…")).toBeInTheDocument();
  });
});

describe("DialogConfirmacao", () => {
  it("mostra falha dentro do diálogo e bloqueia os botões enquanto carrega", () => {
    render(
      <DialogConfirmacao
        aberto
        titulo="Excluir notícia?"
        descricao="Texto"
        confirmar="Excluir"
        carregando
        erro="Não foi possível excluir."
        onConfirmar={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    const dialogo = screen.getByRole("dialog", { name: "Excluir notícia?" });
    expect(dialogo).toHaveAttribute("aria-busy", "true");
    expect(within(dialogo).getByRole("alert")).toHaveTextContent("Não foi possível excluir.");
    expect(within(dialogo).getByRole("button", { name: "Cancelar" })).toBeDisabled();
    expect(within(dialogo).getByRole("button", { name: "Excluir" })).toBeDisabled();
  });
});
