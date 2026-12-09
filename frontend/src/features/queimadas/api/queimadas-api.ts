import { apiClient, getBaseApiUrl } from "../../../lib/api";
import type {
  FocosGeoJsonResponse,
  JanelaDias,
  PainelQueimadasResponse,
  TerritoriosQueimadasResponse,
  TipoTerritorio,
} from "../model/queimadas";

const LIMITE_MAXIMO_FEATURES_GEOJSON = 2000;

export interface ConsultaFocosParams {
  readonly estadoId?: string;
  readonly janelaDias?: JanelaDias;
  readonly zoom?: number;
  readonly bbox?: string;
  readonly dataInicio?: string;
  readonly dataFim?: string;
}

/**
 * Consulta a síntese analítica consolidada do painel de queimadas.
 */
export async function obterPainel(
  tipo: TipoTerritorio = "BRASIL",
  territorioId?: string,
  janelaDias: JanelaDias = 30,
  signal?: AbortSignal,
  dataInicio?: string,
  dataFim?: string
): Promise<PainelQueimadasResponse> {
  return apiClient<PainelQueimadasResponse>("/public/queimadas/painel", {
    params: {
      tipo,
      territorioId: tipo !== "BRASIL" ? territorioId : undefined,
      janelaDias,
      dataInicio,
      dataFim,
    },
    signal,
    cache: "no-store",
  });
}

/**
 * Lista agregados de contagem de focos para todos os 27 estados na janela indicada.
 */
export async function listarEstados(
  janelaDias: JanelaDias = 30,
  signal?: AbortSignal,
  dataInicio?: string,
  dataFim?: string
): Promise<TerritoriosQueimadasResponse> {
  return apiClient<TerritoriosQueimadasResponse>("/public/queimadas/territorios/estados", {
    params: { janelaDias, dataInicio, dataFim },
    signal,
    cache: "no-store",
  });
}

/**
 * Lista agregados de contagem de focos para todos os municípios de uma determinada UF.
 */
export async function listarMunicipiosDeEstado(
  estadoId: string,
  janelaDias: JanelaDias = 30,
  signal?: AbortSignal,
  dataInicio?: string,
  dataFim?: string
): Promise<TerritoriosQueimadasResponse> {
  if (!estadoId || estadoId.trim() === "") {
    throw new Error("Código do estado é obrigatório para listar municípios");
  }

  return apiClient<TerritoriosQueimadasResponse>(
    `/public/queimadas/territorios/estados/${encodeURIComponent(estadoId.trim())}/municipios`,
    {
      params: { janelaDias, dataInicio, dataFim },
      signal,
      cache: "no-store",
    }
  );
}

/**
 * Consulta a FeatureCollection GeoJSON de focos individuais ou células de grade agrupadas.
 * Aplica salvaguarda defensiva no cliente garantindo que nunca renderize mais de 2.000 features.
 */
export async function consultarFocos(
  params: ConsultaFocosParams = {},
  signal?: AbortSignal
): Promise<FocosGeoJsonResponse> {
  const response = await apiClient<FocosGeoJsonResponse>("/public/queimadas/focos", {
    params: {
      estadoId: params.estadoId,
      janelaDias: params.janelaDias ?? 30,
      zoom: params.zoom ?? 7,
      bbox: params.bbox,
      dataInicio: params.dataInicio,
      dataFim: params.dataFim,
    },
    signal,
    cache: "no-store",
  });

  if (response.features && response.features.length > LIMITE_MAXIMO_FEATURES_GEOJSON) {
    return {
      ...response,
      agrupado: true,
      features: response.features.slice(0, LIMITE_MAXIMO_FEATURES_GEOJSON),
    };
  }

  return response;
}

/**
 * Monta o endpoint do tile vetorial binário pré-gerado MVT da malha IBGE 2024.
 */
export function obterUrlTileMvt(z: number, x: number, y: number): string {
  const baseUrl = getBaseApiUrl();
  return `${baseUrl}/public/queimadas/geometrias/ibge-2024/${z}/${x}/${y}.mvt`;
}

/**
 * Template de URL para provedores de mapa (MapLibre / react-map-gl).
 */
export function obterTemplateUrlTilesMvt(): string {
  const baseUrl = getBaseApiUrl();
  return `${baseUrl}/public/queimadas/geometrias/ibge-2024/{z}/{x}/{y}.mvt`;
}
