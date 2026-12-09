/**
 * Documento editorial v1 (spec 026): subconjunto JSON do esquema ProseMirror/Tiptap.
 * O backend é a fonte de verdade da validação; aqui o parser é defensivo e descarta
 * tudo que estiver fora da lista permitida, de modo que o renderer só receba nós conhecidos.
 */

export const TEMPO_LEITURA_PALAVRAS_POR_MINUTO = 180;

/** Profundidade máxima aceita pelo parser (o backend limita em 8). */
const PROFUNDIDADE_MAXIMA = 12;
const TAMANHO_MAXIMO_HREF = 500;

export type MarcaNegrito = { readonly type: "bold" };
export type MarcaItalico = { readonly type: "italic" };
export type MarcaLink = { readonly type: "link"; readonly attrs: { readonly href: string } };
export type Marca = MarcaNegrito | MarcaItalico | MarcaLink;

export interface NoTexto {
  readonly type: "text";
  readonly text: string;
  readonly marks: readonly Marca[];
}

export interface NoQuebraLinha {
  readonly type: "hardBreak";
}

export type NoInline = NoTexto | NoQuebraLinha;

export interface NoParagrafo {
  readonly type: "paragraph";
  readonly content: readonly NoInline[];
}

export interface NoTitulo {
  readonly type: "heading";
  readonly attrs: { readonly level: 2 | 3 };
  readonly content: readonly NoInline[];
}

export interface NoItemLista {
  readonly type: "listItem";
  readonly content: readonly (NoParagrafo | NoLista)[];
}

export interface NoListaMarcadores {
  readonly type: "bulletList";
  readonly content: readonly NoItemLista[];
}

export interface NoListaNumerada {
  readonly type: "orderedList";
  readonly attrs: { readonly start?: number };
  readonly content: readonly NoItemLista[];
}

export type NoLista = NoListaMarcadores | NoListaNumerada;

export interface NoCitacao {
  readonly type: "blockquote";
  readonly content: readonly NoParagrafo[];
}

export interface NoFigura {
  readonly type: "figura";
  readonly attrs: {
    readonly imagemPublicId: string;
    readonly alt: string;
    readonly legenda?: string;
  };
}

export type NoBloco = NoParagrafo | NoTitulo | NoLista | NoCitacao | NoFigura;

export interface DocumentoEditorial {
  readonly type: "doc";
  readonly content: readonly NoBloco[];
}

type Registro = Readonly<Record<string, unknown>>;

const ehRegistro = (valor: unknown): valor is Registro =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

const lerRegistro = (valor: Registro, chave: string): unknown => valor[chave];

const lerLista = (valor: Registro, chave: string): readonly unknown[] => {
  const lista = valor[chave];
  return Array.isArray(lista) ? (lista as readonly unknown[]) : [];
};

const lerAtributos = (valor: Registro): Registro => {
  const attrs = lerRegistro(valor, "attrs");
  return ehRegistro(attrs) ? attrs : {};
};

// eslint-disable-next-line no-control-regex
const CARACTERE_DE_CONTROLE = /[\u0000-\u001f\u007f]/;

/**
 * Aceita somente caminho interno (`/...`) ou URL absoluta `https://` sem credenciais.
 * Espelha `NoticiaRequestValidation.destinoPermitido` do backend (defesa em profundidade).
 */
export function hrefPermitido(href: string): boolean {
  if (href.length === 0 || href.length > TAMANHO_MAXIMO_HREF) return false;
  if (CARACTERE_DE_CONTROLE.test(href) || /\s/.test(href) || href.includes("\\")) return false;
  if (href.startsWith("/")) return !href.startsWith("//");
  if (!href.startsWith("https://")) return false;
  try {
    const url = new URL(href);
    return url.protocol === "https:" && url.username === "" && url.password === "" && url.hostname !== "";
  } catch {
    return false;
  }
}

export const ehLinkExterno = (href: string): boolean => href.startsWith("https://");

function lerMarca(bruta: unknown): Marca | null {
  if (!ehRegistro(bruta)) return null;
  const tipo = lerRegistro(bruta, "type");
  if (tipo === "bold") return { type: "bold" };
  if (tipo === "italic") return { type: "italic" };
  if (tipo === "link") {
    const href = lerAtributos(bruta).href;
    return typeof href === "string" && hrefPermitido(href) ? { type: "link", attrs: { href } } : null;
  }
  return null;
}

function lerInline(bruto: unknown): NoInline | null {
  if (!ehRegistro(bruto)) return null;
  const tipo = lerRegistro(bruto, "type");
  if (tipo === "hardBreak") return { type: "hardBreak" };
  if (tipo !== "text") return null;
  const texto = lerRegistro(bruto, "text");
  if (typeof texto !== "string" || texto.length === 0) return null;
  const marks: Marca[] = [];
  for (const bruta of lerLista(bruto, "marks")) {
    const marca = lerMarca(bruta);
    if (marca && !marks.some((existente) => existente.type === marca.type)) marks.push(marca);
  }
  return { type: "text", text: texto, marks };
}

const lerInlines = (bruto: Registro): readonly NoInline[] =>
  lerLista(bruto, "content").flatMap((filho) => {
    const no = lerInline(filho);
    return no ? [no] : [];
  });

const lerParagrafo = (bruto: unknown): NoParagrafo | null =>
  ehRegistro(bruto) && lerRegistro(bruto, "type") === "paragraph"
    ? { type: "paragraph", content: lerInlines(bruto) }
    : null;

