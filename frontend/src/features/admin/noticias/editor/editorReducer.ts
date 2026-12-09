import { CONTEXTO_PUBLICACAO_PADRAO } from "../../../noticias/noticia-view";
import type { DocumentoEditorial } from "../../../noticias/documento-editorial";
import { parseDocumentoEditorial } from "../../../noticias/documento-editorial";
import type { AdminNoticiaDto, EstadoEditorial, SalvarNoticiaPayload } from "../api";
import { documentoDeTexto } from "./conteudo/normalizarDocumento";
import { slugify } from "../validacao";

export interface CapaEditor {
  readonly imagemPublicId: string;
  readonly url: string;
  readonly alt: string;
}

/** Campos editáveis da notícia (o que vai para o backup local). */
export interface CamposEditor {
  readonly titulo: string;
  readonly resumo: string;
  readonly contextoPublicacao?: string;
  readonly tag: string;
  readonly slug: string;
  /** `true` depois que a pessoa edita o slug à mão: o título deixa de sugeri-lo. */
  readonly slugManual: boolean;
  readonly dataPublicacao: string | null;
  readonly destino: string;
  readonly ordem: number;
  readonly capa: CapaEditor | null;
  readonly conteudo: DocumentoEditorial;
  /** URLs das imagens do corpo por `publicId`, para a prévia (não vai ao servidor). */
  readonly urlsFiguras: Readonly<Record<string, string>>;
}

export interface EstadoEditor {
  readonly publicId: string | null;
  readonly versao: number | null;
  readonly estadoEditorial: EstadoEditorial;
  readonly campos: CamposEditor;
  readonly sujo: boolean;
  readonly errosCampo: Readonly<Record<string, string>>;
}

export type AcaoEditor =
  | { readonly tipo: "carregar"; readonly noticia: AdminNoticiaDto }
  | { readonly tipo: "alterar"; readonly campo: "titulo" | "resumo" | "tag" | "destino" | "contextoPublicacao"; readonly valor: string }
  | { readonly tipo: "alterarSlug"; readonly valor: string }
  | { readonly tipo: "alterarData"; readonly valor: string | null }
  | { readonly tipo: "alterarConteudo"; readonly conteudo: DocumentoEditorial }
  | { readonly tipo: "definirCapa"; readonly capa: CapaEditor | null }
  | { readonly tipo: "alterarAltCapa"; readonly alt: string }
  | { readonly tipo: "registrarFigura"; readonly publicId: string; readonly url: string }
  /** `versaoOrigem`: versão sobre a qual a cópia foi feita; salvar sobre versão antiga gera 409. */
  | { readonly tipo: "restaurar"; readonly campos: CamposEditor; readonly versaoOrigem?: number | null }
  /** `enviado`: campos efetivamente enviados; edições feitas durante o salvamento são preservadas. */
  | { readonly tipo: "salvo"; readonly noticia: AdminNoticiaDto; readonly enviado?: CamposEditor }
  /** Conflito resolvido mantendo o texto local: adota a versão do servidor e preserva os campos. */
  | { readonly tipo: "rebasear"; readonly noticia: AdminNoticiaDto }
  | { readonly tipo: "errosCampo"; readonly erros: Readonly<Record<string, string>> };

export const DOCUMENTO_VAZIO: DocumentoEditorial = { type: "doc", content: [{ type: "paragraph", content: [] }] };

export function estadoInicial(): EstadoEditor {
  return {
    publicId: null,
    versao: null,
    estadoEditorial: "RASCUNHO",
    sujo: false,
    errosCampo: {},
    campos: {
      titulo: "",
      resumo: "",
      contextoPublicacao: CONTEXTO_PUBLICACAO_PADRAO,
      tag: "",
      slug: "",
      slugManual: false,
      dataPublicacao: null,
      destino: "",
      ordem: 0,
      capa: null,
      conteudo: DOCUMENTO_VAZIO,
      urlsFiguras: {},
    },
  };
}

/** Converte a notícia do servidor em campos do editor (texto puro vira documento). */
export function camposDaNoticia(noticia: AdminNoticiaDto): CamposEditor {
  const documento =
    noticia.formatoConteudo === "DOCUMENTO_V1" ? parseDocumentoEditorial(noticia.conteudo) : null;
  const urlsFiguras: Record<string, string> = {};
  for (const imagem of noticia.imagensConteudo ?? []) {
    urlsFiguras[imagem.publicId] = imagem.url;
  }
  return {
    titulo: noticia.titulo,
    resumo: noticia.resumo,
    contextoPublicacao: noticia.contextoPublicacao ?? CONTEXTO_PUBLICACAO_PADRAO,
    tag: noticia.tag,
    slug: noticia.slug,
    slugManual: true,
    dataPublicacao: noticia.dataPublicacao,
    destino: noticia.destino ?? "",
    ordem: noticia.ordem,
    capa:
      noticia.imagemPublicId && noticia.imagemUrl
        ? { imagemPublicId: noticia.imagemPublicId, url: noticia.imagemUrl, alt: noticia.imagemAlt ?? "" }
        : null,
    conteudo: documento ?? documentoDeTexto(noticia.conteudo),
    urlsFiguras,
  };
}

