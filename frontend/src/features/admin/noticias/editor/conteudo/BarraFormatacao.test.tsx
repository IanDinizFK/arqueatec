import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { BarraFormatacao } from "./BarraFormatacao";
import { criarExtensoes } from "./extensoes";

// O jsdom não implementa medidas de layout; o ProseMirror as usa ao rolar a seleção para a vista.
beforeAll(() => {
  const vazio = { length: 0, item: () => null, [Symbol.iterator]: function* () {} } as unknown as DOMRectList;
  Range.prototype.getClientRects = () => vazio;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

const ROTULOS = [
  "Parágrafo",
  "Subtítulo",
  "Seção",
  "Negrito",
  "Itálico",
  "Lista",
  "Lista numerada",
  "Citação",
  "Link",
  "Inserir imagem",
];

interface Props {
  readonly totalFiguras?: number;
  readonly onInserirImagem?: (arquivo: File) => void;
  readonly onEditor?: (editor: Editor) => void;
}

function Harness({ totalFiguras = 0, onInserirImagem = () => undefined, onEditor }: Props) {
  const editor = useEditor({
    extensions: criarExtensoes("Escreva"),
    content: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Texto de teste" }] }] },
    immediatelyRender: true,
    onCreate: ({ editor: criado }) => onEditor?.(criado),
  });
  return (
    <>
      <BarraFormatacao editor={editor} onInserirImagem={onInserirImagem} totalFiguras={totalFiguras} />
      <EditorContent editor={editor} />
    </>
  );
}

async function montar(props: Props = {}) {
  let instancia: Editor | null = null;
  render(<Harness {...props} onEditor={(e) => (instancia = e)} />);
  await waitFor(() => expect(instancia).not.toBeNull());
  const editor = instancia as unknown as Editor;
  return { editor, barra: screen.getByRole("toolbar", { name: "Formatação do texto" }) };
}

const selecionarTudo = (editor: Editor) => act(() => void editor.commands.selectAll());

describe("BarraFormatacao", () => {
  it("é uma barra de ferramentas rotulada com os dez recursos na ordem combinada", async () => {
    const { barra } = await montar();

    const botoes = within(barra).getAllByRole("button");
    expect(botoes.map((b) => b.getAttribute("aria-label"))).toEqual(ROTULOS);
  });

  it("os recursos que alternam expõem aria-pressed; Inserir imagem é só ação", async () => {
    const { barra } = await montar();

    for (const rotulo of ROTULOS.slice(0, 9)) {
      expect(within(barra).getByRole("button", { name: rotulo })).toHaveAttribute("aria-pressed");
    }
    expect(within(barra).getByRole("button", { name: "Inserir imagem" })).not.toHaveAttribute("aria-pressed");
  });

  it("acompanha o editor: o parágrafo começa pressionado e Negrito alterna o estado e o texto", async () => {
    const user = userEvent.setup();
    const { editor, barra } = await montar();
    expect(within(barra).getByRole("button", { name: "Parágrafo" })).toHaveAttribute("aria-pressed", "true");

    selecionarTudo(editor);
    await user.click(within(barra).getByRole("button", { name: "Negrito" }));

    expect(editor.isActive("bold")).toBe(true);
    await waitFor(() => expect(within(barra).getByRole("button", { name: "Negrito" })).toHaveAttribute("aria-pressed", "true"));
  });

  it("Subtítulo e Seção viram H2 e H3 e deixam Parágrafo despressionado", async () => {
    const user = userEvent.setup();
    const { editor, barra } = await montar();

    await user.click(within(barra).getByRole("button", { name: "Subtítulo" }));
    expect(editor.isActive("heading", { level: 2 })).toBe(true);
    await waitFor(() => expect(within(barra).getByRole("button", { name: "Subtítulo" })).toHaveAttribute("aria-pressed", "true"));
    expect(within(barra).getByRole("button", { name: "Parágrafo" })).toHaveAttribute("aria-pressed", "false");

    await user.click(within(barra).getByRole("button", { name: "Seção" }));
    expect(editor.isActive("heading", { level: 3 })).toBe(true);
  });

  it("Lista, Lista numerada e Citação alternam o bloco", async () => {
    const user = userEvent.setup();
    const { editor, barra } = await montar();

    await user.click(within(barra).getByRole("button", { name: "Lista" }));
    expect(editor.isActive("bulletList")).toBe(true);
    await user.click(within(barra).getByRole("button", { name: "Lista" }));
    expect(editor.isActive("bulletList")).toBe(false);
    await user.click(within(barra).getByRole("button", { name: "Lista numerada" }));
    expect(editor.isActive("orderedList")).toBe(true);
    await user.click(within(barra).getByRole("button", { name: "Lista numerada" }));
    await user.click(within(barra).getByRole("button", { name: "Citação" }));
    expect(editor.isActive("blockquote")).toBe(true);
    await waitFor(() => expect(within(barra).getByRole("button", { name: "Citação" })).toHaveAttribute("aria-pressed", "true"));
  });

  it("tem um único item na ordem de tabulação e as setas percorrem os botões", async () => {
    const user = userEvent.setup();
    const { barra } = await montar();
    const botoes = within(barra).getAllByRole("button");

    expect(botoes.filter((b) => b.tabIndex === 0)).toHaveLength(1);
    botoes[0]?.focus();
    await user.keyboard("{ArrowRight}");
    expect(botoes[1]).toHaveFocus();
    expect(botoes[1]?.tabIndex).toBe(0);
    expect(botoes[0]?.tabIndex).toBe(-1);

    await user.keyboard("{End}");
    expect(botoes[9]).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(botoes[0]).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(botoes[9]).toHaveFocus();
    await user.keyboard("{Home}");
    expect(botoes[0]).toHaveFocus();
  });

  it("descreve os atalhos para leitores de tela por aria-describedby", async () => {
    const { barra } = await montar();

    const descricao = barra.getAttribute("aria-describedby");
    expect(descricao).toBeTruthy();
    const texto = document.getElementById(descricao ?? "")?.textContent ?? "";
    for (const atalho of ["Ctrl+B", "Ctrl+I", "Ctrl+K", "Ctrl+Alt+2", "Ctrl+Alt+3", "Ctrl+Shift+8", "Ctrl+Shift+7", "Ctrl+Shift+B"]) {
      expect(texto).toContain(atalho);
    }
  });

  it("Link só vale com texto selecionado: sem seleção fica indisponível com a dica", async () => {
    const user = userEvent.setup();
    const { editor, barra } = await montar();
    act(() => void editor.commands.setTextSelection(1));

    const link = within(barra).getByRole("button", { name: "Link" });
    await waitFor(() => expect(link).toHaveAttribute("aria-disabled", "true"));
    await user.click(link);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Link com seleção abre o diálogo, recusa endereços inseguros e aplica um https válido", async () => {
    const user = userEvent.setup();
    const { editor, barra } = await montar();
    selecionarTudo(editor);
    await waitFor(() => expect(within(barra).getByRole("button", { name: "Link" })).not.toHaveAttribute("aria-disabled"));

    await user.click(within(barra).getByRole("button", { name: "Link" }));
    const dialogo = await screen.findByRole("dialog", { name: "Adicionar link" });
    const campo = within(dialogo).getByLabelText("Endereço do link");

    await user.type(campo, "javascript:alert(1)");
    await user.click(within(dialogo).getByRole("button", { name: "Aplicar link" }));
    expect(campo).toBeInvalid();
    expect(campo).toHaveAccessibleDescription(/começando com \/, ou um link que comece com https:\/\//);
    expect(editor.isActive("link")).toBe(false);

    await user.clear(campo);
    await user.type(campo, "http://inseguro.com.br");
    await user.click(within(dialogo).getByRole("button", { name: "Aplicar link" }));
    expect(campo).toBeInvalid();

    await user.clear(campo);
    await user.type(campo, "https://www.exemplo.com.br/pagina");
    await user.click(within(dialogo).getByRole("button", { name: "Aplicar link" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(editor.getAttributes("link").href).toBe("https://www.exemplo.com.br/pagina");
    await waitFor(() => expect(within(barra).getByRole("button", { name: "Link" })).toHaveAttribute("aria-pressed", "true"));
  });

  it("aceita caminho interno e, em link existente, oferece Remover link", async () => {
    const user = userEvent.setup();
    const { editor, barra } = await montar();
    selecionarTudo(editor);
    act(() => void editor.chain().setLink({ href: "/contato" }).run());
    await waitFor(() => expect(within(barra).getByRole("button", { name: "Link" })).toHaveAttribute("aria-pressed", "true"));

    await user.click(within(barra).getByRole("button", { name: "Link" }));
    const dialogo = await screen.findByRole("dialog", { name: "Alterar link" });
    expect(within(dialogo).getByLabelText("Endereço do link")).toHaveValue("/contato");

    await user.click(within(dialogo).getByRole("button", { name: "Remover link" }));
    await waitFor(() => expect(editor.isActive("link")).toBe(false));
  });

  it("Ctrl+K no corpo abre o diálogo de link", async () => {
    const { editor } = await montar();
    selecionarTudo(editor);

    fireEvent.keyDown(editor.view.dom, { key: "k", ctrlKey: true });

    expect(await screen.findByRole("dialog", { name: "Adicionar link" })).toBeInTheDocument();
  });

  it("Inserir imagem abre o seletor e entrega o arquivo escolhido", async () => {
    const user = userEvent.setup();
    const onInserirImagem = vi.fn();
    const { barra } = await montar({ onInserirImagem });
    const entrada = screen.getByTestId("entrada-imagem-corpo");
    expect(entrada).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
    const clique = vi.spyOn(entrada, "click");

    await user.click(within(barra).getByRole("button", { name: "Inserir imagem" }));
    expect(clique).toHaveBeenCalled();

    const arquivo = new File(["x"], "foto.png", { type: "image/png" });
    await user.upload(entrada, arquivo);
    expect(onInserirImagem).toHaveBeenCalledWith(arquivo);
  });

  it("com 10 figuras, Inserir imagem fica indisponível, explica o limite e não abre o seletor", async () => {
    const user = userEvent.setup();
    const { barra } = await montar({ totalFiguras: 10 });
    const botao = within(barra).getByRole("button", { name: "Inserir imagem" });
    const clique = vi.spyOn(screen.getByTestId("entrada-imagem-corpo"), "click");

    expect(botao).toHaveAttribute("aria-disabled", "true");
    await user.click(botao);
    expect(clique).not.toHaveBeenCalled();

    await user.hover(botao);
    expect(await screen.findByText("Limite de 10 imagens no texto", {}, { timeout: 2000 })).toBeInTheDocument();
  });

  it("sem editor, a barra renderiza com todos os botões indisponíveis", () => {
    render(<BarraFormatacao editor={null} onInserirImagem={() => undefined} totalFiguras={0} />);

    const botoes = within(screen.getByRole("toolbar")).getAllByRole("button");
    expect(botoes).toHaveLength(10);
    for (const botao of botoes) expect(botao).toHaveAttribute("aria-disabled", "true");
  });
});
