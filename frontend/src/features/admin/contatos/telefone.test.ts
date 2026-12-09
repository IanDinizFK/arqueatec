import { describe, expect, it } from "vitest";
import { linkWhatsApp, normalizarTelefoneBr } from "./telefone";

describe("normalizarTelefoneBr", () => {
  it.each([
    ["(83) 99876-5432", "5583998765432"],
    ["83998765432", "5583998765432"],
    ["+55 83 99876-5432", "5583998765432"],
    ["55 83 99876 5432", "5583998765432"],
    ["083 99876-5432", "5583998765432"],
    ["(83) 3222-1100", "558332221100"],
    ["+55 (83) 3222-1100", "558332221100"],
    ["(55) 99123-4567", "5555991234567"],
    ["(55) 3222-1100", "555532221100"],
  ])("normaliza %s", (entrada, esperado) => {
    expect(normalizarTelefoneBr(entrada)).toBe(esperado);
  });

  it.each([
    [null],
    [undefined],
    [""],
    ["abc"],
    ["99876-5432"],
    ["(83) 8876-54321"],
    ["(00) 99876-5432"],
    ["(83) 89876-5432"],
    ["+1 415 555 2671"],
    ["(83) 1222-1100"],
  ])("rejeita %s", (entrada) => {
    expect(normalizarTelefoneBr(entrada)).toBeNull();
  });
});

describe("linkWhatsApp", () => {
  it("monta o link wa.me ou devolve null", () => {
    expect(linkWhatsApp("(83) 99876-5432")).toBe("https://wa.me/5583998765432");
    expect(linkWhatsApp("123")).toBeNull();
  });
});
