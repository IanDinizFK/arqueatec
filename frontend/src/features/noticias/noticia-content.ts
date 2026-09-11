import {
  HOME_APPROVED_CONTENT,
  type NewsItem,
} from "../home/home-content";

export const NOTICIAS_MOCK: readonly NewsItem[] = HOME_APPROVED_CONTENT.news;

export const getNoticiaPath = (noticiaId: string): string =>
  `/noticias/${encodeURIComponent(noticiaId)}`;

export const buscarNoticiaMock = (noticiaId?: string): NewsItem | undefined =>
  NOTICIAS_MOCK.find((noticia) => noticia.id === noticiaId);

export const listarNoticiasRelacionadas = (
  noticiaId: string,
  limite = 3,
): readonly NewsItem[] =>
  NOTICIAS_MOCK.filter((noticia) => noticia.id !== noticiaId).slice(0, limite);

export const separarParagrafos = (conteudo: string): readonly string[] =>
  conteudo
    .split(/\n+/)
    .map((paragrafo) => paragrafo.trim())
    .filter(Boolean);
