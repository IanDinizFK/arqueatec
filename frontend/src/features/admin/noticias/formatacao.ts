/** Formatação de datas do painel de notícias (fuso do navegador de quem edita). */

const formatadorDataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

/** "11/11/2026 14:32"; "—" quando a data é ausente ou inválida. */
export function formatarDataHora(iso: string | null | undefined): string {
  if (!iso) return "—";
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? "—" : formatadorDataHora.format(data);
}

const doisDigitos = (n: number) => String(n).padStart(2, "0");

/** ISO 8601 → valor de `<input type="datetime-local">` (`AAAA-MM-DDTHH:mm`, fuso local). */
export function isoParaInputLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "";
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}T${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}`;
}

/** Valor de `<input type="datetime-local">` → ISO 8601 em UTC; vazio ou inválido vira `null`. */
export function inputLocalParaIso(valor: string): string | null {
  if (!valor) return null;
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? null : data.toISOString();
}
