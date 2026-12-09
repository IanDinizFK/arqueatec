import { useState } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EditorContent, useEditor } from "@tiptap/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Editor } from "@tiptap/react";
import { AcoesNoticia } from "./AcoesNoticia";
import { BarraPreVisualizacao } from "./BarraPreVisualizacao";
import { CampoTextoInPlace } from "./CampoTextoInPlace";
import { CapaEditavel } from "./CapaEditavel";
import { BarraFormatacao } from "./conteudo/BarraFormatacao";
import { criarExtensoes } from "./conteudo/extensoes";
import { estadoInicial, type CapaEditor } from "./editorReducer";
import { PainelMetadados } from "./PainelMetadados";

/**
 * Roteiro de acessibilidade automatizável do editor (AC-027-017): rótulos, papéis, estados e
 * ordem de foco dos componentes compostos como na página. Não usa axe (sem dependência nova);
 * a verificação com leitor de tela (NVDA + Chrome) é manual e fica no log de implementação.
 */

beforeAll(() => {
  const vazio = { length: 0, item: () => null, [Symbol.iterator]: function* () {} } as unknown as DOMRectList;
  Range.prototype.getClientRects = () => vazio;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function painelFixo() {
  // ≥ 1200 px: o painel é persistente (não modal), então o restante da página continua acessível.
  vi.stubGlobal("matchMedia", (consulta: string) => ({
    matches: consulta.includes("min-width:1200px"),
    media: consulta,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
  }));
}

const CAPA: CapaEditor = { imagemPublicId: "i1", url: "/api/v1/public/imagens/i1", alt: "" };

function Pagina({ onEditor }: { readonly onEditor?: (editor: Editor) => void }) {
  const [titulo, setTitulo] = useState("");
  const [resumo, setResumo] = useState("");
  const [capa, setCapa] = useState<CapaEditor | null>(CAPA);
  const editor = useEditor({
    extensions: criarExtensoes("Escreva o texto"),
    content: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Corpo" }] }] },
    immediatelyRender: true,
    onCreate: ({ editor: criado }) => onEditor?.(criado),
    editorProps: { attributes: { "aria-label": "Corpo da notícia", role: "textbox", "aria-multiline": "true" } },
  });
  const estado = estadoInicial();

  return (
    <MemoryRouter>
      <BarraPreVisualizacao largura="desktop" tema="claro" modo="artigo" onLargura={vi.fn()} onTema={vi.fn()} onModo={vi.fn()} />
      <BarraFormatacao editor={editor} onInserirImagem={vi.fn()} totalFiguras={0} />
      <h1>
        <CampoTextoInPlace id="noticia-titulo" rotulo="Título" variante="titulo" valor={titulo} limite={200} placeholder="Clique para escrever o título" erro={titulo === "" ? "Informe o título." : undefined} onChange={setTitulo} />
      </h1>
      <p>
        <CampoTextoInPlace id="noticia-resumo" rotulo="Resumo" variante="resumo" valor={resumo} limite={600} placeholder="Escreva um resumo" onChange={setResumo} />
      </p>
      <CapaEditavel capa={capa} onDefinir={setCapa} onAltChange={(alt) => setCapa((c) => (c ? { ...c, alt } : c))} exigirAlt />
      <EditorContent editor={editor} />
      <PainelMetadados
        estado={{ ...estado, campos: { ...estado.campos, titulo, resumo, capa } }}
        despachar={vi.fn()}
        pendencias={[
          { campo: "titulo", mensagem: "Informe o título." },
          { campo: "capa.alt", mensagem: "Descreva a imagem de capa para quem usa leitor de tela." },
        ]}
        onFocarCampo={vi.fn()}
        aberto
        onAlternar={vi.fn()}
        acoes={
          <AcoesNoticia
            estadoEditorial="RASCUNHO"
            existe
            sujo
            salvando={false}
            pendenciasPublicar={2}
            onSalvar={vi.fn()}
            onPublicar={vi.fn()}
            onArquivar={vi.fn()}
            onExcluir={vi.fn()}
          />
        }
      />
    </MemoryRouter>
  );
}

async function montar() {
  painelFixo();
  let instancia: Editor | null = null;
  render(<Pagina onEditor={(e) => (instancia = e)} />);
  await waitFor(() => expect(instancia).not.toBeNull());
  return instancia as unknown as Editor;
}

function controlesVisiveis(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>("button, a[href], input, textarea, select, [role=textbox]"),
  ).filter((no) => !no.closest("[aria-hidden=true], [hidden]") && !no.hasAttribute("hidden") && !(no instanceof HTMLTextAreaElement && no.getAttribute("aria-hidden") === "true"));
}

describe("acessibilidade do editor (AC-027-017)", () => {
  it("todo controle tem nome acessível não vazio", async () => {
    await montar();

    const controles = controlesVisiveis();
    expect(controles.length).toBeGreaterThan(25);
    for (const controle of controles) {
      expect(controle, controle.outerHTML.slice(0, 120)).toHaveAccessibleName();
    }
  });

  it("ícones são decorativos (aria-hidden) e não competem com o nome dos botões", async () => {
    await montar();

    const icones = Array.from(document.body.querySelectorAll("button svg, a svg"));
    expect(icones.length).toBeGreaterThan(10);
    for (const icone of icones) {
      expect(icone.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("campos do artigo têm rótulo próprio, e o erro entra na descrição em vez de só mudar de cor", async () => {
    await montar();

    const titulo = screen.getByRole("textbox", { name: "Título" });
    expect(titulo).toHaveAccessibleDescription(/0\/200/);
    expect(titulo).toHaveAccessibleDescription(/Informe o título\./);
    expect(titulo).toBeInvalid();
    expect(screen.getByRole("textbox", { name: "Resumo" })).toHaveAccessibleDescription(/0\/600/);
    expect(screen.getByRole("textbox", { name: "Corpo da notícia" })).toHaveAttribute("aria-multiline", "true");
    expect(screen.getByLabelText("Descrição da imagem de capa", { exact: false })).toBeRequired();
  });

  it("painel lateral: região nomeada, campos rotulados e pendências como botões", async () => {
    await montar();

    const painel = screen.getByRole("complementary", { name: "Detalhes da notícia" });
    for (const rotulo of ["Endereço", "Tag", "Data de publicação", "Link do botão no fim da notícia"]) {
      expect(within(painel).getByLabelText(rotulo)).toBeInTheDocument();
    }
    expect(within(painel).getByRole("heading", { name: "Pendências (2)" })).toBeInTheDocument();
    expect(within(painel).getByRole("button", { name: /^Informe o título\.$/ })).toBeInTheDocument();
  });

  it("barra de formatação: toolbar nomeada, aria-pressed nos botões que alternam e um só ponto de tabulação", async () => {
    await montar();

    const barra = screen.getByRole("toolbar", { name: "Formatação do texto" });
    const botoes = within(barra).getAllByRole("button");
    expect(botoes.filter((b) => b.tabIndex === 0)).toHaveLength(1);
    expect(botoes.filter((b) => b.hasAttribute("aria-pressed"))).toHaveLength(9);
    expect(barra).toHaveAccessibleDescription(/Ctrl\+B/);
  });

  it("publicar bloqueado explica o motivo na tela e na descrição acessível", async () => {
    await montar();

    const publicar = screen.getByRole("button", { name: "Publicar" });
    expect(publicar).toBeDisabled();
    expect(publicar).toHaveAccessibleDescription(/Faltam 2 pendências para publicar/);
    expect(screen.getByText("Alterações não salvas")).toHaveAttribute("aria-live", "polite");
  });

  it("alvos de toque de 44 px nos controles principais", async () => {
    await montar();

    for (const nome of ["Publicar", "Salvar rascunho", "Negrito", "Inserir imagem", "Celular", "Trocar imagem de capa"]) {
      expect(screen.getByRole("button", { name: nome }), nome).toHaveStyle({ minHeight: "44px" });
    }
    expect(screen.getByRole("link", { name: "Voltar para Notícias" })).toHaveStyle({ minHeight: "44px" });
  });

  it("a ordem de tabulação segue a ordem visual: voltar, opções, barra, título, resumo, capa, corpo, painel", async () => {
    const user = userEvent.setup();
    await montar();

    const visitados: string[] = [];
    for (let i = 0; i < 40; i += 1) {
      await user.tab();
      const ativo = document.activeElement as HTMLElement | null;
      if (!ativo || ativo === document.body) break;
      visitados.push(ativo.getAttribute("aria-label") ?? ativo.textContent ?? ativo.id);
    }

    const posicao = (trecho: string | RegExp) =>
      visitados.findIndex((nome) => (typeof trecho === "string" ? nome === trecho : trecho.test(nome)));
    const sequencia = [
      posicao("Voltar para Notícias"),
      posicao("Celular"),
      posicao("Parágrafo"),
      posicao("Título"),
      posicao("Resumo"),
      posicao("Trocar imagem de capa"),
      posicao("Corpo da notícia"),
      posicao("Fechar detalhes da notícia"),
      posicao("Salvar rascunho"),
    ];

    expect(sequencia.every((indice) => indice >= 0), JSON.stringify(visitados)).toBe(true);
    expect([...sequencia].sort((a, b) => a - b)).toEqual(sequencia);
  });

  it("a barra de formatação ocupa um único lugar na sequência de Tab (setas fazem o resto)", async () => {
    const user = userEvent.setup();
    await montar();

    const visitados: string[] = [];
    for (let i = 0; i < 40; i += 1) {
      await user.tab();
      const ativo = document.activeElement as HTMLElement | null;
      if (!ativo || ativo === document.body) break;
      if (ativo.closest("[role=toolbar]")) visitados.push(ativo.getAttribute("aria-label") ?? "");
    }

    expect(visitados).toHaveLength(1);
  });
});
