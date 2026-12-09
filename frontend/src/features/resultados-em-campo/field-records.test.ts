import { describe, expect, it } from "vitest";
import { FIELD_PAGE_INTRO, FIELD_RECORDS, KIND_LABELS } from "./field-records";

describe("catálogo de resultados em campo", () => {
  it("apresenta a página com contexto e limites explícitos", () => {
    expect(FIELD_PAGE_INTRO.title).toBe("Do laboratório para o campo");
    expect(FIELD_PAGE_INTRO.description).toMatch(/limites de cada experiência/i);
  });

  it("distingue o protocolo de campo da aplicação demonstrativa", () => {
    expect(KIND_LABELS.fieldTest).toBe("Protocolo em campo");
    expect(KIND_LABELS.application).toBe("Aplicação demonstrativa");
  });

  it("registra somente os fatos fornecidos para o III ECIF", () => {
    const ecif = FIELD_RECORDS.find((record) => record.id === "ecif-cbmpb-patos");

    expect(ecif).toBeDefined();
    expect(ecif?.location).toBe("Patos, Paraíba");
    expect(ecif?.facts).toEqual([
      { value: "20", label: "bombeiros militares participantes" },
      { value: "< 7%", label: "umidade registrada no cenário" },
      { value: "> 35 °C", label: "temperatura durante a atividade" },
    ]);
    expect(ecif?.media.youtubeId).toBe("SmSEZIfDxSU");
  });

  it("registra o segundo vídeo com o identificador público informado", () => {
    const agricultural = FIELD_RECORDS.find((record) => record.id === "barreira-agricola");

    expect(agricultural?.media.status).toBe("available");
    expect(agricultural?.media.youtubeId).toBe("VpBuNGBXZSs");
  });

  it("não contém as métricas simuladas da versão anterior", () => {
    const content = JSON.stringify(FIELD_RECORDS).toLowerCase();

    expect(content).not.toContain("3420");
    expect(content).not.toContain("1870000");
    expect(content).not.toContain("1280 ha");
    expect(content).not.toContain("-61%");
    expect(content).not.toContain("-63%");
  });
});
