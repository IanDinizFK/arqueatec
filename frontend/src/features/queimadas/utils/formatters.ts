/**
 * Utilitários de formatação textual e numérica para a feature QueimadasR.
 * Garante formatação consistente em português brasileiro e adesão ao AC-004/AC-005.
 */

/**
 * Formata um número inteiro ou decimal com separadores de milhar no padrão pt-BR.
 */
export function formatarNumero(valor: number | null | undefined, casasDecimais: number = 0): string {
  if (valor === null || valor === undefined || isNaN(valor)) {
    return "indisponível";
  }
  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais,
  });
}

/**
 * Formata variação percentual com sinal explícito (+ ou -) ou texto informativo.
 */
export function formatarVariacaoPercentual(variacao: number | null | undefined): {
  texto: string;
  sinal: "positivo" | "negativo" | "neutro" | "indisponivel";
} {
  if (variacao === null || variacao === undefined || isNaN(variacao)) {
    return { texto: "Sem período comparativo", sinal: "indisponivel" };
  }
  if (variacao > 0) {
    return {
      texto: `+${variacao.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
      sinal: "positivo",
    };
  }
  if (variacao < 0) {
    return {
      texto: `${variacao.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
      sinal: "negativo",
    };
  }
  return { texto: "0,0%", sinal: "neutro" };
}

/**
 * Formata valor de métrica ambiental com sua respectiva unidade.
 * Se o valor for nulo, retorna "indisponível" respeitando estritamente o AC-004.
 */
export function formatarMetricaAmbiental(
  valor: number | null | undefined,
  unidade: string,
  casasDecimais: number = 1
): string {
  if (valor === null || valor === undefined || isNaN(valor)) {
    return "indisponível";
  }
  return `${valor.toLocaleString("pt-BR", {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais,
  })} ${unidade}`.trim();
}

/**
 * Formata data ISO AAAA-MM-DD para DD/MM/AAAA.
 */
export function formatarData(dataIso?: string): string {
  if (!dataIso) return "--/--/----";
  const data = new Date(`${dataIso}T00:00:00Z`);
  if (Number.isNaN(data.getTime())) return dataIso;

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(data);
}
