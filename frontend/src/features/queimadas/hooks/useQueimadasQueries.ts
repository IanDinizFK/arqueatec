import { useEffect, useMemo } from "react";
import { useQueries, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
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
import { calcularTilesDoViewport, type MapDataTile } from "../utils/mapTiles";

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

const MAX_TILES_EM_CACHE_POR_ESCOPO = 32;
const MAX_TILES_EM_CACHE_GLOBAL = 64;

function isFocosGeoJsonResponse(value: unknown): value is FocosGeoJsonResponse {
  return Boolean(
    value &&
    typeof value === "object" &&
    "features" in value &&
    Array.isArray(value.features)
  );
}

function combinarFocosEmCache(
  queryClient: QueryClient,
  scopeKey: readonly unknown[],
  activeTileKeys: ReadonlySet<string>,
  enabled: boolean
): FocosGeoJsonResponse | undefined {
  if (!enabled) return undefined;

  const cachedTiles = queryClient
    .getQueryCache()
    .findAll({ queryKey: scopeKey })
    .filter((query) => isFocosGeoJsonResponse(query.state.data))
    .sort((left, right) => {
      const leftActive = activeTileKeys.has(left.queryKey.join(":")) ? 1 : 0;
      const rightActive = activeTileKeys.has(right.queryKey.join(":")) ? 1 : 0;
      return rightActive - leftActive || right.state.dataUpdatedAt - left.state.dataUpdatedAt;
    })
    .slice(0, MAX_TILES_EM_CACHE_POR_ESCOPO);

  if (cachedTiles.length === 0) return undefined;

  const featuresByKey = new Map<string, FocosGeoJsonResponse["features"][number]>();
  let agrupado = false;

  for (const query of cachedTiles) {
    const tileData = query.state.data;
    if (!isFocosGeoJsonResponse(tileData)) continue;
    agrupado ||= tileData.agrupado;
    for (const feature of tileData.features) {
      const [longitude, latitude] = feature.geometry.coordinates;
      const isAgrupamento = feature.properties.tipo === "AGRUPAMENTO";
      const featureKey = feature.properties.id != null
        ? `p:${feature.properties.id}`
        : feature.properties.idOrigem
          ? `o:${feature.properties.idOrigem}`
          : `g:${longitude.toFixed(6)}:${latitude.toFixed(6)}`;

      const existente = featuresByKey.get(featureKey);
      if (isAgrupamento && existente) {
        featuresByKey.set(featureKey, {
          ...feature,
          properties: {
            ...feature.properties,
            quantidade: (existente.properties.quantidade ?? 0) + (feature.properties.quantidade ?? 0),
          },
        });
        continue;
      }
      featuresByKey.set(featureKey, feature);
    }
  }

  const features = [...featuresByKey.values()];
  const totalFocos = features.reduce(
    (total, feature) => total + (feature.properties.quantidade ?? 1),
    0
  );

  return { type: "FeatureCollection", totalFocos, agrupado, features };
}

/**
 * Fábrica centralizada de query keys para TanStack Query.
 * Permite invalidação seletiva e cancelamento automático de requisições obsoletas.
 */
export const queimadasQueryKeys = {
  all: ["queimadas"] as const,
  painel: (tipo: TipoTerritorio, territorioId: string | undefined, janelaDias: JanelaDias = 30,
    dataInicio?: string, dataFim?: string) =>
    [...queimadasQueryKeys.all, "painel", tipo, territorioId ?? "BR", janelaDias,
      ...(dataInicio && dataFim ? [dataInicio, dataFim] : [])] as const,
  estados: (janelaDias: JanelaDias = 30, dataInicio?: string, dataFim?: string) =>
    [...queimadasQueryKeys.all, "estados", janelaDias,
      ...(dataInicio && dataFim ? [dataInicio, dataFim] : [])] as const,
  municipios: (estadoId: string, janelaDias: JanelaDias = 30, dataInicio?: string, dataFim?: string) =>
    [...queimadasQueryKeys.all, "municipios", estadoId, janelaDias,
      ...(dataInicio && dataFim ? [dataInicio, dataFim] : [])] as const,
  focos: (params: ConsultaFocosParams) =>
    [
      ...queimadasQueryKeys.all,
      "focos",
      params.estadoId ?? "BR",
      params.janelaDias ?? 30,
      ...(params.dataInicio && params.dataFim ? [params.dataInicio, params.dataFim] : []),
      params.zoom ?? 7,
      params.bbox ?? "ALL",
    ] as const,
  focosTilesScope: (params: ConsultaFocosParams) =>
    [
      ...queimadasQueryKeys.all,
      "focos-tiles",
      params.estadoId ?? "BR",
      params.janelaDias ?? 30,
      ...(params.dataInicio && params.dataFim ? [params.dataInicio, params.dataFim] : []),
      params.zoom ?? 7,
    ] as const,
  focosTile: (params: ConsultaFocosParams, tile: MapDataTile) =>
    [...queimadasQueryKeys.focosTilesScope(params), tile.z, tile.x, tile.y] as const,
};

/**
 * Hook para consulta analítica consolidada do painel (indicadores, séries temporais, ranking).
 */
export function useQueimadasPainel(
  tipo: TipoTerritorio,
  territorioId?: string,
  janelaDias: JanelaDias = 30,
  dataInicio?: string,
  dataFim?: string
) {
  return useQuery<PainelQueimadasResponse, Error>({
    ...consultaSempreAtual,
    queryKey: queimadasQueryKeys.painel(tipo, territorioId, janelaDias, dataInicio, dataFim),
    queryFn: ({ signal }) => dataInicio && dataFim
      ? obterPainel(tipo, territorioId, janelaDias, signal, dataInicio, dataFim)
      : obterPainel(tipo, territorioId, janelaDias, signal),
  });
}

/**
 * Hook para listagem de agregados territoriais de todos os estados (mapa nacional).
 */
export function useQueimadasEstados(janelaDias: JanelaDias = 30, dataInicio?: string, dataFim?: string) {
  return useQuery<TerritoriosQueimadasResponse, Error>({
    ...consultaSempreAtual,
    queryKey: queimadasQueryKeys.estados(janelaDias, dataInicio, dataFim),
    queryFn: ({ signal }) => dataInicio && dataFim
      ? listarEstados(janelaDias, signal, dataInicio, dataFim)
      : listarEstados(janelaDias, signal),
  });
}

/**
 * Hook para listagem de agregados dos municípios de um estado selecionado (mapa estadual).
 */
export function useQueimadasMunicipios(estadoId?: string, janelaDias: JanelaDias = 30,
  dataInicio?: string, dataFim?: string) {
  return useQuery<TerritoriosQueimadasResponse, Error>({
    ...consultaSempreAtual,
    queryKey: queimadasQueryKeys.municipios(estadoId || "", janelaDias, dataInicio, dataFim),
    queryFn: ({ signal }) => dataInicio && dataFim
      ? listarMunicipiosDeEstado(estadoId!, janelaDias, signal, dataInicio, dataFim)
      : listarMunicipiosDeEstado(estadoId!, janelaDias, signal),
    enabled: Boolean(estadoId && estadoId.trim() !== ""),
  });
}

/**
 * Hook para consulta de focos GeoJSON em tiles canônicos. Tiles visitados são
 * mantidos durante a sessão e combinados, evitando novas chamadas quando o
 * usuário retorna a uma região já carregada no mesmo recorte e zoom.
 */
export function useQueimadasFocos(params: ConsultaFocosParams, enabled: boolean = true) {
  const queryClient = useQueryClient();
  const estadoId = params.estadoId;
  const janelaDias = params.janelaDias;
  const dataInicio = params.dataInicio;
  const dataFim = params.dataFim;
  const zoom = params.zoom ?? 7;
  const bbox = params.bbox ?? "";
  const tiles = useMemo(
    () => calcularTilesDoViewport(bbox, zoom),
    [bbox, zoom]
  );
  const scopeKey = useMemo(
    () => queimadasQueryKeys.focosTilesScope({ estadoId, janelaDias, dataInicio, dataFim, zoom }),
    [estadoId, janelaDias, dataInicio, dataFim, zoom]
  );

  const queries = useQueries({
    queries: tiles.map((tile) => ({
      queryKey: queimadasQueryKeys.focosTile({ estadoId, janelaDias, dataInicio, dataFim, zoom }, tile),
      queryFn: ({ signal }: { signal: AbortSignal }) => consultarFocos(
        {
          estadoId,
          janelaDias,
          ...(dataInicio && dataFim ? { dataInicio, dataFim } : {}),
          zoom,
          bbox: tile.bbox,
        },
        signal
      ),
      staleTime: 1000 * 60 * 60 * 24,
      gcTime: 1000 * 60 * 60,
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      enabled: enabled && tiles.length > 0,
    })),
  });

  const activeTileKeys = useMemo(
    () => new Set(tiles.map((tile) => queimadasQueryKeys.focosTile(
      { estadoId, janelaDias, dataInicio, dataFim, zoom },
      tile
    ).join(":"))),
    [estadoId, janelaDias, dataInicio, dataFim, zoom, tiles]
  );
  const dataVersion = queries.map((query) => query.dataUpdatedAt).join(":");

  useEffect(() => {
    const cachedQueries = queryClient
      .getQueryCache()
      .findAll({ queryKey: scopeKey })
      .filter((query) => !activeTileKeys.has(query.queryKey.join(":")))
      .sort((left, right) => right.state.dataUpdatedAt - left.state.dataUpdatedAt);

    const excesso = Math.max(
      0,
      cachedQueries.length + activeTileKeys.size - MAX_TILES_EM_CACHE_POR_ESCOPO
    );
    if (excesso > 0) {
      cachedQueries.slice(-excesso).forEach((query) => {
        queryClient.removeQueries({ queryKey: query.queryKey, exact: true });
      });
    }

    const cachedQueriesGlobais = queryClient
      .getQueryCache()
      .findAll({ queryKey: [...queimadasQueryKeys.all, "focos-tiles"] })
      .filter((query) => !activeTileKeys.has(query.queryKey.join(":")))
      .sort((left, right) => right.state.dataUpdatedAt - left.state.dataUpdatedAt);
    const excessoGlobal = Math.max(
      0,
      cachedQueriesGlobais.length + activeTileKeys.size - MAX_TILES_EM_CACHE_GLOBAL
    );
    if (excessoGlobal > 0) {
      cachedQueriesGlobais.slice(-excessoGlobal).forEach((query) => {
        queryClient.removeQueries({ queryKey: query.queryKey, exact: true });
      });
    }
  }, [activeTileKeys, dataVersion, queryClient, scopeKey]);

  const data = combinarFocosEmCache(queryClient, scopeKey, activeTileKeys, enabled);

  const refetch = () => Promise.all(queries.map((query) => query.refetch()));
  const firstError = queries.find((query) => query.error)?.error;

  return {
    data,
    isLoading: enabled && queries.some((query) => query.isLoading),
    isFetching: enabled && queries.some((query) => query.isFetching),
    isError: queries.some((query) => query.isError),
    error: firstError instanceof Error ? firstError : null,
    refetch,
  };
}

/**
 * Hook composto que gerencia o carregamento concorrente de painel e dados territoriais.
 */
export function useQueimadasDashboard(
  filters: QueimadasFiltersState,
  tipoTerritorio: TipoTerritorio,
  territorioId?: string
) {
  const painelQuery = useQueimadasPainel(tipoTerritorio, territorioId, filters.janelaDias,
    filters.dataInicio, filters.dataFim);
  const estadosQuery = useQueimadasEstados(filters.janelaDias, filters.dataInicio, filters.dataFim);
  const municipiosQuery = useQueimadasMunicipios(filters.estadoId, filters.janelaDias,
    filters.dataInicio, filters.dataFim);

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
