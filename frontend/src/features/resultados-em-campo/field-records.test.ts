import { describe, it, expect } from "vitest";
import {
  APPROVED_FIELD_RECORDS,
  FIELD_PAGE_INTRO,
  KIND_LABELS,
} from "./field-records";

describe("field-records catalog", () => {
  it("deve conter introdução institucional com título e resumo", () => {
    expect(FIELD_PAGE_INTRO.title).toBe("Resultados em Campo");
    expect(FIELD_PAGE_INTRO.description.length).toBeGreaterThan(20);
    expect(FIELD_PAGE_INTRO.badge).toBeTruthy();
  });

  it("deve mapear rótulos e descrições textuais para todas as três categorias (AC-002)", () => {
    expect(KIND_LABELS.demonstration.label).toBe("Demonstração Controlada");
    expect(KIND_LABELS.test.label).toBe("Teste Padronizado");
    expect(KIND_LABELS.reportedResult.label).toBe("Resultado Comunicado");
  });

  it("deve garantir que cada registro aprovado possua protocolo com cenário, método e limitações (AC-001)", () => {
    for (const record of APPROVED_FIELD_RECORDS) {
      expect(["demonstration", "test", "reportedResult"]).toContain(record.kind);
      expect(record.scenario).toBeTruthy();
      expect(record.method).toBeTruthy();
      expect(record.limitations).toBeTruthy();
      expect(record.sourceLabel).toBeTruthy();
      expect(record.approvalState).toBe("approved");
    }
  });

  it("deve garantir IDs exclusivos para todos os registros", () => {
    const ids = APPROVED_FIELD_RECORDS.map((r) => r.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });

  it("não deve conter números fictícios ou métricas não homologadas da versão legada (AC-003)", () => {
    const jsonStr = JSON.stringify(APPROVED_FIELD_RECORDS).toLowerCase();
    expect(jsonStr).not.toContain("3420");
    expect(jsonStr).not.toContain("1870000");
    expect(jsonStr).not.toContain("1280 ha");
    expect(jsonStr).not.toContain("99.9%");
  });
});