function lerListaBloco(bruto: Registro, ordenada: boolean, profundidade: number): NoLista {
  const itens = lerLista(bruto, "content").flatMap((filho) => {
    const item = lerItem(filho, profundidade + 1);
    return item ? [item] : [];
  });
  if (!ordenada) return { type: "bulletList", content: itens };
  const start = lerAtributos(bruto).start;
  return {
    type: "orderedList",
    attrs: typeof start === "number" && Number.isInteger(start) && start >= 1 && start <= 999 ? { start } : {},
    content: itens,
  };
}

function lerItem(bruto: unknown, profundidade: number): NoItemLista | null {
  if (profundidade > PROFUNDIDADE_MAXIMA) return null;
  if (!ehRegistro(bruto) || lerRegistro(bruto, "type") !== "listItem") return null;
  const content = lerLista(bruto, "content").flatMap((filho): (NoParagrafo | NoLista)[] => {
    if (!ehRegistro(filho)) return [];
    const tipo = lerRegistro(filho, "type");
    if (tipo === "paragraph") {
      const paragrafo = lerParagrafo(filho);
      return paragrafo ? [paragrafo] : [];
    }
    if (tipo === "bulletList" || tipo === "orderedList") {
      return profundidade + 1 > PROFUNDIDADE_MAXIMA ? [] : [lerListaBloco(filho, tipo === "orderedList", profundidade + 1)];
    }
    return [];
  });
  return { type: "listItem", content };
}

function lerBloco(bruto: unknown, profundidade: number): NoBloco | null {
  if (!ehRegistro(bruto)) return null;
  switch (lerRegistro(bruto, "type")) {
    case "paragraph":
      return lerParagrafo(bruto);
    case "heading": {
      const level = lerAtributos(bruto).level;
      return level === 2 || level === 3
        ? { type: "heading", attrs: { level }, content: lerInlines(bruto) }
        : null;
    }
    case "bulletList":
      return lerListaBloco(bruto, false, profundidade);
    case "orderedList":
      return lerListaBloco(bruto, true, profundidade);
    case "blockquote":
      return {
        type: "blockquote",
        content: lerLista(bruto, "content").flatMap((filho) => {
          const paragrafo = lerParagrafo(filho);
          return paragrafo ? [paragrafo] : [];
        }),
      };
    case "figura": {
      const attrs = lerAtributos(bruto);
      const { imagemPublicId, alt, legenda } = attrs;
      if (typeof imagemPublicId !== "string" || imagemPublicId === "") return null;
      if (typeof alt !== "string" || alt.trim() === "") return null;
      return {
        type: "figura",
        attrs: {
          imagemPublicId,
          alt,
          ...(typeof legenda === "string" && legenda.trim() !== "" ? { legenda } : {}),
        },
      };
    }
    default:
      return null;
  }
}

/**
 * Converte o JSON serializado do documento em árvore tipada. Retorna `null` quando o JSON é
 * inválido ou a raiz não é `doc`; nós, marcas e links fora da lista permitida são descartados.
 */
export function parseDocumentoEditorial(json: string): DocumentoEditorial | null {
  let bruto: unknown;
  try {
    bruto = JSON.parse(json);
  } catch {
    return null;
  }
  if (!ehRegistro(bruto) || lerRegistro(bruto, "type") !== "doc" || !Array.isArray(lerRegistro(bruto, "content"))) {
    return null;
  }
  const content = lerLista(bruto, "content").flatMap((filho) => {
    const bloco = lerBloco(filho, 1);
    return bloco ? [bloco] : [];
  });
  return { type: "doc", content };
}

const textoInline = (nos: readonly NoInline[]): string =>
  nos.map((no) => (no.type === "text" ? no.text : "\n")).join("");

function textoLista(lista: NoLista): string[] {
  return lista.content.flatMap((item) =>
    item.content.flatMap((filho) =>
      filho.type === "paragraph" ? [textoInline(filho.content)] : textoLista(filho),
    ),
  );
}

function textoBloco(bloco: NoBloco): string[] {
  switch (bloco.type) {
    case "paragraph":
    case "heading":
      return [textoInline(bloco.content)];
    case "bulletList":
    case "orderedList":
      return textoLista(bloco);
    case "blockquote":
      return bloco.content.map((paragrafo) => textoInline(paragrafo.content));
    case "figura":
      return bloco.attrs.legenda ? [bloco.attrs.legenda] : [];
  }
}

/** Texto corrido do documento, sem marcação; blocos são separados por quebra de linha. */
export function textoPlano(doc: DocumentoEditorial): string {
  return doc.content
    .flatMap(textoBloco)
    .map((trecho) => trecho.trim())
    .filter((trecho) => trecho !== "")
    .join("\n");
}

/** Quantidade de figuras (imagens com legenda opcional) no documento. */
export function contarFiguras(doc: DocumentoEditorial): number {
  return doc.content.filter((bloco) => bloco.type === "figura").length;
}

/** Minutos de leitura a 180 palavras por minuto, no mínimo 1. */
export function estimarTempoLeitura(texto: string): number {
  const conteudo = texto.trim();
  const palavras = conteudo === "" ? 0 : conteudo.split(/\s+/).length;
  return Math.max(1, Math.ceil(palavras / TEMPO_LEITURA_PALAVRAS_POR_MINUTO));
}
