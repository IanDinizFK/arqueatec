/**
 * Normaliza um telefone brasileiro para `55` + DDD + número (12 ou 13 dígitos), ou `null`
 * quando não é possível (spec 028, D9). Aceita máscaras, `+55`, `0` de operadora e espaços.
 */
export function normalizarTelefoneBr(bruto: string | null | undefined): string | null {
  if (!bruto) return null;
  let digitos = bruto.replace(/\D/g, "");

  // Prefixo de discagem nacional (ex.: 011...).
  digitos = digitos.replace(/^0+/, "");

  // Código do país só é descartado quando o restante tem 10 ou 11 dígitos;
  // assim DDD 55 (RS) com 10–11 dígitos permanece intacto.
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55")) {
    digitos = digitos.slice(2);
  }

  if (digitos.length !== 10 && digitos.length !== 11) return null;

  const ddd = digitos.slice(0, 2);
  if (ddd[0] === "0" || ddd[1] === "0") return null;

  const primeiroDoNumero = digitos[2];
  // Celular: 9 dígitos começando em 9. Fixo: 8 dígitos começando em 2–5 (ou 6–9 em linhas legadas).
  if (digitos.length === 11 && primeiroDoNumero !== "9") return null;
  if (digitos.length === 10 && (primeiroDoNumero === "0" || primeiroDoNumero === "1")) return null;

  return `55${digitos}`;
}

/** Link `wa.me` para o telefone, ou `null` quando não normalizável. */
export function linkWhatsApp(telefone: string | null | undefined): string | null {
  const normalizado = normalizarTelefoneBr(telefone);
  return normalizado ? `https://wa.me/${normalizado}` : null;
}
