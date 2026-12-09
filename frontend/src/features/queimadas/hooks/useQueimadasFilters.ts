import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  JANELAS_DIAS_VALIDAS,
  JANELA_PADRAO_DIAS,
  type JanelaDias,
  type QueimadasFiltersState,
  type TipoTerritorio,
} from "../model/queimadas";

export interface UseQueimadasFiltersResult {
  readonly filters: QueimadasFiltersState;
  readonly tipoTerritorio: TipoTerritorio;
  readonly territorioId?: string;
  readonly isDefaultFilters: boolean;
  readonly setJanelaDias: (janela: JanelaDias) => void;
  readonly setPeriodoPersonalizado: (dataInicio: string, dataFim: string) => void;
  readonly setEstadoId: (estadoId?: string) => void;
  readonly setMunicipioId: (municipioId?: string) => void;
  readonly selecionarMunicipio: (municipioId: string, estadoId?: string) => void;
  readonly voltarParaBrasil: () => void;
  readonly voltarParaEstado: () => void;
  readonly resetFilters: () => void;
}

/**
 * Valida e normaliza o valor da janela móvel de dias.
 */
function normalizarJanelaDias(raw: string | null): JanelaDias {
  if (!raw) return JANELA_PADRAO_DIAS;
  const num = parseInt(raw, 10);
  if (JANELAS_DIAS_VALIDAS.includes(num as JanelaDias)) {
    return num as JanelaDias;
  }
  return JANELA_PADRAO_DIAS;
}

function normalizarPeriodoPersonalizado(
  rawInicio: string | null,
  rawFim: string | null
): { dataInicio?: string; dataFim?: string } {
  const formatoIso = /^\d{4}-\d{2}-\d{2}$/;
  if (!rawInicio || !rawFim || !formatoIso.test(rawInicio) || !formatoIso.test(rawFim)) return {};
  const inicio = Date.parse(`${rawInicio}T00:00:00Z`);
  const fim = Date.parse(`${rawFim}T00:00:00Z`);
  const dias = Math.floor((fim - inicio) / 86_400_000) + 1;
  if (!Number.isFinite(inicio) || !Number.isFinite(fim) || dias < 1 || dias > 365) return {};
  return { dataInicio: rawInicio, dataFim: rawFim };
}

/**
 * Normaliza e valida coerência entre estadoId e municipioId.
 * No padrão IBGE, o código municipal de 7 dígitos inicia pelos 2 dígitos da UF.
 */
function normalizarTerritorios(
  rawEstado: string | null,
  rawMunicipio: string | null
): { estadoId?: string; municipioId?: string } {
  const estadoId = rawEstado && /^\d{2}$/.test(rawEstado.trim()) ? rawEstado.trim() : undefined;
  let municipioId =
    rawMunicipio && /^\d{7}$/.test(rawMunicipio.trim()) ? rawMunicipio.trim() : undefined;

  // Se não há estado válido, município não pode existir isolado
  if (!estadoId) {
    municipioId = undefined;
  } else if (municipioId && !municipioId.startsWith(estadoId)) {
    // Se o município não pertence ao estado selecionado, descarta município incoerente
    municipioId = undefined;
  }

  return { estadoId, municipioId };
}

/**
 * Hook que gerencia o estado canônico dos filtros de QueimadasR sincronizado com a URL.
 * Atende ao AC-002 e AC-003, permitindo navegação pelo histórico do navegador (back/forward).
 */
