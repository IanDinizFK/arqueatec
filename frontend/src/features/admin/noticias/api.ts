import { apiClient, ApiClientError } from "../../../lib/api";
import type { FormatoConteudo, ImagemConteudoDto, NoticiaPageDto } from "../../noticias/api";

/** Estados editoriais da spec 017. */
export type EstadoEditorial = "RASCUNHO" | "PUBLICADO" | "ARQUIVADO";

/** Contrato de `/api/v1/admin/noticias` (specs 017 e 026). */
export interface AdminNoticiaDto {
  readonly publicId: string;
  readonly slug: string;
  readonly tag: string;
  readonly titulo: string;
  readonly resumo: string;
  readonly contextoPublicacao?: string | null;
  readonly conteudo: string;
  readonly dataPublicacao: string | null;
  readonly imagemPublicId: string | null;
  readonly imagemUrl: string | null;
  readonly imagemAlt: string | null;
  readonly destino: string | null;
  readonly estado: EstadoEditorial;
  readonly ordem: number;
  readonly versao: number;
  readonly formatoConteudo?: FormatoConteudo;
  readonly imagensConteudo?: readonly ImagemConteudoDto[];
}

/** Corpo de criação/alteração; `versao` só na alteração. */
export interface SalvarNoticiaPayload {
  readonly contextoPublicacao?: string;
  readonly slug: string;
  readonly tag: string;
  readonly titulo: string;
  readonly resumo: string;
  readonly conteudo: string;
  readonly formatoConteudo: FormatoConteudo;
  readonly dataPublicacao: string | null;
  readonly imagemPublicId: string | null;
  readonly imagemAlt: string | null;
  readonly destino: string | null;
  readonly ordem: number;
  readonly estado: EstadoEditorial;
}

/** Contrato de `POST /api/v1/admin/imagens` (spec 016). */
export interface ImagemEnviadaDto {
  readonly publicId: string;
  readonly url: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly width: number;
  readonly height: number;
}

export interface FiltrosListaNoticias {
  readonly q?: string;
  readonly estado?: EstadoEditorial;
  readonly page?: number;
  readonly size?: number;
}

/** Chaves de cache do painel; todas sob `["admin"]` para limpeza no logout (spec 025). */
export const chavesNoticiasAdmin = {
  todas: ["admin", "noticias"] as const,
  lista: (filtros: FiltrosListaNoticias) => ["admin", "noticias", "lista", filtros] as const,
  detalhe: (publicId: string) => ["admin", "noticias", "detalhe", publicId] as const,
};

const BASE = "/admin/noticias";

export function listarNoticiasAdmin(filtros: FiltrosListaNoticias, signal?: AbortSignal) {
  return apiClient<NoticiaPageDto<AdminNoticiaDto>>(BASE, {
    auth: true,
    signal,
    params: {
      q: filtros.q,
      estado: filtros.estado,
      page: filtros.page ?? 0,
      size: filtros.size ?? 20,
    },
  });
}

export function buscarNoticiaAdmin(publicId: string, signal?: AbortSignal) {
  return apiClient<AdminNoticiaDto>(`${BASE}/${encodeURIComponent(publicId)}`, { auth: true, signal });
}

export function criarNoticia(payload: SalvarNoticiaPayload) {
  return apiClient<AdminNoticiaDto>(BASE, { auth: true, method: "POST", body: payload });
}

export function atualizarNoticia(publicId: string, versao: number, payload: SalvarNoticiaPayload) {
  return apiClient<AdminNoticiaDto>(`${BASE}/${encodeURIComponent(publicId)}`, {
    auth: true,
    method: "PUT",
    body: { ...payload, versao },
  });
}

export function alterarEstadoNoticia(publicId: string, estado: EstadoEditorial, versao: number) {
  return apiClient<AdminNoticiaDto>(`${BASE}/${encodeURIComponent(publicId)}/estado`, {
    auth: true,
    method: "PATCH",
    body: { estado, versao },
  });
}

export function excluirNoticia(publicId: string, versao?: number) {
  return apiClient<void>(`${BASE}/${encodeURIComponent(publicId)}`, {
    auth: true,
    method: "DELETE",
    params: { versao },
  });
}

/** Envia uma imagem (JPEG, PNG ou WebP) para o armazenamento da spec 016. */
export function enviarImagem(arquivo: File, signal?: AbortSignal) {
  const formulario = new FormData();
  formulario.append("arquivo", arquivo);
  return apiClient<ImagemEnviadaDto>("/admin/imagens", { auth: true, method: "POST", body: formulario, signal });
}

/** Classificação dos erros que o editor trata de forma específica. */
export type TipoErroNoticia = "conflito-versao" | "conflito-slug" | "conflito-imagem" | "validacao" | "outro";

export function classificarErroNoticia(erro: unknown): TipoErroNoticia {
  if (!(erro instanceof ApiClientError)) {
    return "outro";
  }
  if (erro.status === 409) {
    if (erro.code === "NOTICIA_SLUG_CONFLICT") return "conflito-slug";
    if (erro.code === "NOTICIA_IMAGE_CONFLICT") return "conflito-imagem";
    return "conflito-versao";
  }
  if (erro.status === 400) {
    return "validacao";
  }
  return "outro";
}

/** Erros de campo do `ProblemDetail` (inclui caminhos como `conteudo.content[3].attrs.alt`). */
export function errosDeCampo(erro: unknown): Readonly<Record<string, string>> {
  if (!(erro instanceof ApiClientError) || !erro.details?.fieldErrors) {
    return {};
  }
  const mapa: Record<string, string> = {};
  for (const item of erro.details.fieldErrors) {
    if (!(item.field in mapa)) {
      mapa[item.field] = item.message;
    }
  }
  return mapa;
}
