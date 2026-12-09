import { describe, expect, it } from "vitest";
import {
  getLocalizedPath,
  getLocaleFromPathname,
  getRouteId,
  PUBLIC_ROUTES,
  SUPPORTED_LOCALES,
} from "./locales";

describe("locales", () => {
  it("mantém o conjunto fechado de idiomas", () => {
    expect(SUPPORTED_LOCALES).toEqual(["pt-BR", "en", "es-ES"]);
    expect(getLocaleFromPathname("/en/quem-somos")).toBe("en");
    expect(getLocaleFromPathname("/es/quem-somos")).toBe("es-ES");
    expect(getLocaleFromPathname("/quem-somos")).toBe("pt-BR");
  });

  it("garante caminhos equivalentes para todas as rotas públicas", () => {
    for (const route of PUBLIC_ROUTES) {
      for (const locale of SUPPORTED_LOCALES) {
        expect(route.paths[locale]).toMatch(/^\//);
      }
    }
    expect(getLocalizedPath("/quem-somos", "en")).toBe("/en/quem-somos");
    expect(getLocalizedPath("/en/quem-somos", "es-ES")).toBe("/es/quem-somos");
    expect(getRouteId("/es/noticias/noticia-missao-espanha")).toBe("news");
  });
});
