import { describe, it, expect } from "vitest";
import { MAIN_NAVIGATION_ITEMS, CONTACT_INFO } from "./navigation";

describe("MAIN_NAVIGATION_ITEMS", () => {
  it("deve conter exatamente os cinco destinos principais definidos na spec", () => {
    expect(MAIN_NAVIGATION_ITEMS).toHaveLength(5);
  });

  it("deve ter caminhos e rótulos válidos e sem duplicatas", () => {
    const paths = MAIN_NAVIGATION_ITEMS.map((item) => item.path);
    const labels = MAIN_NAVIGATION_ITEMS.map((item) => item.label);

    expect(new Set(paths).size).toBe(5);
    expect(new Set(labels).size).toBe(5);

    for (const item of MAIN_NAVIGATION_ITEMS) {
      expect(item.label.trim().length).toBeGreaterThan(0);
      expect(item.path.startsWith("/")).toBe(true);
      expect(item.path).not.toMatch(/teste|placeholder/i);
    }
  });

  it("deve conter as rotas esperadas pela especificação", () => {
    const paths = MAIN_NAVIGATION_ITEMS.map((item) => item.path);
    expect(paths).toEqual([
      "/home",
      "/quem-somos",
      "/tecnologia-exclusiva",
      "/resultados-em-campo",
      "/fale-com-a-arqueatec",
    ]);
  });

  it("deve conter contatos oficiais válidos", () => {
    expect(CONTACT_INFO.email).toContain("@");
    expect(CONTACT_INFO.instagram).toMatch(/^https:\/\//);
    expect(CONTACT_INFO.linkedin).toMatch(/^https:\/\//);
  });
});
