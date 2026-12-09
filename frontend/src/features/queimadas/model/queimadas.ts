/**
 * Tipos e modelos estritos do contrato público de dados de Queimadas (QueimadasR).
 * Adere às especificações 021 (Backend) e 022 (Frontend), em conformidade com RFC 7946 e RFC 7807.
 */

export type TipoTerritorio = "BRASIL" | "ESTADO" | "MUNICIPIO";

export type JanelaDias = 1 | 30 | 90 | 180 | 365;

export const JANELAS_DIAS_VALIDAS: readonly JanelaDias[] = [1, 30, 90, 180, 365] as const;
export const JANELA_PADRAO_DIAS: JanelaDias = 30;

export interface TerritorioInfo {
  readonly tipo: TipoTerritorio;
  readonly id: string;
  readonly nome: string;
}

export interface JanelaInfo {
  readonly dias: number;
  readonly inicio: string;
  readonly fim: string;
  readonly diasDisponiveis?: number;
  readonly completa?: boolean;
}

export interface AtualizacaoInfo {
  readonly data?: string;
  readonly competencia?: string;
  readonly publicadoEm?: string;
  readonly coletadoEm?: string;
  readonly desatualizado: boolean;
}

export interface FocosResumo {
  readonly total: number;
  readonly mediaDiaria: number;
  readonly variacaoPercentual: number | null;
}

export interface MetricaMedia {
  readonly valor: number | null;
  readonly unidade: string;
  readonly amostras: number;
  readonly motivoIndisponibilidade?: string | null;
}

export interface MediasAmbientais {
  readonly riscoFogo: MetricaMedia;
  readonly frp: MetricaMedia;
  readonly precipitacao: MetricaMedia;
  readonly diasSemChuva: MetricaMedia;
}

export interface AreaQueimadaResumo {
  readonly hectares: number | null;
  readonly inicio: string | null;
  readonly fim: string | null;
  readonly fonte: string;
  readonly motivoIndisponibilidade?: string | null;
}

export interface MetricaSerie {
  readonly valor: number | null;
  readonly amostras: number;
}

export interface PontoSerieDiaria {
  readonly data: string;
  readonly focos: number;
  readonly riscoFogo?: MetricaSerie;
  readonly frp?: MetricaSerie;
  readonly precipitacao?: MetricaSerie;
  readonly diasSemChuva?: MetricaSerie;
}

export interface RankingMunicipioItem {
  readonly id: string;
  readonly nome: string;
  readonly focos: number;
}

export interface MetodologiaInfo {
  readonly sateliteReferencia?: string;
  readonly areaQueimadaMetodologia?: string;
  readonly atribuicao?: string;
  readonly focos?: string;
  readonly deduplicacao?: string;
  readonly area?: string;
}

export interface PainelQueimadasResponse {
  readonly territorio: TerritorioInfo;
  readonly janela: JanelaInfo;
  readonly atualizacao: AtualizacaoInfo;
  readonly focos: FocosResumo;
  readonly mediasAmbientais?: MediasAmbientais;
  readonly medias?: MediasAmbientais;
  readonly areaQueimada: AreaQueimadaResumo;
  readonly serieDiaria: readonly PontoSerieDiaria[];
  readonly rankingMunicipios: readonly RankingMunicipioItem[];
  readonly metodologia: MetodologiaInfo;
}

export interface ItemTerritorioAgregado {
  readonly id: string;
  readonly nome: string;
  readonly focos: number;
}

export interface TerritoriosQueimadasResponse {
  readonly janela: {
    readonly inicio: string;
    readonly fim: string;
  };
  readonly itens: readonly ItemTerritorioAgregado[];
  readonly atualizacao: {
    readonly data: string;
    readonly desatualizado: boolean;
  };
}

export type TipoFeatureFoco = "PONTO" | "AGRUPAMENTO";

export interface PropertiesFocoItem {
  readonly tipo: TipoFeatureFoco;
  readonly quantidade?: number | null;
  readonly id?: number | null;
  readonly idOrigem?: string | null;
  readonly satelite?: string | null;
  readonly instanteGmt?: string | null;
  readonly municipioIbge?: string | null;
  readonly estadoIbge?: string | null;
}

export interface GeometryFocoPoint {
  readonly type: "Point";
  readonly coordinates: readonly [number, number]; // [longitude, latitude]
}

export interface FeatureFocoItem {
  readonly type: "Feature";
  readonly geometry: GeometryFocoPoint;
  readonly properties: PropertiesFocoItem;
}

export interface FocosGeoJsonResponse {
  readonly type: "FeatureCollection";
  readonly totalFocos: number;
  readonly agrupado: boolean;
  readonly features: readonly FeatureFocoItem[];
}

export interface ApiError {
  readonly status: number;
  readonly code: string;
  readonly message: string;
  readonly title?: string;
  readonly detail?: string;
  readonly correlationId?: string;
  readonly timestamp?: string;
  readonly path?: string;
  readonly fieldErrors?: readonly {
    readonly field: string;
    readonly message: string;
  }[];
}

export interface QueimadasFiltersState {
  readonly janelaDias: JanelaDias;
  readonly dataInicio?: string;
  readonly dataFim?: string;
  readonly estadoId?: string;
  readonly municipioId?: string;
}

export interface PeriodoPersonalizado {
  readonly dataInicio: string;
  readonly dataFim: string;
}
