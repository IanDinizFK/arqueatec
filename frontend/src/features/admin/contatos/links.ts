/** `mailto:` com o protocolo no assunto. A mensagem do solicitante nunca entra no link (plano §7). */
export function montarMailto(email: string, protocolo: string): string {
  const assunto = encodeURIComponent(`Arqueatec — protocolo ${protocolo}`);
  const destinatario = encodeURIComponent(email).replace(/%40/g, "@");
  return `mailto:${destinatario}?subject=${assunto}`;
}
