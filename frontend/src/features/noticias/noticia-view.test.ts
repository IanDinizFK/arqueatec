import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicNoticiaDto } from "./api";
import { resolverUrlImagem, toNoticiaView } from "./noticia-view";

const ID = "5f0c6f2e-6a6c-4b1c-9a55-0d6a7a7a1e11";

const base: PublicNoticiaDto = {
  publicId: "9a1f0a76-0000-4000-8000-000000000001",
  slug: "noticia-teste",
  tag: "Teste",
  titulo: "Título",
  resumo: "Resumo",
  conteudo: "Primeiro.\nSegundo.",
  dataPublicacao: "2026-08-12T12:00:00Z",
};

beforeEach(() => vi.stubEnv("VITE_API_BASE_URL", "/api/v1"));
afterEach(() => vi.unstubAllEnvs());

describe("toNoticiaView", () => {
  it("trata formato ausente como TEXTO", () => {
    const view = toNoticiaView(base);

    expect(view.formato).toBe("TEXTO");
    expect(view.texto).toBe("Primeiro.\nSegundo.");
    expect(view.documento).toBeNull();
    expect(view.imagensConteudo.size).toBe(0);
  });

  it("interpreta DOCUMENTO_V1 e indexa as imagens do corpo por publicId", () => {
    const view = toNoticiaView({
      ...base,
      formatoConteudo: "DOCUMENTO_V1",
      conteudo: JSON.stringify({
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Oi" }] }],
      }),
      imagensConteudo: [{ publicId: ID, url: `/api/v1/public/imagens/${ID}`, largura: 1600, altura: 900 }],
    });

    expect(view.formato).toBe("DOCUMENTO_V1");
    expect(view.documento?.content).toHaveLength(1);
    expect(view.imagensConteudo.get(ID)).toEqual({
      publicId: ID,
      url: `/api/v1/public/imagens/${ID}`,
      largura: 1600,
      altura: 900,
    });
  });

  it("mantém documento nulo quando o JSON é inválido", () => {
    expect(toNoticiaView({ ...base, formatoConteudo: "DOCUMENTO_V1", conteudo: "{" }).documento).toBeNull();
  });

  it("converte campos opcionais nulos em ausentes", () => {
    const view = toNoticiaView({ ...base, imagemUrl: null, imagemAlt: null, destino: null });

    expect(view.capaUrl).toBeUndefined();
    expect(view.capaAlt).toBeUndefined();
    expect(view.destino).toBeUndefined();
  });
});

describe("resolverUrlImagem", () => {
  it("mantém URL relativa com o proxy do Vite", () => {
    expect(resolverUrlImagem("/api/v1/public/imagens/x")).toBe("/api/v1/public/imagens/x");
  });

  it("prefixa a origem quando VITE_API_BASE_URL é absoluta", () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.arqueatec.com.br");

    expect(resolverUrlImagem("/api/v1/public/imagens/x")).toBe(
      "https://api.arqueatec.com.br/api/v1/public/imagens/x",
    );
  });

  it("não altera caminhos estáticos e rejeita esquemas inseguros", () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.arqueatec.com.br");

    expect(resolverUrlImagem("/assets/news/capa.jpg")).toBe("/assets/news/capa.jpg");
    expect(resolverUrlImagem("javascript:alert(1)")).toBeUndefined();
    expect(resolverUrlImagem("http://x.test/a.png")).toBeUndefined();
    expect(resolverUrlImagem("//x.test/a.png")).toBeUndefined();
    expect(resolverUrlImagem(null)).toBeUndefined();
  });
});
