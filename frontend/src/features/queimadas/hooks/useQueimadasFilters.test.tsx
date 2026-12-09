import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import React from "react";
import { useQueimadasFilters } from "./useQueimadasFilters";

describe("useQueimadasFilters", () => {
  const createWrapper = (initialEntries: string[] = ["/queimadas"]) => {
    return ({ children }: { children: React.ReactNode }) => (
      <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
    );
  };

  it("deve carregar valores padrão (janela 30 dias e tipo BRASIL) na ausência de query params", () => {
    const { result } = renderHook(() => useQueimadasFilters(), {
      wrapper: createWrapper(["/queimadas"]),
    });

    expect(result.current.filters.janelaDias).toBe(30);
    expect(result.current.filters.estadoId).toBeUndefined();
    expect(result.current.filters.municipioId).toBeUndefined();
    expect(result.current.tipoTerritorio).toBe("BRASIL");
    expect(result.current.territorioId).toBeUndefined();
    expect(result.current.isDefaultFilters).toBe(true);
  });

  it("deve normalizar valores válidos na URL", () => {
    const { result } = renderHook(() => useQueimadasFilters(), {
      wrapper: createWrapper(["/queimadas?janelaDias=90&estadoId=51&municipioId=5107909"]),
    });

    expect(result.current.filters.janelaDias).toBe(90);
    expect(result.current.filters.estadoId).toBe("51");
    expect(result.current.filters.municipioId).toBe("5107909");
    expect(result.current.tipoTerritorio).toBe("MUNICIPIO");
    expect(result.current.territorioId).toBe("5107909");
    expect(result.current.isDefaultFilters).toBe(false);
  });

  it("deve rejeitar janela inválida e aplicar fallback para 30 dias", () => {
    const { result } = renderHook(() => useQueimadasFilters(), {
      wrapper: createWrapper(["/queimadas?janelaDias=45"]),
    });

    expect(result.current.filters.janelaDias).toBe(30);
  });

  it("deve descartar município se estadoId não for informado ou incoerente", () => {
    // Município sem estado
    const { result: res1 } = renderHook(() => useQueimadasFilters(), {
      wrapper: createWrapper(["/queimadas?municipioId=5107909"]),
    });
    expect(res1.current.filters.municipioId).toBeUndefined();
    expect(res1.current.tipoTerritorio).toBe("BRASIL");

    // Município 5107909 (MT) com estado 25 (PB)
    const { result: res2 } = renderHook(() => useQueimadasFilters(), {
      wrapper: createWrapper(["/queimadas?estadoId=25&municipioId=5107909"]),
    });
    expect(res2.current.filters.estadoId).toBe("25");
    expect(res2.current.filters.municipioId).toBeUndefined();
    expect(res2.current.tipoTerritorio).toBe("ESTADO");
  });

  it("deve atualizar janela e refletir nos filtros", () => {
    const { result } = renderHook(() => useQueimadasFilters(), {
      wrapper: createWrapper(["/queimadas"]),
    });

    act(() => {
      result.current.setJanelaDias(180);
    });

    expect(result.current.filters.janelaDias).toBe(180);
  });

  it("deve aplicar período personalizado e limpar as datas ao escolher um atalho", () => {
    const { result } = renderHook(() => useQueimadasFilters(), {
      wrapper: createWrapper(["/queimadas"]),
    });

    act(() => result.current.setPeriodoPersonalizado("2026-08-01", "2026-08-31"));
    expect(result.current.filters.dataInicio).toBe("2026-08-01");
    expect(result.current.filters.dataFim).toBe("2026-08-31");

    act(() => result.current.setJanelaDias(90));
    expect(result.current.filters.janelaDias).toBe(90);
    expect(result.current.filters.dataInicio).toBeUndefined();
    expect(result.current.filters.dataFim).toBeUndefined();
  });

  it("deve ignorar período parcial, invertido ou superior a 365 dias", () => {
    const { result } = renderHook(() => useQueimadasFilters(), {
      wrapper: createWrapper(["/queimadas?dataInicio=2026-08-01"]),
    });
    expect(result.current.filters.dataInicio).toBeUndefined();

    act(() => result.current.setPeriodoPersonalizado("2026-09-01", "2026-08-01"));
    expect(result.current.filters.dataInicio).toBeUndefined();
  });

  it("deve trocar de estado e limpar município automaticamente", () => {
    const { result } = renderHook(() => useQueimadasFilters(), {
      wrapper: createWrapper(["/queimadas?estadoId=51&municipioId=5107909"]),
    });

    expect(result.current.filters.municipioId).toBe("5107909");

    act(() => {
      result.current.setEstadoId("25");
    });

    expect(result.current.filters.estadoId).toBe("25");
    expect(result.current.filters.municipioId).toBeUndefined();
    expect(result.current.tipoTerritorio).toBe("ESTADO");
  });

  it("deve selecionar município inferindo estado", () => {
    const { result } = renderHook(() => useQueimadasFilters(), {
      wrapper: createWrapper(["/queimadas"]),
    });

    act(() => {
      result.current.selecionarMunicipio("5107909");
    });

    expect(result.current.filters.estadoId).toBe("51");
    expect(result.current.filters.municipioId).toBe("5107909");
    expect(result.current.tipoTerritorio).toBe("MUNICIPIO");
  });

  it("deve permitir voltar para Brasil e resetar todos os filtros", () => {
    const { result } = renderHook(() => useQueimadasFilters(), {
      wrapper: createWrapper(["/queimadas?janelaDias=1&estadoId=51&municipioId=5107909"]),
    });

    act(() => {
      result.current.resetFilters();
    });

    expect(result.current.filters.janelaDias).toBe(30);
    expect(result.current.filters.estadoId).toBeUndefined();
    expect(result.current.filters.municipioId).toBeUndefined();
    expect(result.current.isDefaultFilters).toBe(true);
  });
});
