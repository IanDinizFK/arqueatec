import type { AdminContatoDto, ContatoPageDto } from "./tipos";

/** Dados fictícios (PII sintética) usados só em testes. */
export const PII_FIXTURE = {
  nome: "Marlene",
  sobrenome: "Quintanilha",
  email: "marlene.quintanilha@exemplo.test",
  telefone: "(83) 99876-5432",
  localizacao: "Sertãozinho do Norte",
  mensagem: "Preciso de orçamento para a fazenda Boa Esperança.",
} as const;

export const PROTOCOLO_A = "3f2b8c1e-7a4d-4e9b-9c11-aaaaaaaaaaaa";
export const PROTOCOLO_B = "9d0e5a77-1b2c-4f3a-8d44-bbbbbbbbbbbb";

export function contatoFixture(sobrescrever: Partial<AdminContatoDto> = {}): AdminContatoDto {
  return {
    protocolo: PROTOCOLO_A,
    ...PII_FIXTURE,
    perfil: "PRODUTOR",
    motivo: "COMPRA",
    produtos: ["NoFire Nanobiogel", "NoFire Barreira"],
    statusAtendimento: "RECEBIDA",
    statusEmail: "ENVIADO",
    versaoAviso: "contato-v1-2026-09-14",
    consentimentoEm: "2026-11-10T17:30:00Z",
    recebidoEm: "2026-11-10T17:30:00Z",
    retencaoAte: "2027-05-09T17:30:00Z",
    anonimizadoEm: null,
    versao: 0,
    ...sobrescrever,
  };
}

export function paginaFixture(
  content: readonly AdminContatoDto[],
  sobrescrever: Partial<ContatoPageDto<AdminContatoDto>> = {},
): ContatoPageDto<AdminContatoDto> {
  return {
    content,
    page: 0,
    size: 20,
    totalElements: content.length,
    totalPages: content.length > 0 ? 1 : 0,
    first: true,
    last: true,
    ...sobrescrever,
  };
}
