import { describe, expect, it } from "vitest";
import { escreverFiltros, lerFiltros, lerPagina, periodoInvertido, temFiltroAtivo } from "./tipos";

describe("filtros na URL", () => {
  it("lê filtros válidos e ignora valores desconhecidos", () => {
    const params = new URLSearchParams(
      "status=RECEBIDA&email=FALHA&motivo=COMPRA&perfil=XPTO&de=2026-11-01&ate=31-12-2026",
    );
    expect(lerFiltros(params)).toEqual({
      status: "RECEBIDA",
      emailStatus: "FALHA",
      motivo: "COMPRA",
      perfil: undefined,
      de: "2026-11-01",
      ate: undefined,
    });
  });

  it("serializa só os filtros preenchidos, com página 1-based apenas após a primeira", () => {
    expect(escreverFiltros({ status: "CONCLUIDA", de: "2026-11-01" }).toString()).toBe(
      "status=CONCLUIDA&de=2026-11-01",
    );
    expect(escreverFiltros({}, 2).toString()).toBe("pagina=3");
    expect(escreverFiltros({}).toString()).toBe("");
  });

  it("lê a página com fallback seguro", () => {
    expect(lerPagina(new URLSearchParams("pagina=4"))).toBe(3);
    expect(lerPagina(new URLSearchParams("pagina=0"))).toBe(0);
    expect(lerPagina(new URLSearchParams("pagina=abc"))).toBe(0);
    expect(lerPagina(new URLSearchParams())).toBe(0);
  });

  it("detecta filtros ativos e período invertido", () => {
    expect(temFiltroAtivo({})).toBe(false);
    expect(temFiltroAtivo({ motivo: "COMPRA" })).toBe(true);
    expect(periodoInvertido({ de: "2026-11-10", ate: "2026-11-01" })).toBe(true);
    expect(periodoInvertido({ de: "2026-11-01", ate: "2026-11-01" })).toBe(false);
  });
});
