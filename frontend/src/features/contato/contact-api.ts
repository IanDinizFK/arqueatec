import { apiClient } from "../../lib/api";

export type PerfilContato =
  | "PRODUTOR"
  | "REVENDA_DISTRIBUIDOR"
  | "COOPERATIVA_AGROINDUSTRIA"
  | "PESQUISA_UNIVERSIDADE"
  | "INVESTIDOR_PARCEIRO"
  | "IMPRENSA_COMUNICACAO"
  | "OUTRO";

export type MotivoContato =
  | "COMPRA"
  | "REVENDA"
  | "DUVIDAS_PRODUTOS"
  | "CANDIDATURA"
  | "PESQUISA_ACADEMICA";

export interface CriarContatoRequest {
  readonly nome: string;
  readonly sobrenome: string;
  readonly localizacao: string;
  readonly email: string;
  readonly telefone: string;
  readonly perfil: PerfilContato;
  readonly motivo: MotivoContato;
  readonly produtos: readonly string[];
  readonly mensagem: string;
  readonly consentimento: true;
  readonly versaoAviso: string;
  readonly website: string;
}

export interface ContatoRecebidoResponse {
  readonly protocolo: string;
  readonly status: "RECEBIDA" | string;
  readonly recebidoEm: string;
  readonly prazoResposta: string;
}

export function criarSolicitacaoContato(
  payload: CriarContatoRequest,
  idempotencyKey: string,
): Promise<ContatoRecebidoResponse> {
  return apiClient<ContatoRecebidoResponse>("/public/contatos", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: payload,
  });
}
