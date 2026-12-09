const FUSO = "America/Sao_Paulo";

const formatadorData = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const formatadorDataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const formatadorIso = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" });

function paraData(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? null : data;
}

/** `dd/mm/aaaa hh:mm` no fuso de Brasília; "—" quando ausente. */
export function formatarDataHora(iso: string | null | undefined): string {
  const data = paraData(iso);
  return data ? formatadorDataHora.format(data).replace(",", "") : "—";
}

export function formatarData(iso: string | null | undefined): string {
  const data = paraData(iso);
  return data ? formatadorData.format(data) : "—";
}

/** Data local de hoje no formato `AAAA-MM-DD` (fuso de Brasília). */
export function hojeIso(agora: Date = new Date()): string {
  return formatadorIso.format(agora);
}

/** `AAAA-MM-DD` → `dd/mm/aaaa`, sem passar por fuso. */
export function formatarDataIso(dataIso: string): string {
  const [ano, mes, dia] = dataIso.split("-");
  return `${dia}/${mes}/${ano}`;
}

/** Primeiros 8 caracteres do protocolo, para listas. O valor completo fica no detalhe. */
export function protocoloCurto(protocolo: string): string {
  return protocolo.slice(0, 8).toUpperCase();
}
