import { describe, expect, it } from "vitest";
import { documentoDeTexto, documentoTemConteudo, listarFiguras, normalizarDocumento } from "./normalizarDocumento";

const IMG = "11111111-1111-4111-8111-111111111111";

describe("normalizarDocumento", () => {
  it("remove atributos que o Tiptap acrescenta e o backend recusa", () => {
    const tiptap = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "left" },
          content: [
            {
              type: "text",
              text: "INPE",
              marks: [
                { type: "link", attrs: { href: "https://inpe.br", target: "_blank", rel: "noopener", class: null } },
                { type: "bold" },
              ],
            },
          ],
        },
        { type: "orderedList", attrs: { start: 1, type: null }, content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "a" }] }] }] },
        { type: "heading", attrs: { level: 2, id: "x" }, content: [{ type: "text", text: "T" }] },
      ],
    };

    expect(normalizarDocumento(tiptap)).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "INPE", marks: [{ type: "link", attrs: { href: "https://inpe.br" } }, { type: "bold" }] }],
        },
        { type: "orderedList", attrs: {}, content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "a", marks: [] }] }] }] },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "T", marks: [] }] },
      ],
    });
  });

  it("descarta links fora da lista permitida mantendo o texto", () => {
    const doc = normalizarDocumento({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "clique", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }],
        },
      ],
    });

    expect(doc.content[0]).toEqual({ type: "paragraph", content: [{ type: "text", text: "clique", marks: [] }] });
  });

  it("converte blocos desconhecidos em parágrafo só com o texto", () => {
    const doc = normalizarDocumento({
      type: "doc",
      content: [
        { type: "codeBlock", content: [{ type: "text", text: "codigo" }] },
        { type: "horizontalRule" },
        { type: "image", attrs: { src: "https://x" } },
      ],
    });

    expect(doc.content).toEqual([{ type: "paragraph", content: [{ type: "text", text: "codigo", marks: [] }] }]);
  });

  it("mantém figuras com alt e legenda aparados e limita a dez", () => {
    const figuras = Array.from({ length: 12 }, (_, i) => ({
      type: "figura",
      attrs: { imagemPublicId: IMG, alt: ` Foto ${i} `, legenda: i === 0 ? " Campo " : "", extra: "x" },
    }));
    const doc = normalizarDocumento({ type: "doc", content: figuras });

    expect(listarFiguras(doc)).toHaveLength(10);
    expect(doc.content[0]).toEqual({ type: "figura", attrs: { imagemPublicId: IMG, alt: "Foto 0", legenda: "Campo" } });
    expect(doc.content[1]).toEqual({ type: "figura", attrs: { imagemPublicId: IMG, alt: "Foto 1" } });
  });

  it("garante ao menos um bloco e detecta corpo vazio", () => {
    const vazio = normalizarDocumento({ type: "doc", content: [] });
    expect(vazio.content).toHaveLength(1);
    expect(documentoTemConteudo(vazio)).toBe(false);
    expect(documentoTemConteudo(documentoDeTexto("  Linha\n\nOutra "))).toBe(true);
  });

  it("converte texto puro em um parágrafo por linha", () => {
    expect(documentoDeTexto("A\n\nB").content).toEqual([
      { type: "paragraph", content: [{ type: "text", text: "A", marks: [] }] },
      { type: "paragraph", content: [{ type: "text", text: "B", marks: [] }] },
    ]);
  });

  it("não perde texto de listas dentro de citações nem de níveis profundos de lista (review B-027-3)", () => {
    const item = (texto: string, sub?: unknown) => ({
      type: "listItem",
      content: [{ type: "paragraph", content: [{ type: "text", text: texto }] }, ...(sub ? [sub] : [])],
    });
    const doc = normalizarDocumento({
      type: "doc",
      content: [
        { type: "blockquote", content: [{ type: "bulletList", content: [item("na citação")] }] },
        {
          type: "bulletList",
          content: [item("n1", { type: "bulletList", content: [item("n2", { type: "orderedList", content: [item("n3")] })] })],
        },
      ],
    });
    const json = JSON.stringify(doc);

    expect(json).toContain("na citação");
    expect(json).toContain("n3");
    expect(doc.content[0]).toEqual({
      type: "blockquote",
      content: [{ type: "paragraph", content: [{ type: "text", text: "na citação", marks: [] }] }],
    });
    // Só um nível de sublista sobrevive (limite de profundidade do backend); o terceiro vira parágrafo.
    expect(json.match(/List"/g)?.length).toBe(2);
  });

  it("remove controles, divide trechos longos e descarta figuras sem UUID (review N-027-2)", () => {
    const doc = normalizarDocumento({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "a\u000Bb\u0085c\td" }] },
        { type: "paragraph", content: [{ type: "text", text: "x".repeat(25_000) }] },
        { type: "figura", attrs: { imagemPublicId: "", alt: "colada" } },
      ],
    });

    expect(doc.content[0]).toEqual({ type: "paragraph", content: [{ type: "text", text: "a b c\td", marks: [] }] });
    const longo = doc.content[1];
    expect(longo?.type === "paragraph" && longo.content.map((t) => (t.type === "text" ? t.text.length : 0))).toEqual([
      10_000, 10_000, 5_000,
    ]);
    expect(listarFiguras(doc)).toHaveLength(0);
  });
});
