import { describe, expect, it } from "vitest";
import { formatarDataHora, inputLocalParaIso, isoParaInputLocal } from "./formatacao";

describe("formatação de datas do painel", () => {
  it("formata data e hora em pt-BR e usa travessão quando ausente ou inválida", () => {
    expect(formatarDataHora(new Date(2026, 10, 11, 14, 32).toISOString())).toMatch(/^11\/11\/2026,? 14:32$/);
    expect(formatarDataHora(null)).toBe("—");
    expect(formatarDataHora("não é data")).toBe("—");
  });

  it("converte entre ISO e datetime-local sem perder o minuto", () => {
    const iso = new Date(2026, 0, 5, 9, 7).toISOString();
    expect(isoParaInputLocal(iso)).toBe("2026-01-05T09:07");
    expect(inputLocalParaIso("2026-01-05T09:07")).toBe(iso);
  });

  it("devolve vazio e null para entradas vazias ou inválidas", () => {
    expect(isoParaInputLocal(null)).toBe("");
    expect(isoParaInputLocal("x")).toBe("");
    expect(inputLocalParaIso("")).toBeNull();
    expect(inputLocalParaIso("x")).toBeNull();
  });
});
