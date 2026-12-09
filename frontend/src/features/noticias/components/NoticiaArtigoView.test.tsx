import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { comProviders, noticiaDto } from "../noticias.fixtures";
import { toNoticiaView } from "../noticia-view";
import { NoticiaArtigoView } from "./NoticiaArtigoView";

const noticiaTexto = toNoticiaView(noticiaDto("noticia-premio-fortec"));

describe("NoticiaArtigoView com notícia em texto puro (AC-026-005)", () => {
  it("exibe o texto da publicação e permite ocultá-lo quando vazio", () => {
    const noticia = toNoticiaView(noticiaDto("contexto", { contextoPublicacao: "Contexto próprio" }));
    const { rerender } = render(comProviders(<NoticiaArtigoView noticia={noticia} />));
    expect(within(screen.getByRole("complementary", { name: "Sobre esta publicação" })).getByText("Contexto próprio")).toBeInTheDocument();
    rerender(comProviders(<NoticiaArtigoView noticia={{ ...noticia, contextoPublicacao: "" }} />));
    expect(screen.queryByText("Contexto próprio")).not.toBeInTheDocument();
    expect(screen.queryByText("Pesquisa, inovação e proteção sustentável contra o fogo.")).not.toBeInTheDocument();
  });
  it("mantém a estrutura do layout anterior: cabeçalho, aside, artigo e chamada final", () => {
    const { container } = render(
      comProviders(<NoticiaArtigoView noticia={noticiaTexto} relacionadas={<section aria-label="rel" />} />),
    );

    const raiz = container.firstElementChild as HTMLElement;
    expect(Array.from(raiz.children).map((no) => no.tagName)).toEqual(["HEADER", "DIV", "SECTION"]);

    const cabecalho = within(raiz.firstElementChild as HTMLElement);
    expect(cabecalho.getByRole("link", { name: "Voltar às notícias" })).toHaveAttribute("href", "/#noticias");
    expect(cabecalho.getByRole("heading", { level: 1, name: noticiaTexto.titulo })).toBeInTheDocument();
    expect(cabecalho.getByText(noticiaTexto.resumo).tagName).toBe("P");
    expect(cabecalho.getByRole("img", { name: noticiaTexto.capaAlt })).toHaveAttribute("src", expect.stringContaining("/imagens/capa"));
    expect(cabecalho.getByText("Expansão Global")).toBeInTheDocument();
    expect(cabecalho.getByText("12 de agosto de 2026")).toBeInTheDocument();
    expect(cabecalho.getByText("1 min de leitura")).toBeInTheDocument();

    const aside = screen.getByRole("complementary", { name: "Sobre esta publicação" });
    expect(within(aside).getByText("Pesquisa, inovação e proteção sustentável contra o fogo.")).toBeInTheDocument();

    const artigo = screen.getByRole("article", { name: `Sobre esta publicação: ${noticiaTexto.titulo}` });
    expect(Array.from(artigo.children).map((no) => no.tagName)).toEqual(["P", "P", "P", "DIV"]);
    expect(Array.from(artigo.children).slice(0, 3).map((no) => no.textContent)).toEqual([
      "Primeiro parágrafo da notícia.",
      "Segundo parágrafo da notícia.",
      "Terceiro parágrafo da notícia.",
    ]);

    const chamada = artigo.lastElementChild as HTMLElement;
    expect(within(chamada).getByRole("heading", { level: 2, name: "Continue conhecendo a Arqueatec" })).toBeInTheDocument();
    expect(within(chamada).getByRole("link", { name: "Ler notícia →" })).toHaveAttribute("href", "/fale-com-a-arqueatec");
  });

  it("aplica a letra capitular somente ao primeiro parágrafo", () => {
    render(comProviders(<NoticiaArtigoView noticia={noticiaTexto} />));

    const artigo = screen.getByRole("article");
    const [primeiro, segundo] = Array.from(artigo.querySelectorAll(":scope > p"));
    const estilo = (no: Element | undefined) =>
      Array.from(document.querySelectorAll("style"))
        .map((tag) => tag.textContent ?? "")
        .join("")
        .includes(`.${(no?.className ?? "").split(" ").find((nome) => nome.startsWith("css-")) ?? "x"}::first-letter`);
    expect(estilo(primeiro)).toBe(true);
    expect(estilo(segundo)).toBe(false);
  });

  it("omite a chamada final sem destino e a coluna da capa sem imagem", () => {
    const semExtras = toNoticiaView(noticiaDto("sem-extras", { destino: null, imagemUrl: null, imagemAlt: null }));

    render(comProviders(<NoticiaArtigoView noticia={semExtras} />));

    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("heading", { level: 2, name: "Continue conhecendo a Arqueatec" })).toBeNull();
  });

  it("direciona destinos externos para nova aba com rel seguro", () => {
    const externo = toNoticiaView(noticiaDto("externo", { destino: "https://exemplo.org/materia" }));

    render(comProviders(<NoticiaArtigoView noticia={externo} />));

    const link = screen.getByRole("link", { name: "Ler notícia →" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});

describe("NoticiaArtigoView slots (spec 027)", () => {
  it("substitui título, resumo, capa e corpo sem duplicar o layout", () => {
    render(
      comProviders(
        <NoticiaArtigoView
          noticia={noticiaTexto}
          slots={{
            titulo: <span data-testid="titulo-editavel">Título editável</span>,
            resumo: <span data-testid="resumo-editavel">Resumo editável</span>,
            capa: <div data-testid="capa-editavel">Capa editável</div>,
            corpo: <div data-testid="corpo-editavel">Corpo editável</div>,
          }}
        />,
      ),
    );

    expect(screen.getByRole("heading", { level: 1 })).toContainElement(screen.getByTestId("titulo-editavel"));
    expect(screen.getByTestId("resumo-editavel").parentElement?.tagName).toBe("P");
    expect(screen.getByTestId("capa-editavel")).toBeInTheDocument();
    expect(screen.getByRole("article")).toContainElement(screen.getByTestId("corpo-editavel"));
    expect(screen.queryByText(noticiaTexto.titulo)).toBeNull();
    expect(screen.queryByText("Primeiro parágrafo da notícia.")).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("NoticiaArtigoView com DOCUMENTO_V1", () => {
  it("estima o tempo de leitura apenas pelo texto, sem marcação", () => {
    const palavras = Array.from({ length: 400 }, () => "palavra").join(" ");
    const noticia = toNoticiaView(
      noticiaDto("longa", {
        formatoConteudo: "DOCUMENTO_V1",
        conteudo: JSON.stringify({
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: palavras, marks: [{ type: "bold" }] }] }],
        }),
      }),
    );

    render(comProviders(<NoticiaArtigoView noticia={noticia} />));

    expect(screen.getByText("3 min de leitura")).toBeInTheDocument();
  });
});
