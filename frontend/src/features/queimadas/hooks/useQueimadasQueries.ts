import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  consultarFocos,
  listarEstados,
  listarMunicipiosDeEstado,
  obterPainel,
  type ConsultaFocosParams,
} from "../api/queimadas-api";
import type {
  FocosGeoJsonResponse,
  JanelaDias,
  PainelQueimadasResponse,
  QueimadasFiltersState,
  TerritoriosQueimadasResponse,
  TipoTerritorio,
} from "../model/queimadas";

/**
 * O cache durável desta feature pertence ao backend e é invalidado a cada nova
 * publicação. Manter fotografias locais por janela pode quebrar a monotonicidade
 * dos totais enquanto o histórico está sendo recomposto.
 */
const consultaSempreAtual = {
  staleTime: 0,
  gcTime: 0,
  refetchOnMount: "always" as const,
};

/**
 * Fábrica centralizada de query keys para TanStack Query.
 * Permite invalidação seletiva e cancelamento automático de requisições obsoletas.
 */
export const queimadasQueryKeys = {
  all: ["queimadas"] as const,
  painel: (tipo: TipoTerritorio, territorioId?: string, janelaDias: JanelaDias = 30) =>
    [...queimadasQueryKeys.all, "painel", tipo, territorioId ?? "BR", janelaDias] as const,
  estados: (janelaDias: JanelaDias = 30) =>
    [...queimadasQueryKeys.all, "estados", janelaDias] as const,
  municipios: (estadoId: string, janelaDias: JanelaDias = 30) =>
    [...queimadasQueryKeys.all, "municipios", estadoId, janelaDias] as const,
  focos: (params: ConsultaFocosParams) =>
    [
      ...queimadasQueryKeys.all,
      "focos",
      params.estadoId ?? "BR",
      params.janelaDias ?? 30,
      params.zoom ?? 7,
      params.bbox ?? "ALL",
    ] as const,
};

/**
 * Hook para consulta analítica consolidada do painel (indicadores, séries temporais, ranking).
 */
export function useQueimadasPainel(
  tipo: TipoTerritorio,
  territorioId?: string,
  janelaDias: JanelaDias = 30
) {
  return useQuery<PainelQueimadasResponse, Error>({
    ...consultaSempreAtual,
    queryKey: queimadasQueryKeys.painel(tipo, territorioId, janelaDias),
    queryFn: ({ signal }) => obterPainel(tipo, territorioId, janelaDias, signal),
  });
}

/**
 * Hook para listagem de agregados territoriais de todos os estados (mapa nacional).
 */
export function useQueimadasEstados(janelaDias: JanelaDias = 30) {
  return useQuery<TerritoriosQueimadasResponse, Error>({
    ...consultaSempreAtual,
    queryKey: queimadasQueryKeys.estados(janelaDias),
    queryFn: ({ signal }) => listarEstados(janelaDias, signal),
  });
}

/**
 * Hook para listagem de agregados dos municípios de um estado selecionado (mapa estadual).
 */
export function useQueimadasMunicipios(estadoId?: string, janelaDias: JanelaDias = 30) {
  return useQuery<TerritoriosQueimadasResponse, Error>({
    ...consultaSempreAtual,
    queryKey: queimadasQueryKeys.municipios(estadoId || "", janelaDias),
    queryFn: ({ signal }) => listarMunicipiosDeEstado(estadoId!, janelaDias, signal),
    enabled: Boolean(estadoId && estadoId.trim() !== ""),
  });
}

/**
 * Hook para consulta de focos GeoJSON com agrupamento no mapa.
 * Mantém dados anteriores visíveis durante transição de zoom (keepPreviousData)
 * evitando que o mapa esvazie enquanto novas coordenadas são baixadas.
 */
export function useQueimadasFocos(params: ConsultaFocosParams, enabled: boolean = true) {
  return useQuery<FocosGeoJsonResponse, Error>({
    queryKey: queimadasQueryKeys.focos(params),
    queryFn: ({ signal }) => consultarFocos(params, signal),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
    refetchOnMount: false,
    enabled,
  });
}

/**
 * Hook composto que gerencia o carregamento concorrente de painel e dados territoriais.
 */
export function useQueimadasDashboard(
  filters: QueimadasFiltersState,
  tipoTerritorio: TipoTerritorio,
  territorioId?: string
) {
  const painelQuery = useQueimadasPainel(tipoTerritorio, territorioId, filters.janelaDias);
  const estadosQuery = useQueimadasEstados(filters.janelaDias);
  const municipiosQuery = useQueimadasMunicipios(filters.estadoId, filters.janelaDias);

  const isLoading =
    painelQuery.isLoading ||
    estadosQuery.isLoading ||
    (Boolean(filters.estadoId) && municipiosQuery.isLoading);

  const isFetching =
    painelQuery.isFetching ||
    estadosQuery.isFetching ||
    (Boolean(filters.estadoId) && municipiosQuery.isFetching);

  const error = painelQuery.error || estadosQuery.error || municipiosQuery.error;
  const isError = Boolean(error);

  const dataAtualizacao = painelQuery.data?.atualizacao;
  const isDesatualizado = Boolean(dataAtualizacao?.desatualizado);

  return {
    painelQuery,
    estadosQuery,
    municipiosQuery,
    isLoading,
    isFetching,
    isError,
    error,
    dataAtualizacao,
    isDesatualizado,
  };
}
