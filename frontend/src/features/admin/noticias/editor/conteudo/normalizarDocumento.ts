import {
  hrefPermitido,
  type DocumentoEditorial,
  type Marca,
  type NoBloco,
  type NoInline,
  type NoItemLista,
  type NoLista,
  type NoParagrafo,
} from "../../../../noticias/documento-editorial";

/**
 * Converte o JSON produzido pelo Tiptap (`editor.getJSON()`) no documento editorial v1 estrito
 * aceito pelo backend (spec 026, plano §4).
 *
 * O Tiptap acrescenta atributos que o backend recusa (ex.: `target`, `rel` e `class` em links,
 * `type` em listas numeradas). Aqui tudo fora da lista permitida é descartado e os trechos
 * de texto adjacentes com as mesmas marcas são preservados como estão.
 */

type Json = Readonly<Record<string, unknown>>;

const LIMITE_FIGURAS = 10;
const LIMITE_TRECHO = 10_000;
const PADRAO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
/** Controles recusados pelo backend (tudo exceto TAB); quebras viram espaço. */
// eslint-disable-next-line no-control-regex -- remover caracteres de controle é o objetivo desta regex.
const CONTROLES = /[\u0000-\u0008\u000A-\u001F\u007F-\u009F]/g;

/** Remove controles e divide trechos longos (o backend aceita até 10.000 caracteres por trecho). */
function trechos(texto: string): string[] {
  const limpo = texto.replace(CONTROLES, " ");
  if (limpo.length <= LIMITE_TRECHO) return limpo.length > 0 ? [limpo] : [];
  const partes: string[] = [];
  for (let i = 0; i < limpo.length; i += LIMITE_TRECHO) partes.push(limpo.slice(i, i + LIMITE_TRECHO));
  return partes;
}

