import { getBaseApiUrl } from "../../lib/api";
import {
  hrefPermitido,
  parseDocumentoEditorial,
  type DocumentoEditorial,
} from "./documento-editorial";
import type {
  FormatoConteudo,
  ImagemConteudoDto,
  NoticiaPageDto,
  PublicNoticiaDto,
} from "./api";

export interface ImagemConteudoView {
  readonly publicId: string;
  readonly url: string;
  readonly largura: number;
  readonly altura: number;
}

/** Modelo de apresentação consumido por cards, home e artigo (independe do DTO da API). */
export const CONTEXTO_PUBLICACAO_PADRAO = "Pesquisa, inovação e proteção sustentável contra o fogo.";

export interface NoticiaView {
  readonly id: string;
  readonly slug: string;
  readonly tag: string;
  readonly titulo: string;
  readonly resumo: string;
  readonly contextoPublicacao?: string | null;
  /** Data de publicação em ISO 8601. */
  readonly dataPublicacao: string;
  readonly capaUrl?: string;
  readonly capaAlt?: string;
  /** Destino do botão "continuar lendo" (caminho interno). */
  readonly destino?: string;
  readonly formato: FormatoConteudo;
  /** Corpo em texto puro (formato `TEXTO`). */
  readonly texto: string;
  /** Corpo estruturado (formato `DOCUMENTO_V1`); `null` quando o JSON é inválido. */
  readonly documento: DocumentoEditorial | null;
  readonly imagensConteudo: ReadonlyMap<string, ImagemConteudoView>;
}

export interface NoticiaPaginaView {
  readonly itens: readonly NoticiaView[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}

/**
 * URLs de imagem vêm relativas à origem da API (`/api/v1/public/imagens/{uuid}`). Com
 * `VITE_API_BASE_URL` absoluta, o prefixo (origem) é preservado; com o proxy do Vite
 * (`/api/v1`), o caminho permanece relativo. Caminhos estáticos (`/assets/...`) não mudam.
 */
export function resolverUrlImagem(url: string | null | undefined): string | undefined {
  const valor = url?.trim();
  if (!valor) return undefined;
  if (valor.startsWith("https://")) return valor;
  if (!valor.startsWith("/") || valor.startsWith("//")) return undefined;
  if (!valor.startsWith("/api/")) return valor;
  const base = getBaseApiUrl();
  const indice = base.indexOf("/api/");
  const prefixo = indice > 0 ? base.slice(0, indice) : "";
  return `${prefixo}${valor}`;
}

function mapearImagens(
  imagens: readonly ImagemConteudoDto[] | null | undefined,
): ReadonlyMap<string, ImagemConteudoView> {
  const mapa = new Map<string, ImagemConteudoView>();
  for (const imagem of imagens ?? []) {
    const url = resolverUrlImagem(imagem.url);
    if (url) {
      mapa.set(imagem.publicId, {
        publicId: imagem.publicId,
        url,
        largura: imagem.largura,
        altura: imagem.altura,
      });
    }
  }
  return mapa;
}

export function toNoticiaView(dto: PublicNoticiaDto): NoticiaView {
  const formato: FormatoConteudo = dto.formatoConteudo === "DOCUMENTO_V1" ? "DOCUMENTO_V1" : "TEXTO";
  return {
    id: dto.publicId,
    slug: dto.slug,
    tag: dto.tag,
    titulo: dto.titulo,
    resumo: dto.resumo,
    contextoPublicacao: dto.contextoPublicacao,
    dataPublicacao: dto.dataPublicacao,
    capaUrl: resolverUrlImagem(dto.imagemUrl),
    capaAlt: dto.imagemAlt ?? undefined,
    // Defesa em profundidade: só caminhos internos ou https:// (mesma regra do corpo).
    destino: dto.destino && hrefPermitido(dto.destino) ? dto.destino : undefined,
    formato,
    texto: formato === "TEXTO" ? dto.conteudo : "",
    documento: formato === "DOCUMENTO_V1" ? parseDocumentoEditorial(dto.conteudo) : null,
    imagensConteudo: mapearImagens(dto.imagensConteudo),
  };
}

export function toNoticiaPaginaView(pagina: NoticiaPageDto<PublicNoticiaDto>): NoticiaPaginaView {
  return {
    itens: pagina.content.map(toNoticiaView),
    page: pagina.page,
    size: pagina.size,
    totalElements: pagina.totalElements,
    totalPages: pagina.totalPages,
  };
}
