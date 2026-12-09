import { describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Editor } from "@tiptap/react";
import type { DocumentoEditorial } from "../../../../noticias/documento-editorial";
import { EditorConteudo } from "./EditorConteudo";

const IMG = "11111111-1111-4111-8111-111111111111";

const documento: DocumentoEditorial = {
  type: "doc",
  content: [
    { type: "paragraph", content: [{ type: "text", text: "Abertura", marks: [] }] },
    { type: "figura", attrs: { imagemPublicId: IMG, alt: "", legenda: "Campo" } },
  ],
};

function montar(extra: Partial<React.ComponentProps<typeof EditorConteudo>> = {}) {
  const onChange = vi.fn();
  let instancia: Editor | null = null;
  render(
    <EditorConteudo
      conteudoInicial={documento}
      onChange={onChange}
      figuras={{ urls: { [IMG]: "/api/v1/public/imagens/" + IMG }, erros: {}, exigirAlt: true }}
      onEditorPronto={(editor) => {
        instancia = editor;
      }}
      {...extra}
    />,
  );
  return { onChange, editor: () => instancia };
}

describe("EditorConteudo", () => {
  it("renderiza o corpo como área de texto rotulada e a figura com campos acessíveis", async () => {
    montar();

    expect(screen.getByRole("textbox", { name: "Corpo da notícia" })).toHaveTextContent("Abertura");
    expect(await screen.findByRole("group", { name: "Imagem do corpo da notícia" })).toBeInTheDocument();
    const alt = screen.getByLabelText(/Descrição da imagem/);
    expect(alt).toBeRequired();
    expect(screen.getByText("Descreva esta imagem para quem usa leitor de tela.")).toBeInTheDocument();
    expect(screen.getByLabelText("Legenda (opcional)")).toHaveValue("Campo");
  });

  it("emite o documento normalizado ao editar, sem atributos extras do Tiptap", async () => {
    const { onChange, editor } = montar();
    await waitFor(() => expect(editor()).not.toBeNull());

    act(() => {
      editor()?.chain().focus("end").insertContent(" texto").run();
      editor()?.commands.setTextSelection({ from: 1, to: 9 });
      editor()?.chain().setLink({ href: "https://inpe.br" }).toggleBold().run();
    });

    const ultimo = onChange.mock.calls.at(-1)?.[0] as DocumentoEditorial;
    expect(ultimo.type).toBe("doc");
    const json = JSON.stringify(ultimo);
    expect(json).toContain('"href":"https://inpe.br"');
    expect(json).not.toContain("target");
    expect(json).not.toContain("rel");
  });

  it("não aceita links fora da lista permitida", async () => {
    const { editor } = montar();
    await waitFor(() => expect(editor()).not.toBeNull());

    act(() => {
      editor()?.commands.setTextSelection({ from: 1, to: 9 });
      editor()?.chain().setLink({ href: "javascript:alert(1)" }).run();
    });

    expect(JSON.stringify(editor()?.getJSON())).not.toContain("javascript:");
  });

  it("atualiza o alt da figura pelo campo e inclui no documento", async () => {
    const { onChange } = montar();
    const alt = await screen.findByLabelText(/Descrição da imagem/);

    await userEvent.type(alt, "Brigada");

    const ultimo = onChange.mock.calls.at(-1)?.[0] as DocumentoEditorial;
    expect(ultimo.content[1]).toEqual({ type: "figura", attrs: { imagemPublicId: IMG, alt: "Brigada", legenda: "Campo" } });
  });

  it("mostra o erro do corpo e marca a área como inválida", () => {
    montar({ erro: "Escreva o corpo da notícia." });

    expect(screen.getByRole("alert")).toHaveTextContent("Escreva o corpo da notícia.");
    expect(screen.getByRole("textbox", { name: "Corpo da notícia" })).toHaveAttribute("aria-invalid", "true");
  });
});
