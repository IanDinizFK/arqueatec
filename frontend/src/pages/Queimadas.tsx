import React from "react";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import { queimadasStyles } from "../features/queimadas/queimadas.styles";
import { useQueimadasFilters } from "../features/queimadas/hooks/useQueimadasFilters";
import { useQueimadasDashboard } from "../features/queimadas/hooks/useQueimadasQueries";
import { QueimadasHero } from "../features/queimadas/components/QueimadasHero";
import { QueimadasFilterBar } from "../features/queimadas/components/QueimadasFilterBar";
import { DataFreshnessNotice } from "../features/queimadas/components/DataFreshnessNotice";
import { QueimadasSkeleton } from "../features/queimadas/components/QueimadasSkeleton";
import { QueimadasErrorState } from "../features/queimadas/components/QueimadasErrorState";
import { MetricCards } from "../features/queimadas/components/MetricCards";
import { MethodologyPanel } from "../features/queimadas/components/MethodologyPanel";
import { FireTrendChart } from "../features/queimadas/components/FireTrendChart";
import { EnvironmentalAverageChart } from "../features/queimadas/components/EnvironmentalAverageChart";
import { MunicipalityRanking } from "../features/queimadas/components/MunicipalityRanking";
import { FireMap } from "../features/queimadas/components/FireMap";

export const QueimadasPage: React.FC = () => {
  const {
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
  } = useQueimadasFilters();

  const {
    painelQuery,
    isLoading,
    isFetching,
    isError,
    error,
    dataAtualizacao,
  } = useQueimadasDashboard(filters, tipoTerritorio, territorioId);

  const painel = painelQuery.data;

  return (
    <Box sx={{ ...queimadasStyles.pageContainer, overflowX: "hidden" }}>
      {/* 1. Hero com título H1 único da página e chama decorativa animada (AC-001, AC-008) */}
      <QueimadasHero />

      <Container maxWidth="xl" sx={{ mt: { xs: 3, md: 4 } }}>
        {/* 2. Barra de filtros temporais e territoriais sincronizada com a URL (AC-002, AC-003) */}
        <QueimadasFilterBar
          filters={filters}
          tipoTerritorio={tipoTerritorio}
          territorioId={territorioId}
          isDefaultFilters={isDefaultFilters}
          onJanelaChange={setJanelaDias}
          onPeriodoPersonalizadoChange={setPeriodoPersonalizado}
          onEstadoChange={setEstadoId}
          onMunicipioChange={setMunicipioId}
          onVoltarBrasil={voltarParaBrasil}
          onVoltarEstado={voltarParaEstado}
          onResetFilters={resetFilters}
          ultimaDataDisponivel={dataAtualizacao?.data ?? dataAtualizacao?.competencia}
        />

        {/* 3. Indicador de defasagem e intervalo efetivo da janela (AC-002, AC-007) */}
        <DataFreshnessNotice
          atualizacao={dataAtualizacao}
          janela={painel?.janela}
          isFetching={isFetching}
          personalizado={Boolean(filters.dataInicio && filters.dataFim)}
        />

        {/* 4. Estado de carregamento ou erro */}
        {isLoading && <QueimadasSkeleton />}

        {isError && !isLoading && (
          <QueimadasErrorState
            error={error}
            onRetry={() => painelQuery.refetch()}
            onReset={voltarParaBrasil}
          />
        )}

        {/* 5. Conteúdo principal analítico quando disponível */}
        {!isLoading && !isError && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {/* Cards de Métricas e Hectares (AC-004, AC-005) */}
            <MetricCards painel={painel} />

            {/* Mapa Interativo Vetorial com Legenda e Clusters (AC-003, AC-006, AC-007) */}
            <FireMap
              filters={filters}
              tipoTerritorio={tipoTerritorio}
              onSelectEstado={setEstadoId}
              onSelectMunicipio={selecionarMunicipio}
            />

            {/* Gráficos Analíticos e Ranking Municipal (AC-004, AC-006, AC-007) */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
                gap: 3,
              }}
            >
              <FireTrendChart serie={painel?.serieDiaria} janela={painel?.janela} />
              <EnvironmentalAverageChart medias={painel?.mediasAmbientais ?? painel?.medias} />
            </Box>

            {/* Ranking Municipal (AC-004) */}
            <MunicipalityRanking
              ranking={painel?.rankingMunicipios}
              onSelectMunicipio={selecionarMunicipio}
            />

            {/* Painel Metodológico e de Atribuições Institucionais (AC-005, AC-007) */}
            <MethodologyPanel painel={painel} />
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default QueimadasPage;