function comCampos(estado: EstadoEditor, campos: Partial<CamposEditor>, limparErros: readonly string[]): EstadoEditor {
  const errosCampo = { ...estado.errosCampo };
  for (const campo of limparErros) {
    delete errosCampo[campo];
  }
  return { ...estado, sujo: true, errosCampo, campos: { ...estado.campos, ...campos } };
}

export function editorReducer(estado: EstadoEditor, acao: AcaoEditor): EstadoEditor {
  switch (acao.tipo) {
    case "salvo":
      if (acao.enviado && acao.enviado !== estado.campos) {
        // Houve edição durante o envio: adota identidade/versão do servidor e mantém o texto atual.
        return {
          ...estado,
          publicId: acao.noticia.publicId,
          versao: acao.noticia.versao,
          estadoEditorial: acao.noticia.estado,
          sujo: true,
          errosCampo: {},
        };
      }
      return {
        publicId: acao.noticia.publicId,
        versao: acao.noticia.versao,
        estadoEditorial: acao.noticia.estado,
        campos: camposDaNoticia(acao.noticia),
        sujo: false,
        errosCampo: {},
      };
    case "carregar":
      return {
        publicId: acao.noticia.publicId,
        versao: acao.noticia.versao,
        estadoEditorial: acao.noticia.estado,
        campos: camposDaNoticia(acao.noticia),
        sujo: false,
        errosCampo: {},
      };
    case "alterar": {
      if (acao.campo === "titulo") {
        const sugerirSlug = !estado.campos.slugManual && estado.estadoEditorial === "RASCUNHO";
        return comCampos(
          estado,
          sugerirSlug ? { titulo: acao.valor, slug: slugify(acao.valor) } : { titulo: acao.valor },
          sugerirSlug ? ["titulo", "slug"] : ["titulo"],
        );
      }
      return comCampos(estado, { [acao.campo]: acao.valor }, [acao.campo]);
    }
    case "alterarSlug":
      return comCampos(estado, { slug: acao.valor, slugManual: true }, ["slug"]);
    case "alterarData":
      return comCampos(estado, { dataPublicacao: acao.valor }, ["dataPublicacao"]);
    case "alterarConteudo": {
      const errosCorpo = Object.keys(estado.errosCampo).filter((campo) => campo.startsWith("conteudo"));
      return comCampos(estado, { conteudo: acao.conteudo }, errosCorpo);
    }
    case "definirCapa":
      return comCampos(estado, { capa: acao.capa }, ["capa", "capa.alt", "imagemPublicId", "imagemAlt"]);
    case "alterarAltCapa":
      return estado.campos.capa
        ? comCampos(estado, { capa: { ...estado.campos.capa, alt: acao.alt } }, ["capa.alt", "imagemAlt"])
        : estado;
    case "registrarFigura":
      return {
        ...estado,
        campos: { ...estado.campos, urlsFiguras: { ...estado.campos.urlsFiguras, [acao.publicId]: acao.url } },
      };
    case "rebasear":
      return {
        ...estado,
        publicId: acao.noticia.publicId,
        versao: acao.noticia.versao,
        estadoEditorial: acao.noticia.estado,
        sujo: true,
      };
    case "restaurar":
      return {
        ...estado,
        campos: { ...acao.campos, contextoPublicacao: acao.campos.contextoPublicacao ?? estado.campos.contextoPublicacao },
        // Mantém a versão de origem da cópia: se o servidor já avançou, o próximo salvamento
        // retorna 409 e o diálogo de conflito é aberto (AC-027-011).
        versao: acao.versaoOrigem ?? estado.versao,
        sujo: true,
        errosCampo: {},
      };
    case "errosCampo":
      return { ...estado, errosCampo: acao.erros };
    default:
      return estado;
  }
}

/** Monta o corpo enviado ao backend; o corpo sempre vai como documento editorial v1. */
export function montarPayload(estado: EstadoEditor, estadoEditorial: EstadoEditorial): SalvarNoticiaPayload {
  const { campos } = estado;
  return {
    slug: campos.slug.trim(),
    tag: campos.tag.trim(),
    titulo: campos.titulo.trim(),
    resumo: campos.resumo.trim(),
    contextoPublicacao: (campos.contextoPublicacao ?? CONTEXTO_PUBLICACAO_PADRAO).trim(),
    conteudo: JSON.stringify(campos.conteudo),
    formatoConteudo: "DOCUMENTO_V1",
    dataPublicacao: campos.dataPublicacao,
    imagemPublicId: campos.capa?.imagemPublicId ?? null,
    imagemAlt: campos.capa ? campos.capa.alt.trim() || null : null,
    destino: campos.destino.trim() || null,
    ordem: campos.ordem,
    estado: estadoEditorial,
  };
}
