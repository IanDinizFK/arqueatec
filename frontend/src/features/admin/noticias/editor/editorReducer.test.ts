import { describe, expect, it } from "vitest";
import type { AdminNoticiaDto } from "../api";
import { editorReducer, estadoInicial, montarPayload } from "./editorReducer";
import { slugify, validarNoticia } from "../validacao";

const publicada: AdminNoticiaDto = {
  publicId: "p1",
  slug: "noticia-antiga",
  tag: "Campo",
  titulo: "Notícia antiga",
  resumo: "Resumo",
  conteudo: "Primeira linha\nSegunda linha",
  dataPublicacao: "2026-09-01T12:00:00Z",
  imagemPublicId: "img",
  imagemUrl: "/api/v1/public/imagens/img",
  imagemAlt: "Brigada",
  destino: null,
  estado: "PUBLICADO",
  ordem: 0,
  versao: 4,
  formatoConteudo: "TEXTO",
  imagensConteudo: [],
};

describe("slugify", () => {
  it("remove acentos e símbolos e limita a 180", () => {
    expect(slugify("  Queimadas no Pará: 30% menos!  ")).toBe("queimadas-no-para-30-menos");
    expect(slugify("a".repeat(200))).toHaveLength(180);
    expect(slugify("---")).toBe("");
  });
});

describe("editorReducer", () => {
  it("edita e envia o texto sobre a publicação, preservando o valor legado", () => {
    const legado = editorReducer(estadoInicial(), { tipo: "carregar", noticia: publicada });
    expect(legado.campos.contextoPublicacao).toBe("Pesquisa, inovação e proteção sustentável contra o fogo.");
    const editado = editorReducer(legado, { tipo: "alterar", campo: "contextoPublicacao", valor: "Contexto da matéria" });
    expect(editado.sujo).toBe(true);
    expect(montarPayload(editado, "PUBLICADO").contextoPublicacao).toBe("Contexto da matéria");
  });
  it("sugere o slug pelo título até a pessoa editá-lo", () => {
    let estado = editorReducer(estadoInicial(), { tipo: "alterar", campo: "titulo", valor: "Nova Safra" });
    expect(estado.campos.slug).toBe("nova-safra");
    expect(estado.sujo).toBe(true);

    estado = editorReducer(estado, { tipo: "alterarSlug", valor: "meu-slug" });
    estado = editorReducer(estado, { tipo: "alterar", campo: "titulo", valor: "Outro título" });
    expect(estado.campos.slug).toBe("meu-slug");
  });

  it("não sugere slug para notícia já publicada", () => {
    let estado = editorReducer(estadoInicial(), { tipo: "carregar", noticia: publicada });
    estado = editorReducer(estado, { tipo: "alterar", campo: "titulo", valor: "Título corrigido" });
    expect(estado.campos.slug).toBe("noticia-antiga");
  });

  it("carrega texto puro como documento e mantém versão e capa", () => {
    const estado = editorReducer(estadoInicial(), { tipo: "carregar", noticia: publicada });
    expect(estado.versao).toBe(4);
    expect(estado.sujo).toBe(false);
    expect(estado.campos.capa).toEqual({ imagemPublicId: "img", url: "/api/v1/public/imagens/img", alt: "Brigada" });
    expect(estado.campos.conteudo.content).toHaveLength(2);
  });

  it("limpa o erro do campo ao editá-lo", () => {
    let estado = editorReducer(estadoInicial(), { tipo: "errosCampo", erros: { slug: "Em uso", titulo: "x" } });
    estado = editorReducer(estado, { tipo: "alterarSlug", valor: "outro" });
    expect(estado.errosCampo).toEqual({ titulo: "x" });
  });

  it("monta o payload sempre como documento editorial", () => {
    const estado = editorReducer(estadoInicial(), { tipo: "carregar", noticia: publicada });
    const payload = montarPayload(estado, "PUBLICADO");
    expect(payload.formatoConteudo).toBe("DOCUMENTO_V1");
    expect(JSON.parse(payload.conteudo).type).toBe("doc");
    expect(payload.imagemAlt).toBe("Brigada");
    expect(payload.destino).toBeNull();
  });
});

describe("editorReducer: concorrência local", () => {
  it("preserva edições feitas durante o salvamento (review N-027-1)", () => {
    let estado = editorReducer(estadoInicial(), { tipo: "carregar", noticia: publicada });
    estado = editorReducer(estado, { tipo: "alterar", campo: "titulo", valor: "Enviado" });
    const enviado = estado.campos;
    estado = editorReducer(estado, { tipo: "alterar", campo: "titulo", valor: "Enviado e editado" });

    estado = editorReducer(estado, { tipo: "salvo", noticia: { ...publicada, titulo: "Enviado", versao: 5 }, enviado });

    expect(estado.campos.titulo).toBe("Enviado e editado");
    expect(estado.versao).toBe(5);
    expect(estado.sujo).toBe(true);
  });

  it("restaurar adota a versão de origem da cópia (review B-027-4)", () => {
    let estado = editorReducer(estadoInicial(), { tipo: "carregar", noticia: publicada });
    estado = editorReducer(estado, { tipo: "restaurar", campos: estado.campos, versaoOrigem: 2 });
    expect(estado.versao).toBe(2);
  });
});

describe("validarNoticia", () => {
  const base = {
    titulo: "Título",
    resumo: "Resumo",
    tag: "Campo",
    slug: "titulo",
    destino: "",
    capa: null,
    conteudo: { type: "doc" as const, content: [{ type: "paragraph" as const, content: [{ type: "text" as const, text: "Corpo", marks: [] }] }] },
  };

  it("aceita notícia completa", () => {
    expect(validarNoticia(base, "publicar")).toEqual([]);
  });

  it("aponta limites e campos obrigatórios", () => {
    const pendencias = validarNoticia({ ...base, titulo: "a".repeat(201), resumo: " ", slug: "Slug Inválido" }, "rascunho");
    expect(pendencias.map((p) => p.campo)).toEqual(["titulo", "resumo", "slug"]);
  });

  it("exige alt da capa e das figuras só para publicar", () => {
    const comImagens = {
      ...base,
      capa: { alt: "" },
      conteudo: {
        type: "doc" as const,
        content: [...base.conteudo.content, { type: "figura" as const, attrs: { imagemPublicId: "x", alt: "" } }],
      },
    };
    expect(validarNoticia(comImagens, "rascunho")).toEqual([]);
    expect(validarNoticia(comImagens, "publicar").map((p) => p.campo)).toEqual(["capa.alt", "conteudo.content[1].attrs.alt"]);
  });

  it("recusa destino fora de https ou caminho interno", () => {
    expect(validarNoticia({ ...base, destino: "http://x.com" }, "rascunho")[0]?.campo).toBe("destino");
    expect(validarNoticia({ ...base, destino: "//evil" }, "rascunho")[0]?.campo).toBe("destino");
    expect(validarNoticia({ ...base, destino: "/queimadas" }, "rascunho")).toEqual([]);
  });
});
