import React from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import LocalFireDepartmentRoundedIcon from "@mui/icons-material/LocalFireDepartmentRounded";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import TrendingDownRoundedIcon from "@mui/icons-material/TrendingDownRounded";
import SpeedRoundedIcon from "@mui/icons-material/SpeedRounded";
import OpacityRoundedIcon from "@mui/icons-material/OpacityRounded";
import WbSunnyRoundedIcon from "@mui/icons-material/WbSunnyRounded";
import LandscapeRoundedIcon from "@mui/icons-material/LandscapeRounded";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import type { PainelQueimadasResponse } from "../model/queimadas";
import { QUEIMADAS_TOKENS, queimadasStyles } from "../queimadas.styles";
import {
  formatarNumero,
  formatarVariacaoPercentual,
  formatarMetricaAmbiental,
} from "../utils/formatters";

export interface MetricCardsProps {
  readonly painel?: PainelQueimadasResponse;
}

export const MetricCards: React.FC<MetricCardsProps> = ({ painel }) => {
  const focos = painel?.focos;
  const medias = painel?.mediasAmbientais ?? painel?.medias;
  const areaQueimada = painel?.areaQueimada;
  const motivoAreaIndisponivel = areaQueimada?.motivoIndisponibilidade;
  const statusAreaIndisponivel = motivoAreaIndisponivel?.includes("Nenhum mês completo")
    ? "Sem mês completo"
    : motivoAreaIndisponivel?.includes("ainda não publicou")
      ? "Publicação pendente"
      : "Indisponível";

  const totalFocos = focos?.total;
  const mediaDiaria = focos?.mediaDiaria;
  const variacao = formatarVariacaoPercentual(focos?.variacaoPercentual);

  return (
    <Box component="section" aria-label="Indicadores consolidados do território" sx={{ mb: 2 }}>
      <Grid container spacing={2.5}>
        {/* Card 1: Total de Focos de Calor */}
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box
            sx={{
              ...queimadasStyles.card,
              minHeight: QUEIMADAS_TOKENS.layout.metricCardMinHeight,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              borderLeft: `4px solid ${QUEIMADAS_TOKENS.colors.accentAmber}`,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Typography
                variant="caption"
                sx={{
                  color: QUEIMADAS_TOKENS.colors.textSecondary,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Focos Detectados
              </Typography>
              <LocalFireDepartmentRoundedIcon
                sx={{ fontSize: 20, color: QUEIMADAS_TOKENS.colors.accentAmber }}
              />
            </Box>

            <Typography
              variant="h4"
              sx={{
                ...queimadasStyles.numericValue,
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                my: 1,
              }}
            >
              {formatarNumero(totalFocos)}
            </Typography>

            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
              {variacao.sinal === "positivo" && (
                <TrendingUpRoundedIcon sx={{ fontSize: 16, color: "#EF4444" }} />
              )}
              {variacao.sinal === "negativo" && (
                <TrendingDownRoundedIcon sx={{ fontSize: 16, color: "#10B981" }} />
              )}
              <Typography
                variant="caption"
                sx={{
                  color:
                    variacao.sinal === "positivo"
                      ? "#B91C1C"
                      : variacao.sinal === "negativo"
                        ? "#047857"
                        : QUEIMADAS_TOKENS.colors.textMuted,
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {variacao.texto}
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
                vs janela anterior
              </Typography>
            </Box>
          </Box>
        </Grid>

        {/* Card 2: Média Diária de Focos */}
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box
            sx={{
              ...queimadasStyles.card,
              minHeight: QUEIMADAS_TOKENS.layout.metricCardMinHeight,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              borderLeft: "4px solid #38BDF8",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Typography
                variant="caption"
                sx={{
                  color: QUEIMADAS_TOKENS.colors.textSecondary,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Média Diária
              </Typography>
              <SpeedRoundedIcon sx={{ fontSize: 20, color: "#38BDF8" }} />
            </Box>

            <Typography
              variant="h4"
              sx={{
                ...queimadasStyles.numericValue,
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                my: 1,
              }}
            >
              {formatarNumero(mediaDiaria, 2)}
            </Typography>

            <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
              focos por dia no período
            </Typography>
          </Box>
        </Grid>

        {/* Card 3: Risco de Fogo Médio e FRP */}
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box
            sx={{
              ...queimadasStyles.card,
              minHeight: QUEIMADAS_TOKENS.layout.metricCardMinHeight,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              borderLeft: "4px solid #F97316",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Typography
                variant="caption"
                sx={{
                  color: QUEIMADAS_TOKENS.colors.textSecondary,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Risco de Fogo Médio
              </Typography>
              <Tooltip title="Índice governamental de risco meteorológico de fogo (escala 0 a 1)">
                <HelpOutlineRoundedIcon sx={{ fontSize: 16, color: QUEIMADAS_TOKENS.colors.textMuted }} />
              </Tooltip>
            </Box>

            <Typography
              variant="h4"
              sx={{
                ...queimadasStyles.numericValue,
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                my: 1,
              }}
            >
              {medias?.riscoFogo?.valor !== null && medias?.riscoFogo?.valor !== undefined
                ? formatarNumero(medias.riscoFogo.valor, 2)
                : "indisponível"}
            </Typography>

            <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
              {medias?.riscoFogo?.amostras
                ? `${medias.riscoFogo.amostras.toLocaleString("pt-BR")} amostras válidas`
                : "Sem amostras no recorte"}
            </Typography>
          </Box>
        </Grid>

        {/* Card 4: Área Estimada Queimada (MapBiomas) */}
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Box
            sx={{
              ...queimadasStyles.card,
              minHeight: QUEIMADAS_TOKENS.layout.metricCardMinHeight,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              borderLeft: "4px solid #10B981",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Typography
                variant="caption"
                sx={{
                  color: QUEIMADAS_TOKENS.colors.textSecondary,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Hectares Queimados
              </Typography>
              <LandscapeRoundedIcon sx={{ fontSize: 20, color: "#10B981" }} />
            </Box>

            <Typography
              variant="h4"
              sx={{
                ...queimadasStyles.numericValue,
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                my: 1,
              }}
            >
              {areaQueimada?.hectares !== null && areaQueimada?.hectares !== undefined
                ? `${formatarNumero(areaQueimada.hectares)} ha`
                : statusAreaIndisponivel}
            </Typography>

            <Tooltip title={areaQueimada?.motivoIndisponibilidade ?? "Publicação mensal consolidada pelo MapBiomas Fogo"}>
              <Typography
                variant="caption"
                sx={{
                  color: QUEIMADAS_TOKENS.colors.textMuted,
                  cursor: "help",
                  display: "block",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {areaQueimada?.motivoIndisponibilidade
                  ? areaQueimada.motivoIndisponibilidade
                  : (areaQueimada?.fonte ?? "MapBiomas Fogo (Mensal)")}
              </Typography>
            </Tooltip>
          </Box>
        </Grid>
      </Grid>

      {/* Grid Secundário: FRP Médio, Precipitação e Dias Sem Chuva */}
      <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Box
            sx={{
              ...queimadasStyles.card,
              p: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, display: "block" }}>
                Potência Radiativa (FRP Médio)
              </Typography>
              <Typography variant="h6" sx={{ ...queimadasStyles.numericValue, color: QUEIMADAS_TOKENS.colors.textPrimary }}>
                {formatarMetricaAmbiental(medias?.frp?.valor, "MW")}
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
                {medias?.frp?.amostras
                  ? `${medias.frp.amostras.toLocaleString("pt-BR")} focos com FRP`
                  : "Sem dados de sensor"}
              </Typography>
            </Box>
            <LocalFireDepartmentRoundedIcon sx={{ fontSize: 28, color: "rgba(245, 158, 11, 0.4)" }} />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Box
            sx={{
              ...queimadasStyles.card,
              p: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, display: "block" }}>
                Precipitação Média Acumulada
              </Typography>
              <Typography variant="h6" sx={{ ...queimadasStyles.numericValue, color: QUEIMADAS_TOKENS.colors.textPrimary }}>
                {formatarMetricaAmbiental(medias?.precipitacao?.valor, "mm")}
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
                {medias?.precipitacao?.amostras
                  ? `${medias.precipitacao.amostras.toLocaleString("pt-BR")} medições meteorológicas`
                  : "Sem estações no período"}
              </Typography>
            </Box>
            <OpacityRoundedIcon sx={{ fontSize: 28, color: "rgba(56, 189, 248, 0.4)" }} />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Box
            sx={{
              ...queimadasStyles.card,
              p: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, display: "block" }}>
                Dias Sem Chuva Médio
              </Typography>
              <Typography variant="h6" sx={{ ...queimadasStyles.numericValue, color: QUEIMADAS_TOKENS.colors.textPrimary }}>
                {formatarMetricaAmbiental(medias?.diasSemChuva?.valor, "dias", 0)}
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
                Estiagem estimada na região
              </Typography>
            </Box>
            <WbSunnyRoundedIcon sx={{ fontSize: 28, color: "rgba(245, 158, 11, 0.4)" }} />
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};
