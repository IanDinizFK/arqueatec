import { describe, expect, it } from "vitest";
import { DARK_TOKENS, LIGHT_TOKENS } from "./palette";
import { ax, tint, toCssVars } from "./tokens";

describe("tokens de tema", () => {
  it("expõe cada token como variável CSS --ax-*", () => {
    expect(ax.text).toBe("var(--ax-text)");
    expect(ax.accentSolid).toBe("var(--ax-accentSolid)");
    expect(Object.keys(ax)).toEqual(Object.keys(LIGHT_TOKENS));
  });

  it("mantém as mesmas chaves nos modos claro e escuro", () => {
    expect(Object.keys(DARK_TOKENS).sort()).toEqual(Object.keys(LIGHT_TOKENS).sort());
  });

  it("gera transparência com color-mix", () => {
    expect(tint(ax.fireSolid, 12)).toBe("color-mix(in srgb, var(--ax-fireSolid) 12%, transparent)");
  });

  it("converte o mapa de tokens em declarações de variáveis CSS", () => {
    const vars = toCssVars(LIGHT_TOKENS);
    expect(vars["--ax-bg"]).toBe(LIGHT_TOKENS.bg);
    expect(Object.keys(vars)).toHaveLength(Object.keys(LIGHT_TOKENS).length);
  });
});
