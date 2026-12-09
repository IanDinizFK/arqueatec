import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import {
  queimadasQueryKeys,
  useQueimadasFocos,
  useQueimadasPainel,
  useQueimadasEstados,
  useQueimadasMunicipios,
} from "./useQueimadasQueries";
import type { JanelaDias, PainelQueimadasResponse, TerritoriosQueimadasResponse } from "../model/queimadas";
import * as api from "../api/queimadas-api";

vi.mock("../api/queimadas-api", () => ({
  obterPainel: vi.fn(),
  listarEstados: vi.fn(),
  listarMunicipiosDeEstado: vi.fn(),
  consultarFocos: vi.fn(),
}));

describe("useQueimadasQueries", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });
    vi.clearAllMocks();
  });

  const createWrapper = () => {
    return ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };

  it("deve gerar queryKeys consistentes incluindo todo o recorte", () => {
    expect(queimadasQueryKeys.painel("BRASIL", undefined, 30)).toEqual([
      "queimadas",
      "painel",
      "BRASIL",
      "BR",
      30,
    ]);
    expect(queimadasQueryKeys.painel("ESTADO", "51", 90)).toEqual([
      "queimadas",
      "painel",
      "ESTADO",
      "51",
      90,
    ]);
    expect(queimadasQueryKeys.estados(90 as JanelaDias)).toEqual(["queimadas", "estados", 90]);
    expect(queimadasQueryKeys.municipios("51", 30)).toEqual([
      "queimadas",
      "municipios",
      "51",
      30,
    ]);
    expect(queimadasQueryKeys.painel("BRASIL", undefined, 30, "2026-08-01", "2026-08-31")).toEqual([
      "queimadas", "painel", "BRASIL", "BR", 30, "2026-08-01", "2026-08-31",
    ]);
  });

  it("deve executar useQueimadasPainel passando signal para a API", async () => {
    const mockPainel = {
      territorio: { tipo: "BRASIL" as const, id: "BR", nome: "Brasil" },
      janela: { dias: 30, inicio: "2026-08-11", fim: "2026-09-10" },
      atualizacao: { data: "2026-09-10", desatualizado: false },
      focos: { total: 100, mediaDiaria: 3.33, variacaoPercentual: 10 },
      mediasAmbientais: {
        riscoFogo: { valor: 0.8, unidade: "0-1", amostras: 100 },
        frp: { valor: 45.2, unidade: "MW", amostras: 100 },
        precipitacao: { valor: 1.2, unidade: "mm", amostras: 100 },
        diasSemChuva: { valor: 14, unidade: "dias", amostras: 100 },
      },
      areaQueimada: {
        hectares: 5400,
        inicio: "2026-08-01",
        fim: "2026-08-31",
        fonte: "MapBiomas Fogo",
      },
      serieDiaria: [],
      rankingMunicipios: [],
      metodologia: {
        sateliteReferencia: "AQUA_M-T",
        areaQueimadaMetodologia: "MapBiomas",
        atribuicao: "INPE",
      },
    };
    vi.mocked(api.obterPainel).mockResolvedValueOnce(mockPainel as unknown as PainelQueimadasResponse);

    const { result } = renderHook(() => useQueimadasPainel("BRASIL", undefined, 30), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual(mockPainel);
    expect(api.obterPainel).toHaveBeenCalledWith(
      "BRASIL",
      undefined,
      30,
      expect.any(AbortSignal)
    );
  });

  it("deve executar useQueimadasEstados chamando listarEstados", async () => {
    const mockEstados = {
      janela: { inicio: "2026-08-11", fim: "2026-09-10" },
      itens: [{ id: "51", nome: "Mato Grosso", focos: 50 }],
      atualizacao: { data: "2026-09-10", desatualizado: false },
    };
    vi.mocked(api.listarEstados).mockResolvedValueOnce(mockEstados as unknown as TerritoriosQueimadasResponse);

    const { result } = renderHook(() => useQueimadasEstados(30), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(mockEstados);
    expect(api.listarEstados).toHaveBeenCalledWith(30, expect.any(AbortSignal));
  });

  it("não deve chamar listarMunicipiosDeEstado quando estadoId não for fornecido", async () => {
    const { result } = renderHook(() => useQueimadasMunicipios(undefined, 30), {
      wrapper: createWrapper(),
    });

    expect(result.current.fetchStatus).toBe("idle");
    expect(api.listarMunicipiosDeEstado).not.toHaveBeenCalled();
  });

  it("reutiliza tiles já carregados ao sair e retornar para uma região", async () => {
    vi.mocked(api.consultarFocos).mockImplementation(async (params) => ({
      type: "FeatureCollection",
      totalFocos: 1,
      agrupado: false,
      features: [{
        type: "Feature",
        geometry: { type: "Point", coordinates: [-36.5, -7.1] },
        properties: {
          tipo: "PONTO",
          idOrigem: params?.bbox,
          quantidade: 1,
        },
      }],
    }));

    const { result, rerender } = renderHook(
      ({ bbox }) => useQueimadasFocos({
        estadoId: "25",
        janelaDias: 30,
        zoom: 7,
        bbox,
      }),
      {
        wrapper: createWrapper(),
        initialProps: { bbox: "-38.20,-8.00,-35.20,-6.10" },
      }
    );

    await waitFor(() => expect(result.current.isFetching).toBe(false));
    const chamadasIniciais = vi.mocked(api.consultarFocos).mock.calls.length;
    expect(chamadasIniciais).toBeGreaterThan(0);
    expect(chamadasIniciais).toBeLessThanOrEqual(8);

    rerender({ bbox: "-44.90,-23.40,-40.90,-20.80" });
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    const chamadasAposMover = vi.mocked(api.consultarFocos).mock.calls.length;
    expect(chamadasAposMover).toBeGreaterThan(chamadasIniciais);

    rerender({ bbox: "-38.20,-8.00,-35.20,-6.10" });
    await waitFor(() => expect(result.current.isFetching).toBe(false));

    expect(api.consultarFocos).toHaveBeenCalledTimes(chamadasAposMover);
    expect(result.current.data?.features.length).toBeGreaterThan(0);
  });
});
