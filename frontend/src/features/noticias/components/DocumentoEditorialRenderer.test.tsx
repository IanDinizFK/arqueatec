import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "../../../i18n/I18nProvider";
import { parseDocumentoEditorial, type DocumentoEditorial } from "../documento-editorial";
import type { ImagemConteudoView } from "../noticia-view";
import { DocumentoEditorialRenderer } from "./DocumentoEditorialRenderer";

const ID = "5f0c6f2e-6a6c-4b1c-9a55-0d6a7a7a1e11";
const imagens = new Map<string, ImagemConteudoView>([
  [ID, { publicId: ID, url: `/api/v1/public/imagens/${ID}`, largura: 1600, altura: 900 }],
]);

const texto = (text: string, marks: object[] = []) => ({ type: "text", text, marks });
const paragrafo = (...content: object[]) => ({ type: "paragraph", content });

function documento(...content: object[]): DocumentoEditorial {
  const doc = parseDocumentoEditorial(JSON.stringify({ type: "doc", content }));
  if (!doc) throw new Error("documento de teste inválido");
  return doc;
}

const renderizar = (doc: DocumentoEditorial, rota = "/") =>
  render(
    <MemoryRouter initialEntries={[rota]}>
      <I18nProvider>
        <article>
          <DocumentoEditorialRenderer documento={doc} imagens={imagens} />
        </article>
      </I18nProvider>
    </MemoryRouter>,
  );

