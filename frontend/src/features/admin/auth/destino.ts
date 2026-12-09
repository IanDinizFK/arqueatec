/** Aceita somente destinos internos do painel, evitando open redirect. */
export function destinoSeguro(destino: string | null | undefined): string {
  if (!destino || !destino.startsWith("/admin") || destino.includes("//") || destino.includes("\\")) {
    return "/admin";
  }
  return destino;
}
