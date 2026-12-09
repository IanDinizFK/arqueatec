import { apiClient, ApiClientError } from "../../../lib/api";
import {
  TAMANHO_PAGINA,
  type AdminContatoDto,
  type ConsultaContatos,
  type ContatoPageDto,
  type FiltrosListaContatos,
  type StatusAtendimento,
} from "./tipos";

const BASE = "/admin/contatos";

/**
 * Chaves de cache do módulo. Todas sob `["admin","contatos"]`, removidas no logout (AC-028-012).
 * O contador usa a mesma chave da página inicial do painel para compartilhar o cache.
 */
export const chavesContatosAdmin = {
  todas: ["admin", "contatos"] as const,
  lista: (consulta: ConsultaContatos) => ["admin", "contatos", "lista", consulta] as const,
  listas: ["admin", "contatos", "lista"] as const,
  detalhe: (protocolo: string) => ["admin", "contatos", "detalhe", protocolo] as const,
  contador: ["admin", "contatos", "contagem", "RECEBIDA"] as const,
};

/** Dados pessoais ficam só em memória e por pouco tempo (plano D8). Nunca persistir. */
export const OPCOES_CACHE_CONTATOS = { staleTime: 30_000, gcTime: 5 * 60_000 } as const;

const MS_DIA = 86_400_000;

/** Início do dia (America/Sao_Paulo, UTC-3 sem horário de verão) como instante ISO-8601. */
function inicioDoDia(dataIso: string): string {
  return new Date(`${dataIso}T00:00:00-03:00`).toISOString();
}

/** `fim` é exclusivo no backend: o dia seguinte às 00:00 torna a data final inclusiva. */
function fimExclusivo(dataIso: string): string {
  return new Date(new Date(`${dataIso}T00:00:00-03:00`).getTime() + MS_DIA).toISOString();
}

type Parametros = Record<string, string | number | undefined>;

/** Converte os filtros da interface nos parâmetros do backend. */
export function paraParametros(filtros: FiltrosListaContatos): Parametros {
  return {
    status: filtros.status,
    emailStatus: filtros.emailStatus,
    motivo: filtros.motivo,
    perfil: filtros.perfil,
    inicio: filtros.de ? inicioDoDia(filtros.de) : undefined,
    fim: filtros.ate ? fimExclusivo(filtros.ate) : undefined,
  };
}

export function listarContatos(consulta: ConsultaContatos, signal?: AbortSignal) {
  const { page, size, ...filtros } = consulta;
  return apiClient<ContatoPageDto<AdminContatoDto>>(BASE, {
    auth: true,
    signal,
    params: { ...paraParametros(filtros), page: page ?? 0, size: size ?? TAMANHO_PAGINA },
  });
}

export function buscarContato(protocolo: string, signal?: AbortSignal) {
  return apiClient<AdminContatoDto>(`${BASE}/${encodeURIComponent(protocolo)}`, { auth: true, signal });
}

export function alterarStatusContato(protocolo: string, status: StatusAtendimento, versao: number) {
  return apiClient<AdminContatoDto>(`${BASE}/${encodeURIComponent(protocolo)}/status`, {
    auth: true,
    method: "PATCH",
    body: { status, versao },
  });
}

/** `202 Accepted`: o reprocessamento é assíncrono; o estado novo aparece em um refetch posterior. */
export function reprocessarEmailContato(protocolo: string) {
  return apiClient<void>(`${BASE}/${encodeURIComponent(protocolo)}/reprocessar-email`, {
    auth: true,
    method: "POST",
  });
}

export function exportarContatosCsv(filtros: FiltrosListaContatos, signal?: AbortSignal) {
  return apiClient<Blob>(`${BASE}/exportacao`, {
    auth: true,
    signal,
    responseType: "blob",
    headers: { Accept: "text/csv" },
    params: paraParametros(filtros),
  });
}

/** Conta solicitações `RECEBIDA`; devolve a página mínima para que lista e menu compartilhem o cache. */
export function contarRecebidas(signal?: AbortSignal) {
  return apiClient<ContatoPageDto<AdminContatoDto>>(BASE, {
    auth: true,
    signal,
    params: { status: "RECEBIDA", size: 1 },
  });
}

export type TipoErroContato = "conflito-versao" | "nao-encontrado" | "limite-exportacao" | "validacao" | "outro";

export function classificarErroContato(erro: unknown): TipoErroContato {
  if (!(erro instanceof ApiClientError)) return "outro";
  if (erro.status === 409) return "conflito-versao";
  if (erro.status === 404) return "nao-encontrado";
  if (erro.status === 422 && erro.code === "EXPORT_LIMIT_EXCEEDED") return "limite-exportacao";
  if (erro.status === 400) return "validacao";
  return "outro";
}

export interface LimiteExportacao {
  readonly limite: number;
  readonly encontrados: number;
}

/** Lê `limite` e `encontrados` das propriedades extras do ProblemDetail do `422`. */
export function lerLimiteExportacao(erro: unknown): LimiteExportacao | null {
  if (!(erro instanceof ApiClientError) || !erro.details) return null;
  const extras = erro.details as unknown as Record<string, unknown>;
  const { limite, encontrados } = extras;
  if (typeof limite === "number" && typeof encontrados === "number") {
    return { limite, encontrados };
  }
  return null;
}