describe("DocumentoEditorialRenderer", () => {
  it("mapeia títulos de nível 2 e 3 para h2 e h3", () => {
    renderizar(
      documento(
        { type: "heading", attrs: { level: 2 }, content: [texto("Seção")] },
        { type: "heading", attrs: { level: 3 }, content: [texto("Subseção")] },
      ),
    );

    expect(screen.getByRole("heading", { level: 2, name: "Seção" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Subseção" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });

  it("renderiza negrito, itálico e quebra de linha com elementos semânticos", () => {
    const { container } = renderizar(
      documento(
        paragrafo(
          texto("Normal "),
          texto("forte", [{ type: "bold" }]),
          { type: "hardBreak" },
          texto("ênfase", [{ type: "italic" }]),
          texto(" ambos", [{ type: "bold" }, { type: "italic" }]),
        ),
      ),
    );

    expect(container.querySelector("strong")).toHaveTextContent("forte");
    expect(container.querySelector("em")).toHaveTextContent("ênfase");
    expect(container.querySelector("em strong, strong em")).toHaveTextContent("ambos");
    expect(container.querySelectorAll("p br")).toHaveLength(1);
  });

  it("renderiza listas com marcadores, numeradas (start) e aninhadas", () => {
    renderizar(
      documento(
        {
          type: "bulletList",
          content: [
            { type: "listItem", content: [paragrafo(texto("Um"))] },
            {
              type: "listItem",
              content: [
                paragrafo(texto("Dois")),
                {
                  type: "orderedList",
                  attrs: { start: 3 },
                  content: [{ type: "listItem", content: [paragrafo(texto("Aninhado"))] }],
                },
              ],
            },
          ],
        },
      ),
    );

    const [externa] = screen.getAllByRole("list");
    expect(within(externa as HTMLElement).getAllByRole("listitem")).toHaveLength(3);
    const ordenada = screen.getAllByRole("list").find((lista) => lista.tagName === "OL");
    expect(ordenada).toHaveAttribute("start", "3");
    expect(screen.getByText("Aninhado").closest("ol")).toBe(ordenada);
  });

  it("renderiza citação como blockquote", () => {
    const { container } = renderizar(documento({ type: "blockquote", content: [paragrafo(texto("Citada"))] }));

    expect(container.querySelector("blockquote")).toHaveTextContent("Citada");
  });

  it("renderiza figura com img lazy, dimensões, alt e figcaption", () => {
    const { container } = renderizar(
      documento({ type: "figura", attrs: { imagemPublicId: ID, alt: "Brigada em campo", legenda: "Foto: equipe" } }),
    );

    const figura = container.querySelector("figure");
    const imagem = within(figura as HTMLElement).getByRole("img", { name: "Brigada em campo" });
    expect(imagem).toHaveAttribute("src", `/api/v1/public/imagens/${ID}`);
    expect(imagem).toHaveAttribute("loading", "lazy");
    expect(imagem).toHaveAttribute("decoding", "async");
    expect(imagem).toHaveAttribute("width", "1600");
    expect(imagem).toHaveAttribute("height", "900");
    expect(container.querySelector("figcaption")).toHaveTextContent("Foto: equipe");
  });

  it("omite figcaption sem legenda e ignora figura sem imagem correspondente", () => {
    const { container } = renderizar(
      documento(
        { type: "figura", attrs: { imagemPublicId: ID, alt: "Sem legenda" } },
        { type: "figura", attrs: { imagemPublicId: "desconhecida", alt: "Órfã" } },
      ),
    );

    expect(container.querySelectorAll("figure")).toHaveLength(1);
    expect(container.querySelector("figcaption")).toBeNull();
  });

  describe("links", () => {
    it("externos https abrem em nova aba com rel seguro e aviso para leitores de tela", () => {
      renderizar(documento(paragrafo(texto("site", [{ type: "link", attrs: { href: "https://exemplo.org/a" } }]))));

      const link = screen.getByRole("link", { name: /site/ });
      expect(link).toHaveAttribute("href", "https://exemplo.org/a");
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(link).toHaveAccessibleName("site (abre em nova aba)");
    });

    it("traduz o aviso de nova aba", () => {
      renderizar(
        documento(paragrafo(texto("site", [{ type: "link", attrs: { href: "https://exemplo.org" } }]))),
        "/en",
      );

      expect(screen.getByRole("link")).toHaveAccessibleName("site (opens in a new tab)");
    });

    it("internos usam o roteador e preservam o idioma", () => {
      renderizar(documento(paragrafo(texto("quem somos", [{ type: "link", attrs: { href: "/quem-somos" } }]))), "/en");

      const link = screen.getByRole("link", { name: "quem somos" });
      expect(link).toHaveAttribute("href", "/en/quem-somos");
      expect(link).not.toHaveAttribute("target");
    });

    it("revalida o href no cliente e mostra texto simples quando inseguro", () => {
      // Monta a árvore à mão para contornar o parser e exercitar a defesa em profundidade do renderer.
      const doc = {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "text", text: "perigoso", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] },
              { type: "text", text: " http", marks: [{ type: "link", attrs: { href: "http://exemplo.org" } }] },
            ],
          },
        ],
      } as unknown as DocumentoEditorial;

      renderizar(doc);

      expect(screen.queryByRole("link")).toBeNull();
      expect(screen.getByText(/perigoso/)).toBeInTheDocument();
    });
  });

  it("ignora nós desconhecidos sem quebrar o restante", () => {
    const doc = {
      type: "doc",
      content: [
        { type: "script", content: [{ type: "text", text: "alert(1)" }] },
        paragrafo(texto("Segue visível")),
        { type: "iframe", attrs: { src: "https://evil.test" } },
      ],
    } as unknown as DocumentoEditorial;

    const { container } = renderizar(doc);

    expect(screen.getByText("Segue visível")).toBeInTheDocument();
    expect(screen.queryByText("alert(1)")).toBeNull();
    expect(container.querySelector("script, iframe")).toBeNull();
  });

  it("trata marcação HTML no texto como texto literal", () => {
    const { container } = renderizar(documento(paragrafo(texto("<script>alert(1)</script><img src=x onerror=alert(1)>"))));

    expect(container.querySelector("script, img")).toBeNull();
    expect(screen.getByText("<script>alert(1)</script><img src=x onerror=alert(1)>")).toBeInTheDocument();
  });
});

describe("segurança do código-fonte (AC-026-007)", () => {
  const fontes = import.meta.glob(["../**/*.ts", "../**/*.tsx", "!../**/*.test.*", "!../**/*.fixtures.*"], {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>;

  // Padrão montado por partes para que o próprio teste não conte como ocorrência em buscas por texto.
  const PROIBIDOS = new RegExp(["danger" + "ouslySetInner" + "HTML", "[.]inner" + "HTML", "insertAdjacent" + "HTML"].join("|"));

  it("não usa HTML bruto na feature de notícias", () => {
    const entradas = Object.entries(fontes);
    expect(entradas.length).toBeGreaterThan(5);
    for (const [arquivo, codigo] of entradas) {
      expect(codigo, arquivo).not.toMatch(PROIBIDOS);
    }
  });
});
