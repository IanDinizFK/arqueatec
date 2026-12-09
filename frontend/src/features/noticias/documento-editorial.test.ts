import { describe, expect, it } from "vitest";
import {
  contarFiguras,
  estimarTempoLeitura,
  hrefPermitido,
  parseDocumentoEditorial,
  textoPlano,
  type DocumentoEditorial,
} from "./documento-editorial";

const ID = "5f0c6f2e-6a6c-4b1c-9a55-0d6a7a7a1e11";

const documentoCompleto = JSON.stringify({
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Subtítulo" }] },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Texto " },
        { type: "text", text: "negrito", marks: [{ type: "bold" }] },
        { type: "hardBreak" },
        { type: "text", text: "link", marks: [{ type: "link", attrs: { href: "https://arqueatec.com.br" } }] },
      ],
    },
    {
      type: "bulletList",
      content: [
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Item um" }] }] },
        {
          type: "listItem",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "Item dois" }] },
            {
              type: "orderedList",
              attrs: { start: 3 },
              content: [
                { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Aninhado" }] }] },
              ],
            },
          ],
        },
      ],
    },
    { type: "blockquote", content: [{ type: "paragraph", content: [{ type: "text", text: "Citação" }] }] },
    { type: "figura", attrs: { imagemPublicId: ID, alt: "Brigadistas em campo", legenda: "Foto: equipe" } },
  ],
});

describe("parseDocumentoEditorial", () => {
  it("converte todos os nós permitidos", () => {
    const doc = parseDocumentoEditorial(documentoCompleto);

    expect(doc?.content.map((bloco) => bloco.type)).toEqual([
      "heading",
      "paragraph",
      "bulletList",
      "blockquote",
      "figura",
    ]);
    const figura = doc?.content[4];
    expect(figura).toEqual({
      type: "figura",
      attrs: { imagemPublicId: ID, alt: "Brigadistas em campo", legenda: "Foto: equipe" },
    });
  });

  it.each(["", "não é json", "[]", "null", '"texto"', '{"type":"paragraph"}', '{"type":"doc"}', '{"type":"doc","content":{}}'])(
    "retorna null para entrada inválida %j",
    (entrada) => {
      expect(parseDocumentoEditorial(entrada)).toBeNull();
    },
  );

  it("descarta nós, marcas e atributos fora da lista permitida", () => {
    const doc = parseDocumentoEditorial(
      JSON.stringify({
        type: "doc",
        content: [
          { type: "script", content: [] },
          { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "H1 proibido" }] },
          { type: "figura", attrs: { imagemPublicId: ID, alt: "" } },
          {
            type: "paragraph",
            content: [
              { type: "image", attrs: { src: "x" } },
              { type: "text", text: "ok", marks: [{ type: "underline" }, { type: "bold" }, { type: "bold" }] },
            ],
          },
        ],
      }),
    );

    expect(doc?.content).toEqual([
      { type: "paragraph", content: [{ type: "text", text: "ok", marks: [{ type: "bold" }] }] },
    ]);
  });

  it.each(["javascript:alert(1)", "http://example.com", "data:text/html,x", "//evil.com", "https://user:pw@evil.com", "/ok\\x", "https://"])(
    "remove a marca de link com href inseguro %s",
    (href) => {
      const doc = parseDocumentoEditorial(
        JSON.stringify({
          type: "doc",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href } }] }] },
          ],
        }),
      );

      expect(doc?.content[0]).toEqual({ type: "paragraph", content: [{ type: "text", text: "x", marks: [] }] });
    },
  );

  it("normaliza conteúdo ausente para lista vazia", () => {
    const doc = parseDocumentoEditorial('{"type":"doc","content":[{"type":"paragraph"}]}');

    expect(doc?.content).toEqual([{ type: "paragraph", content: [] }]);
  });

  it("limita a profundidade de listas aninhadas", () => {
    let lista: unknown = { type: "bulletList", content: [] };
    for (let i = 0; i < 40; i += 1) {
      lista = {
        type: "bulletList",
        content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "n" }] }, lista] }],
      };
    }

    expect(() => parseDocumentoEditorial(JSON.stringify({ type: "doc", content: [lista] }))).not.toThrow();
  });
});

describe("hrefPermitido", () => {
  it("aceita caminho interno e https", () => {
    expect(hrefPermitido("/quem-somos")).toBe(true);
    expect(hrefPermitido("https://exemplo.org/a?b=1")).toBe(true);
  });

  it("rejeita esquemas e formatos fora da lista", () => {
    expect(hrefPermitido("http://exemplo.org")).toBe(false);
    expect(hrefPermitido("mailto:a@b.c")).toBe(false);
    expect(hrefPermitido("quem-somos")).toBe(false);
    expect(hrefPermitido(`/${"a".repeat(500)}`)).toBe(false);
    expect(hrefPermitido("/com espaço")).toBe(false);
  });
});

describe("textoPlano, contarFiguras e estimarTempoLeitura", () => {
  const doc = parseDocumentoEditorial(documentoCompleto) as DocumentoEditorial;

  it("extrai somente texto, sem marcação", () => {
    expect(textoPlano(doc)).toBe("Subtítulo\nTexto negrito\nlink\nItem um\nItem dois\nAninhado\nCitação\nFoto: equipe");
  });

  it("conta as figuras", () => {
    expect(contarFiguras(doc)).toBe(1);
    expect(contarFiguras({ type: "doc", content: [] })).toBe(0);
  });

  it("estima 180 palavras por minuto com mínimo de 1", () => {
    expect(estimarTempoLeitura("")).toBe(1);
    expect(estimarTempoLeitura("poucas palavras")).toBe(1);
    expect(estimarTempoLeitura(Array(180).fill("a").join(" "))).toBe(1);
    expect(estimarTempoLeitura(Array(181).fill("a").join(" "))).toBe(2);
    expect(estimarTempoLeitura(Array(540).fill("a").join(" "))).toBe(3);
  });
});
