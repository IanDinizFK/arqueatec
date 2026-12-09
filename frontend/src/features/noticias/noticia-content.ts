import type { NoticiaView } from "./noticia-view";

export const getNoticiaPath = (slug: string): string => `/noticias/${encodeURIComponent(slug)}`;

export const separarParagrafos = (conteudo: string): readonly string[] =>
  conteudo
    .split(/\n+/)
    .map((paragrafo) => paragrafo.trim())
    .filter(Boolean);

export type FormatadorData = (
  value: Date | string | number,
  options?: Intl.DateTimeFormatOptions,
) => string;

/** Data de publicação por extenso no idioma ativo; vazio quando a data é inválida. */
export const formatarDataNoticia = (
  noticia: Pick<NoticiaView, "dataPublicacao">,
  formatDate: FormatadorData,
): string => {
  if (Number.isNaN(new Date(noticia.dataPublicacao).getTime())) return "";
  return formatDate(noticia.dataPublicacao, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};
