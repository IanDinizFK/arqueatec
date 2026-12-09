import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "../../i18n/I18nProvider";
import type { NoticiaPageDto, PublicNoticiaDto } from "./api";

/** Apoio a testes: notícias de exemplo no formato do contrato público (spec 026). */
export const noticiaDto = (slug: string, extra: Partial<PublicNoticiaDto> = {}): PublicNoticiaDto => ({
  publicId: `id-${slug}`,
  slug,
  tag: "Expansão Global",
  titulo: `Título de ${slug}`,
  resumo: `Resumo de ${slug}`,
  conteudo: "Primeiro parágrafo da notícia.\n\nSegundo parágrafo da notícia.\nTerceiro parágrafo da notícia.",
  dataPublicacao: "2026-08-12T12:00:00Z",
  imagemUrl: "/api/v1/public/imagens/capa",
  imagemAlt: `Imagem de ${slug}`,
  destino: "/fale-com-a-arqueatec",
  formatoConteudo: "TEXTO",
  imagensConteudo: [],
  ...extra,
});

export const paginaDto = (itens: readonly PublicNoticiaDto[]): NoticiaPageDto<PublicNoticiaDto> => ({
  content: itens,
  page: 0,
  size: Math.max(itens.length, 1),
  totalElements: itens.length,
  totalPages: itens.length > 0 ? 1 : 0,
  first: true,
  last: true,
});

export const SLUGS_EXEMPLO = ["noticia-missao-espanha", "noticia-premio-fortec", "noticia-frontier-tech-hub"] as const;

export function comProviders(ui: ReactNode, rota = "/") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[rota]}>
        <I18nProvider>{ui}</I18nProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}
