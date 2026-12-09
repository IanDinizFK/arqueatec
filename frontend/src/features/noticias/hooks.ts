import { useQuery } from "@tanstack/react-query";
import {
  buscarNoticia,
  listarNoticias,
  type ListarNoticiasParams,
  type NoticiaPageDto,
  type PublicNoticiaDto,
} from "./api";
import {
  toNoticiaPaginaView,
  toNoticiaView,
  type NoticiaPaginaView,
  type NoticiaView,
} from "./noticia-view";

/** Chaves de cache das notícias públicas. */
export const noticiasKeys = {
  all: ["noticias"] as const,
  lista: (params: ListarNoticiasParams) => ["noticias", "lista", params] as const,
  detalhe: (slug: string | undefined) => ["noticias", "detalhe", slug] as const,
  relacionadas: (slug: string | undefined, limite: number) =>
    ["noticias", "relacionadas", slug, limite] as const,
};

export function useNoticias(params: ListarNoticiasParams = {}) {
  return useQuery<NoticiaPageDto<PublicNoticiaDto>, Error, NoticiaPaginaView>({
    queryKey: noticiasKeys.lista(params),
    queryFn: ({ signal }) => listarNoticias(params, signal),
    select: toNoticiaPaginaView,
  });
}

export function useNoticia(slug: string | undefined) {
  return useQuery<PublicNoticiaDto, Error, NoticiaView>({
    queryKey: noticiasKeys.detalhe(slug),
    queryFn: ({ signal }) => buscarNoticia(slug ?? "", signal),
    select: toNoticiaView,
    enabled: Boolean(slug),
  });
}

/** Busca `limite + 1` notícias e remove a atual, mantendo no máximo `limite`. */
export function useNoticiasRelacionadas(slug: string | undefined, limite = 3) {
  return useQuery<NoticiaPageDto<PublicNoticiaDto>, Error, readonly NoticiaView[]>({
    queryKey: noticiasKeys.relacionadas(slug, limite),
    queryFn: ({ signal }) => listarNoticias({ page: 0, size: limite + 1 }, signal),
    select: (pagina) =>
      pagina.content
        .filter((noticia) => noticia.slug !== slug)
        .slice(0, limite)
        .map(toNoticiaView),
    enabled: Boolean(slug),
  });
}
