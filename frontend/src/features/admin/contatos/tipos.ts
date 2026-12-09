import type { MotivoContato, PerfilContato } from "../../contato/contact-api";

export type { MotivoContato, PerfilContato };

/** Rota base do módulo dentro do painel. */
export const ROTA_CONTATOS = "/admin/contatos";

export type StatusAtendimento = "RECEBIDA" | "EM_ATENDIMENTO" | "CONCLUIDA" | "CANCELADA";
export type StatusEmail = "PENDENTE" | "ENVIADO" | "FALHA";

export const STATUS_ATENDIMENTO: readonly StatusAtendimento[] = [
  "RECEBIDA",
  "EM_ATENDIMENTO",
  "CONCLUIDA",
  "CANCELADA",
];
export const STATUS_EMAIL: readonly StatusEmail[] = ["PENDENTE", "ENVIADO", "FALHA"];
export const PERFIS: readonly PerfilContato[] = [
  "PRODUTOR",
  "REVENDA_DISTRIBUIDOR",
  "COOPERATIVA_AGROINDUSTRIA",
  "PESQUISA_UNIVERSIDADE",
  "INVESTIDOR_PARCEIRO",
  "IMPRENSA_COMUNICACAO",
  "OUTRO",
];
export const MOTIVOS: readonly MotivoContato[] = [
  "COMPRA",
  "REVENDA",
  "DUVIDAS_PRODUTOS",
  "CANDIDATURA",
  "PESQUISA_ACADEMICA",
];

export const ROTULO_STATUS_ATENDIMENTO: Readonly<Record<StatusAtendimento, string>> = {
  RECEBIDA: "Recebida",
  EM_ATENDIMENTO: "Em atendimento",
  CONCLUIDA: "Concluída",
  CANCELADA: "Cancelada",
};

export const ROTULO_STATUS_EMAIL: Readonly<Record<StatusEmail, string>> = {
  PENDENTE: "Pendente",
  ENVIADO: "Enviado",
  FALHA: "Falhou",
};

export const ROTULO_PERFIL: Readonly<Record<PerfilContato, string>> = {
  PRODUTOR: "Produtor",
  REVENDA_DISTRIBUIDOR: "Revenda / Distribuidor",
  COOPERATIVA_AGROINDUSTRIA: "Cooperativa / Agroindústria",
  PESQUISA_UNIVERSIDADE: "Pesquisa acadêmica / Universidade",
  INVESTIDOR_PARCEIRO: "Investidor / Parceiro",
  IMPRENSA_COMUNICACAO: "Imprensa / Comunicação",
  OUTRO: "Outro",
};

export const ROTULO_MOTIVO: Readonly<Record<MotivoContato, string>> = {
  COMPRA: "Compra",
  REVENDA: "Revenda",
  DUVIDAS_PRODUTOS: "Dúvidas sobre produtos",
  CANDIDATURA: "Candidatura",
  PESQUISA_ACADEMICA: "Pesquisa acadêmica",
};

/** Contrato de `GET /api/v1/admin/contatos[/{protocolo}]` (spec 019). Contém PII. */
export interface AdminContatoDto {
  readonly protocolo: string;
  readonly nome: string | null;
  readonly sobrenome: string | null;
  readonly localizacao: string | null;
  readonly email: string | null;
  readonly telefone: string | null;
  readonly perfil: PerfilContato;
  readonly motivo: MotivoContato;
  readonly produtos: readonly string[];
  readonly mensagem: string | null;
  readonly statusAtendimento: StatusAtendimento;
  readonly statusEmail: StatusEmail;
  readonly versaoAviso: string | null;
  readonly consentimentoEm: string | null;
  readonly recebidoEm: string;
  readonly retencaoAte: string | null;
  readonly anonimizadoEm: string | null;
  readonly versao: number;
}

export interface ContatoPageDto<T> {
  readonly content: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly first: boolean;
  readonly last: boolean;
}

/**
 * Filtros da lista, espelhados na URL. `de` e `ate` são datas locais (`AAAA-MM-DD`, inclusivas);
 * a conversão para instantes acontece em `api.ts`. Nenhum campo é dado pessoal.
 */
export interface FiltrosListaContatos {
  readonly status?: StatusAtendimento;
  readonly emailStatus?: StatusEmail;
  readonly motivo?: MotivoContato;
  readonly perfil?: PerfilContato;
  readonly de?: string;
  readonly ate?: string;
}

export interface ConsultaContatos extends FiltrosListaContatos {
  /** Página zero-based. */
  readonly page?: number;
  readonly size?: number;
}

export const TAMANHO_PAGINA = 20;

const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;

function dataValida(valor: string | null): string | undefined {
  if (!valor || !REGEX_DATA.test(valor)) return undefined;
  return Number.isNaN(Date.parse(`${valor}T00:00:00Z`)) ? undefined : valor;
}

function enumValido<T extends string>(valor: string | null, permitidos: readonly T[]): T | undefined {
  return permitidos.find((p) => p === valor);
}

/** Lê filtros da URL ignorando valores inválidos. */
export function lerFiltros(params: URLSearchParams): FiltrosListaContatos {
  return {
    status: enumValido(params.get("status"), STATUS_ATENDIMENTO),
    emailStatus: enumValido(params.get("email"), STATUS_EMAIL),
    motivo: enumValido(params.get("motivo"), MOTIVOS),
    perfil: enumValido(params.get("perfil"), PERFIS),
    de: dataValida(params.get("de")),
    ate: dataValida(params.get("ate")),
  };
}

/** Lê a página (1-based na URL) e devolve o índice zero-based. */
export function lerPagina(params: URLSearchParams): number {
  const bruto = Number(params.get("pagina"));
  return Number.isInteger(bruto) && bruto >= 1 ? bruto - 1 : 0;
}

/** Serializa filtros e página (zero-based) na URL, omitindo valores vazios. */
export function escreverFiltros(filtros: FiltrosListaContatos, pagina = 0): URLSearchParams {
  const params = new URLSearchParams();
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.emailStatus) params.set("email", filtros.emailStatus);
  if (filtros.motivo) params.set("motivo", filtros.motivo);
  if (filtros.perfil) params.set("perfil", filtros.perfil);
  if (filtros.de) params.set("de", filtros.de);
  if (filtros.ate) params.set("ate", filtros.ate);
  if (pagina > 0) params.set("pagina", String(pagina + 1));
  return params;
}

export function temFiltroAtivo(filtros: FiltrosListaContatos): boolean {
  return Boolean(filtros.status || filtros.emailStatus || filtros.motivo || filtros.perfil || filtros.de || filtros.ate);
}

/** Período inválido: data final anterior à inicial. */
export function periodoInvertido(filtros: FiltrosListaContatos): boolean {
  return Boolean(filtros.de && filtros.ate && filtros.ate < filtros.de);
}
