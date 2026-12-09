import type { DocumentoEditorial } from "../../noticias/documento-editorial";
import { documentoTemConteudo, listarFiguras } from "./editor/conteudo/normalizarDocumento";

/** Limites do backend (specs 017 e 026), sinalizados no próprio campo antes do envio (AC-027-008). */
export const LIMITES = {
  titulo: 200,
  resumo: 600,
  tag: 80,
  slug: 180,
  alt: 300,
  legenda: 300,
  destino: 500,
  figuras: 10,
} as const;

const PADRAO_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Gera slug a partir do título: sem acentos, minúsculo, `[a-z0-9-]`, até 180 caracteres. */
export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, LIMITES.slug)
    .replace(/-+$/g, "");
}

export interface CamposValidaveis {
  readonly titulo: string;
  readonly resumo: string;
  readonly tag: string;
  readonly slug: string;
  readonly destino: string;
  readonly capa: { readonly alt: string } | null;
  readonly conteudo: DocumentoEditorial;
}

/** Campo com problema; `campo` usa os mesmos nomes do formulário (e caminhos do corpo). */
export interface Pendencia {
  readonly campo: string;
  readonly mensagem: string;
}

function destinoValido(destino: string): boolean {
  if (destino === "") return true;
  if (destino.startsWith("/")) return !destino.startsWith("//") && !destino.includes("\\") && !/\s/.test(destino);
  try {
    const url = new URL(destino);
    return url.protocol === "https:" && url.username === "" && url.password === "";
  } catch {
    return false;
  }
}

/**
 * Valida os campos para salvar como rascunho (`modo: "rascunho"`) ou publicar.
 * Publicar exige também alt em todas as imagens e corpo não vazio (AC-027-007).
 */
export function validarNoticia(campos: CamposValidaveis, modo: "rascunho" | "publicar"): Pendencia[] {
  const pendencias: Pendencia[] = [];
  const obrigatorio = (campo: keyof typeof LIMITES, valor: string, rotulo: string) => {
    if (valor.trim() === "") {
      pendencias.push({ campo, mensagem: `Informe ${rotulo}.` });
    } else if (valor.length > LIMITES[campo]) {
      pendencias.push({ campo, mensagem: `${rotulo[0]?.toUpperCase() ?? ""}${rotulo.slice(1)} aceita até ${LIMITES[campo]} caracteres.` });
    }
  };
  obrigatorio("titulo", campos.titulo, "o título");
  obrigatorio("resumo", campos.resumo, "o resumo");
  obrigatorio("tag", campos.tag, "a tag");
  obrigatorio("slug", campos.slug, "o endereço (slug)");
  if (campos.slug.trim() !== "" && campos.slug.length <= LIMITES.slug && !PADRAO_SLUG.test(campos.slug)) {
    pendencias.push({ campo: "slug", mensagem: "Use só letras minúsculas, números e hífens no endereço." });
  }
  if (campos.destino.length > LIMITES.destino || !destinoValido(campos.destino)) {
    pendencias.push({ campo: "destino", mensagem: "O destino deve ser uma página do site (/...) ou um endereço https://." });
  }
  if (campos.capa && campos.capa.alt.length > LIMITES.alt) {
    pendencias.push({ campo: "capa.alt", mensagem: "A descrição da capa aceita até 300 caracteres." });
  }
  const figuras = listarFiguras(campos.conteudo);
  if (figuras.length > LIMITES.figuras) {
    pendencias.push({ campo: "conteudo", mensagem: "O corpo aceita no máximo 10 imagens." });
  }
  if (!documentoTemConteudo(campos.conteudo)) {
    pendencias.push({ campo: "conteudo", mensagem: "Escreva o corpo da notícia." });
  }
  if (modo === "publicar") {
    if (campos.capa && campos.capa.alt.trim() === "") {
      pendencias.push({ campo: "capa.alt", mensagem: "Descreva a imagem de capa para quem usa leitor de tela." });
    }
    for (const figura of figuras) {
      if (figura.alt.trim() === "") {
        pendencias.push({
          campo: `conteudo.content[${figura.indice}].attrs.alt`,
          mensagem: "Descreva esta imagem do corpo para quem usa leitor de tela.",
        });
      }
    }
  }
  return pendencias;
}
