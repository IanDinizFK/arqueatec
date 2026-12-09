import { formatarDataIso } from "./formatacao";
import {
  ROTULO_MOTIVO,
  ROTULO_PERFIL,
  ROTULO_STATUS_ATENDIMENTO,
  ROTULO_STATUS_EMAIL,
  type FiltrosListaContatos,
} from "./tipos";

export const AVISO_LGPD_CSV =
  "Este arquivo contém dados pessoais. Use somente para o atendimento e apague a cópia quando terminar.";

/** Descrição legível dos filtros ativos, sem dados pessoais. */
export function resumirFiltros(filtros: FiltrosListaContatos): readonly string[] {
  const itens: string[] = [];
  if (filtros.status) itens.push(`Estado do atendimento: ${ROTULO_STATUS_ATENDIMENTO[filtros.status]}`);
  if (filtros.emailStatus) itens.push(`Estado do e-mail: ${ROTULO_STATUS_EMAIL[filtros.emailStatus]}`);
  if (filtros.motivo) itens.push(`Motivo: ${ROTULO_MOTIVO[filtros.motivo]}`);
  if (filtros.perfil) itens.push(`Perfil: ${ROTULO_PERFIL[filtros.perfil]}`);
  if (filtros.de && filtros.ate) {
    itens.push(`Período: ${formatarDataIso(filtros.de)} a ${formatarDataIso(filtros.ate)}`);
  } else if (filtros.de) {
    itens.push(`Recebidos a partir de ${formatarDataIso(filtros.de)}`);
  } else if (filtros.ate) {
    itens.push(`Recebidos até ${formatarDataIso(filtros.ate)}`);
  }
  return itens;
}
