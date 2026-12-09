import { apiClient } from "../../lib/api";

export type FormatoConteudo = "TEXTO" | "DOCUMENTO_V1";

/** Imagem referenciada no corpo (`figura`); `url` é relativa à origem da API. */
export interface ImagemConteudoDto {
  readonly publicId: string;
  readonly url: string;
  readonly largura: number;
  readonly altura: number;
}

/** Contrato de `GET /api/v1/public/noticias[/{slug}]` (specs 017 e 026). */
export interface PublicNoticiaDto {
  readonly publicId: string;
  readonly slug: string;
  readonly tag: string;
  readonly titulo: string;
  readonly resumo: string;
  readonly contextoPublicacao?: string | null;
  readonly conteudo: string;
  readonly dataPublicacao: string;
  readonly imagemUrl?: string | null;
  readonly imagemAlt?: string | null;
  readonly destino?: string | null;
  /** Ausente em respostas antigas: tratar como `TEXTO`. */
  readonly formatoConteudo?: FormatoConteudo | null;
  readonly imagensConteudo?: readonly ImagemConteudoDto[] | null;
}

export interface NoticiaPageDto<T> {
  readonly content: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly first: boolean;
  readonly last: boolean;
}

export interface ListarNoticiasParams {
  readonly page?: number;
  readonly size?: number;
  readonly sort?: string;
  readonly q?: string;
  readonly tag?: string;
}

/** Lista as notícias publicadas. Falhas chegam como `ApiClientError` tipado. */
export function listarNoticias(
  params: ListarNoticiasParams = {},
  signal?: AbortSignal,
): Promise<NoticiaPageDto<PublicNoticiaDto>> {
  return apiClient<NoticiaPageDto<PublicNoticiaDto>>("/public/noticias", {
    params: { ...params },
    signal,
  });
}

/** Busca uma notícia publicada pelo slug; `404` quando inexistente ou não publicada. */
export function buscarNoticia(slug: string, signal?: AbortSignal): Promise<PublicNoticiaDto> {
  return apiClient<PublicNoticiaDto>(`/public/noticias/${encodeURIComponent(slug)}`, { signal });
}
