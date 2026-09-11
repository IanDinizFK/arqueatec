import { describe, expect, it } from "vitest";
import {
  buscarNoticiaMock,
  getNoticiaPath,
  listarNoticiasRelacionadas,
  NOTICIAS_MOCK,
  separarParagrafos,
} from "./noticia-content";

describe("conteúdo mockado de notícias", () => {
  it("mantém exatamente as quatro notícias aprovadas disponíveis para detalhe", () => {
    expect(NOTICIAS_MOCK).toHaveLength(4);

    for (const noticia of NOTICIAS_MOCK) {
      expect(buscarNoticiaMock(noticia.id)).toEqual(noticia);
      expect(getNoticiaPath(noticia.id)).toBe(`/noticias/${noticia.id}`);
      expect(noticia.fullContent).toBeTruthy();
    }
  });

  it("não resolve identificador inexistente e exclui a notícia atual das relacionadas", () => {
    expect(buscarNoticiaMock("nao-existe")).toBeUndefined();
    expect(listarNoticiasRelacionadas(NOTICIAS_MOCK[0].id)).toHaveLength(3);
    expect(listarNoticiasRelacionadas(NOTICIAS_MOCK[0].id)).not.toContain(NOTICIAS_MOCK[0]);
  });

  it("normaliza o conteúdo editorial em parágrafos sem linhas vazias", () => {
    expect(separarParagrafos("Primeiro.\n\n Segundo.\n")).toEqual([
      "Primeiro.",
      "Segundo.",
    ]);
  });
});
