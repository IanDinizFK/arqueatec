import { describe, expect, it } from "vitest";
import { formatarData, formatarDataHora, formatarDataIso, hojeIso, protocoloCurto } from "./formatacao";

describe("formatacao", () => {
  it("formata no fuso de Brasília", () => {
    expect(formatarDataHora("2026-11-10T17:30:00Z")).toBe("10/11/2026 14:30");
    expect(formatarData("2026-11-10T01:00:00Z")).toBe("09/11/2026");
  });

  it("trata ausência e datas inválidas", () => {
    expect(formatarDataHora(null)).toBe("—");
    expect(formatarData("não é data")).toBe("—");
  });

  it("gera a data local de hoje e converte AAAA-MM-DD", () => {
    expect(hojeIso(new Date("2026-11-11T02:00:00Z"))).toBe("2026-11-10");
    expect(formatarDataIso("2026-11-01")).toBe("01/11/2026");
  });

  it("encurta o protocolo", () => {
    expect(protocoloCurto("3f2b8c1e-7a4d-4e9b-9c11-aaaaaaaaaaaa")).toBe("3F2B8C1E");
  });
});