function ehObjeto(valor: unknown): valor is Json {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function filhos(no: Json): readonly unknown[] {
  return Array.isArray(no.content) ? (no.content as readonly unknown[]) : [];
}

function atributos(no: Json): Json {
  return ehObjeto(no.attrs) ? no.attrs : {};
}

function normalizarMarcas(marcas: unknown): Marca[] {
  if (!Array.isArray(marcas)) {
    return [];
  }
  const resultado: Marca[] = [];
  const vistas = new Set<string>();
  for (const marca of marcas) {
    if (!ehObjeto(marca) || typeof marca.type !== "string" || vistas.has(marca.type)) {
      continue;
    }
    if (marca.type === "bold" || marca.type === "italic") {
      resultado.push({ type: marca.type });
      vistas.add(marca.type);
    } else if (marca.type === "link") {
      const href = atributos(marca).href;
      if (typeof href === "string" && hrefPermitido(href)) {
        resultado.push({ type: "link", attrs: { href } });
        vistas.add("link");
      }
    }
  }
  return resultado;
}

function normalizarInlines(no: Json): NoInline[] {
  const resultado: NoInline[] = [];
  for (const filho of filhos(no)) {
    if (!ehObjeto(filho)) continue;
    if (filho.type === "hardBreak") {
      resultado.push({ type: "hardBreak" });
    } else if (filho.type === "text" && typeof filho.text === "string" && filho.text.length > 0) {
      const marks = normalizarMarcas(filho.marks);
      for (const parte of trechos(filho.text)) {
        resultado.push({ type: "text", text: parte, marks });
      }
    }
  }
  return resultado;
}

function paragrafo(no: Json): NoParagrafo {
  return { type: "paragraph", content: normalizarInlines(no) };
}

/** Parágrafos com o texto de todos os itens de uma lista (usado ao achatar aninhamento excessivo). */
function paragrafosDaLista(no: Json): NoParagrafo[] {
  const resultado: NoParagrafo[] = [];
  for (const item of filhos(no)) {
    if (!ehObjeto(item)) continue;
    for (const parte of filhos(item)) {
      if (!ehObjeto(parte)) continue;
      if (parte.type === "bulletList" || parte.type === "orderedList") resultado.push(...paragrafosDaLista(parte));
      else resultado.push(paragrafo(parte));
    }
  }
  return resultado;
}

/**
 * O backend limita a profundidade a 8 nós: cabe uma lista dentro de outra. Níveis além disso
 * são achatados em parágrafos do item, preservando o texto.
 */
function normalizarLista(no: Json, nivel = 0): NoLista | null {
  const itens: NoItemLista[] = [];
  for (const item of filhos(no)) {
    if (!ehObjeto(item) || item.type !== "listItem") continue;
    const conteudo: (NoParagrafo | NoLista)[] = [];
    for (const parte of filhos(item)) {
      if (!ehObjeto(parte)) continue;
      if (parte.type === "bulletList" || parte.type === "orderedList") {
        if (conteudo.length === 0) conteudo.push(paragrafo({}));
        if (nivel >= 1) {
          conteudo.push(...paragrafosDaLista(parte));
        } else {
          const sub = normalizarLista(parte, nivel + 1);
          if (sub) conteudo.push(sub);
        }
      } else if (parte.type === "blockquote") {
        conteudo.push(...filhos(parte).filter(ehObjeto).map((p) => paragrafo(p)));
      } else {
        // Qualquer outro bloco dentro do item vira parágrafo com o texto que tiver.
        conteudo.push(paragrafo(parte));
      }
    }
    if (conteudo.length === 0) conteudo.push(paragrafo({}));
    itens.push({ type: "listItem", content: conteudo });
  }
  if (itens.length === 0) {
    return null;
  }
  if (no.type === "orderedList") {
    const start = atributos(no).start;
    const inicio = typeof start === "number" && Number.isInteger(start) && start >= 1 && start <= 999 ? start : 1;
    return { type: "orderedList", attrs: inicio === 1 ? {} : { start: inicio }, content: itens };
  }
  return { type: "bulletList", content: itens };
}

function textoLimitado(valor: unknown, maximo: number): string {
  return typeof valor === "string" ? valor.trim().slice(0, maximo) : "";
}

/** Normaliza o JSON do Tiptap. Figuras além da 10.ª são descartadas (o editor impede antes). */
export function normalizarDocumento(json: unknown): DocumentoEditorial {
  const blocos: NoBloco[] = [];
  let figuras = 0;
  const raiz = ehObjeto(json) ? json : {};
  for (const no of filhos(raiz)) {
    if (!ehObjeto(no)) continue;
    switch (no.type) {
      case "paragraph":
        blocos.push(paragrafo(no));
        break;
      case "heading": {
        const level = atributos(no).level === 3 ? 3 : 2;
        blocos.push({ type: "heading", attrs: { level }, content: normalizarInlines(no) });
        break;
      }
      case "bulletList":
      case "orderedList": {
        const lista = normalizarLista(no);
        if (lista) blocos.push(lista);
        break;
      }
      case "blockquote": {
        // Listas dentro da citação (o esquema do editor já impede) viram parágrafos, sem perder texto.
        const paragrafos = filhos(no)
          .filter(ehObjeto)
          .flatMap((parte) =>
            parte.type === "bulletList" || parte.type === "orderedList" ? paragrafosDaLista(parte) : [paragrafo(parte)],
          );
        blocos.push({ type: "blockquote", content: paragrafos.length > 0 ? paragrafos : [paragrafo({})] });
        break;
      }
      case "figura": {
        const attrs = atributos(no);
        if (typeof attrs.imagemPublicId !== "string" || !PADRAO_UUID.test(attrs.imagemPublicId) || figuras >= LIMITE_FIGURAS) {
          break;
        }
        figuras += 1;
        const legenda = textoLimitado(attrs.legenda, 300);
        blocos.push({
          type: "figura",
          attrs: {
            imagemPublicId: attrs.imagemPublicId,
            alt: textoLimitado(attrs.alt, 300),
            ...(legenda ? { legenda } : {}),
          },
        });
        break;
      }
      default: {
        // Bloco desconhecido (ex.: colado de outra fonte): preserva apenas o texto.
        const content = normalizarInlines(no);
        if (content.length > 0) blocos.push({ type: "paragraph", content });
      }
    }
  }
  if (blocos.length === 0) {
    blocos.push(paragrafo({}));
  }
  return { type: "doc", content: blocos };
}

/** Indica se o documento tem algum texto não vazio ou figura (o backend exige). */
export function documentoTemConteudo(doc: DocumentoEditorial): boolean {
  const visitar = (valor: unknown): boolean => {
    if (!ehObjeto(valor)) return false;
    if (valor.type === "figura") return true;
    if (valor.type === "text" && typeof valor.text === "string" && valor.text.trim() !== "") return true;
    return filhos(valor).some(visitar);
  };
  return doc.content.some(visitar);
}

/** Lista as figuras na ordem do corpo (para validar alt e limite antes de publicar). */
export function listarFiguras(doc: DocumentoEditorial): readonly { readonly indice: number; readonly alt: string; readonly imagemPublicId: string }[] {
  const figuras: { indice: number; alt: string; imagemPublicId: string }[] = [];
  doc.content.forEach((bloco, indice) => {
    if (bloco.type === "figura") {
      figuras.push({ indice, alt: bloco.attrs.alt, imagemPublicId: bloco.attrs.imagemPublicId });
    }
  });
  return figuras;
}

/** Converte texto puro (notícias antigas, formato TEXTO) em documento: um parágrafo por linha. */
export function documentoDeTexto(texto: string): DocumentoEditorial {
  const paragrafos = texto
    .split(/\n+/)
    .map((linha) => linha.trim())
    .filter((linha) => linha !== "")
    .map((linha): NoParagrafo => ({ type: "paragraph", content: [{ type: "text", text: linha, marks: [] }] }));
  return { type: "doc", content: paragrafos.length > 0 ? paragrafos : [paragrafo({})] };
}
