import { describe, expect, it } from "vitest";
import { formatarDataNoticia, getNoticiaPath, separarParagrafos } from "./noticia-content";

describe("noticia-content", () => {
  it("monta o caminho da notícia a partir do slug", () => {
    expect(getNoticiaPath("noticia-premio-fortec")).toBe("/noticias/noticia-premio-fortec");
    expect(getNoticiaPath("a b")).toBe("/noticias/a%20b");
  });

  it("normaliza o conteúdo editorial em parágrafos sem linhas vazias", () => {
    expect(separarParagrafos("Primeiro.\n\n Segundo.\n")).toEqual(["Primeiro.", "Segundo."]);
  });

  it("formata a data em UTC e ignora datas inválidas", () => {
    const formatar = (value: Date | string | number, options?: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat("pt-BR", options).format(new Date(value));

    expect(formatarDataNoticia({ dataPublicacao: "2026-08-12T12:00:00Z" }, formatar)).toBe("12 de agosto de 2026");
    expect(formatarDataNoticia({ dataPublicacao: "invalida" }, formatar)).toBe("");
  });
});