export function useQueimadasFilters(): UseQueimadasFiltersResult {
  const [searchParams, setSearchParams] = useSearchParams();

  // Leitura e normalização a partir dos searchParams atuais
  const { filters, tipoTerritorio, territorioId, isDefaultFilters } = useMemo(() => {
    const rawJanela = searchParams.get("janelaDias");
    const rawEstado = searchParams.get("estadoId");
    const rawMunicipio = searchParams.get("municipioId");
    const rawDataInicio = searchParams.get("dataInicio");
    const rawDataFim = searchParams.get("dataFim");

    const janelaDias = normalizarJanelaDias(rawJanela);
    const { estadoId, municipioId } = normalizarTerritorios(rawEstado, rawMunicipio);
    const { dataInicio, dataFim } = normalizarPeriodoPersonalizado(rawDataInicio, rawDataFim);

    const currentFilters: QueimadasFiltersState = {
      janelaDias,
      dataInicio,
      dataFim,
      estadoId,
      municipioId,
    };

    let tipo: TipoTerritorio = "BRASIL";
    let id: string | undefined = undefined;

    if (municipioId) {
      tipo = "MUNICIPIO";
      id = municipioId;
    } else if (estadoId) {
      tipo = "ESTADO";
      id = estadoId;
    }

    const isDefault =
      janelaDias === JANELA_PADRAO_DIAS && dataInicio === undefined && dataFim === undefined &&
      estadoId === undefined && municipioId === undefined;

    return {
      filters: currentFilters,
      tipoTerritorio: tipo,
      territorioId: id,
      isDefaultFilters: isDefault,
    };
  }, [searchParams]);

  // Aplica novos parâmetros na URL preservando navegação no histórico (push/replace)
  const aplicarFiltros = useCallback(
    (novosFiltros: Partial<QueimadasFiltersState>, replace: boolean = false) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          // Atualização de janela
          if ("janelaDias" in novosFiltros) {
            const janela = novosFiltros.janelaDias;
            if (janela && janela !== JANELA_PADRAO_DIAS) {
              next.set("janelaDias", String(janela));
            } else {
              next.delete("janelaDias");
            }
          }

          // Atualização de estado
          if ("estadoId" in novosFiltros) {
            const estado = novosFiltros.estadoId;
            if (estado) {
              next.set("estadoId", estado);
            } else {
              next.delete("estadoId");
              // Limpa município obrigatoriamente se estado for removido
              next.delete("municipioId");
            }
          }

          // Atualização de município
          if ("municipioId" in novosFiltros) {
            const municipio = novosFiltros.municipioId;
            if (municipio) {
              next.set("municipioId", municipio);
            } else {
              next.delete("municipioId");
            }
          }

          return next;
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  const setJanelaDias = useCallback(
    (janela: JanelaDias) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (janela === JANELA_PADRAO_DIAS) next.delete("janelaDias");
        else next.set("janelaDias", String(janela));
        next.delete("dataInicio");
        next.delete("dataFim");
        return next;
      });
    },
    [setSearchParams]
  );

  const setPeriodoPersonalizado = useCallback((dataInicio: string, dataFim: string) => {
    const periodo = normalizarPeriodoPersonalizado(dataInicio, dataFim);
    if (!periodo.dataInicio || !periodo.dataFim) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("dataInicio", periodo.dataInicio!);
      next.set("dataFim", periodo.dataFim!);
      next.delete("janelaDias");
      return next;
    });
  }, [setSearchParams]);

  const setEstadoId = useCallback(
    (estadoId?: string) => {
      // Ao mudar de estado ou limpar, limpa o município para evitar estado inconsistente
      aplicarFiltros({ estadoId, municipioId: undefined }, false);
    },
    [aplicarFiltros]
  );

  const setMunicipioId = useCallback(
    (municipioId?: string) => {
      aplicarFiltros({ municipioId }, false);
    },
    [aplicarFiltros]
  );

  const selecionarMunicipio = useCallback(
    (municipioId: string, estadoId?: string) => {
      const derivedEstado = estadoId ?? municipioId.slice(0, 2);
      aplicarFiltros({ estadoId: derivedEstado, municipioId }, false);
    },
    [aplicarFiltros]
  );

  const voltarParaBrasil = useCallback(() => {
    aplicarFiltros({ estadoId: undefined, municipioId: undefined }, false);
  }, [aplicarFiltros]);

  const voltarParaEstado = useCallback(() => {
    aplicarFiltros({ municipioId: undefined }, false);
  }, [aplicarFiltros]);

  const resetFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("janelaDias");
        next.delete("estadoId");
        next.delete("municipioId");
        next.delete("dataInicio");
        next.delete("dataFim");
        return next;
      },
      { replace: false }
    );
  }, [setSearchParams]);

  return {
    filters,
    tipoTerritorio,
    territorioId,
    isDefaultFilters,
    setJanelaDias,
    setPeriodoPersonalizado,
    setEstadoId,
    setMunicipioId,
    selecionarMunicipio,
    voltarParaBrasil,
    voltarParaEstado,
    resetFilters,
  };
}
