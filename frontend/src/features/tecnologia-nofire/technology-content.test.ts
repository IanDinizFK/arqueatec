import { describe, it, expect } from "vitest";
import { TECHNOLOGY_CONTENT } from "./technology-content";

describe("technology-content catalog", () => {
  it("deve conter introdução com eyebrow, título e descrição válidos", () => {
    expect(TECHNOLOGY_CONTENT.intro.title).toBeDefined();
    expect(TECHNOLOGY_CONTENT.intro.title.length).toBeGreaterThan(10);
    expect(TECHNOLOGY_CONTENT.intro.description).toBeDefined();
  });

  it("deve garantir que todos os itens de benefícios tenham aprovação editorial e categoria 'benefit'", () => {
    expect(TECHNOLOGY_CONTENT.benefits.length).toBeGreaterThan(0);
    for (const item of TECHNOLOGY_CONTENT.benefits) {
      expect(item.category).toBe("benefit");
      expect(item.approvalState).toBe("approved");
      expect(item.title).toBeTruthy();
      expect(item.description).toBeTruthy();
    }
  });

  it("deve garantir que todos os itens de aplicações tenham aprovação editorial e categoria 'application'", () => {
    expect(TECHNOLOGY_CONTENT.applications.length).toBeGreaterThan(0);
    for (const item of TECHNOLOGY_CONTENT.applications) {
      expect(item.category).toBe("application");
      expect(item.approvalState).toBe("approved");
      expect(item.title).toBeTruthy();
      expect(item.description).toBeTruthy();
    }
  });

  it("deve garantir que todas as etapas de funcionamento tenham aprovação editorial e categoria 'howItWorks'", () => {
    expect(TECHNOLOGY_CONTENT.howItWorks.length).toBeGreaterThan(0);
    for (const item of TECHNOLOGY_CONTENT.howItWorks) {
      expect(item.category).toBe("howItWorks");
      expect(item.approvalState).toBe("approved");
      expect(item.title).toBeTruthy();
      expect(item.description).toBeTruthy();
    }
  });

  it("deve possuir IDs únicos para todos os itens em todas as categorias", () => {
    const allItems = [
      ...TECHNOLOGY_CONTENT.benefits,
      ...TECHNOLOGY_CONTENT.applications,
      ...TECHNOLOGY_CONTENT.howItWorks,
    ];

    const ids = allItems.map((item) => item.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  it("não deve conter números fictícios ou certificações simuladas nos textos", () => {
    const allText = JSON.stringify(TECHNOLOGY_CONTENT).toLowerCase();
    expect(allText).not.toContain("99.9%");
    expect(allText).not.toContain("100% comprovado");
    expect(allText).not.toContain("certificado iso");
  });

  it("não deve manter o campo de detalhe técnico removido do conteúdo", () => {
    expect(JSON.stringify(TECHNOLOGY_CONTENT)).not.toContain("technicalDetail");
  });
});
