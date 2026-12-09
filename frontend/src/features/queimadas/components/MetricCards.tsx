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
import { formatarVariacaoPercentual } from "../utils/formatters";
import { AnimatedNumber } from "./AnimatedNumber";
import { useQueimadasI18n } from "../queimadas-i18n";
import { ax, tint } from "../../../theme";

export interface MetricCardsProps {
  readonly painel?: PainelQueimadasResponse;
}

export const MetricCards: React.FC<MetricCardsProps> = ({ painel }) => {
  const { t, qt } = useQueimadasI18n();
  const focos = painel?.focos;
  const medias = painel?.mediasAmbientais ?? painel?.medias;
  const areaQueimada = painel?.areaQueimada;
  const motivoAreaIndisponivel = areaQueimada?.motivoIndisponibilidade;
  const statusAreaIndisponivel = motivoAreaIndisponivel?.includes("Nenhum mês completo")
    ? qt("burnedAreaNoFullMonth", "fires.localized.chartNoData")
    : motivoAreaIndisponivel?.includes("ainda não publicou")
      ? qt("burnedAreaPendingPublication", "fires.localized.chartNoData")
      : qt("unavailable", "fires.localized.chartNoData");

  const totalFocos = focos?.total;
  const mediaDiaria = focos?.mediaDiaria;
  const variacao = formatarVariacaoPercentual(focos?.variacaoPercentual);

  return (
    <Box component="section" aria-label={qt("metricsAriaLabel", "fires.localized.filtersLabel")} sx={{ mb: 2 }}>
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
              transition: "transform 0.2s ease, box-shadow 0.2s ease",
              "&:hover": {
                transform: "translateY(-2px)",
                boxShadow: `0 6px 20px ${ax.shadow}`,
              },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                "&:hover": { transform: "none" },
              },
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
                {qt("cardDetectedFires", "fires.title")}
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
              <AnimatedNumber value={totalFocos} />
            </Typography>

            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
              {variacao.sinal === "positivo" && (
                <TrendingUpRoundedIcon sx={{ fontSize: 16, color: ax.danger }} />
              )}
              {variacao.sinal === "negativo" && (
                <TrendingDownRoundedIcon sx={{ fontSize: 16, color: ax.accentText }} />
              )}
              <Typography
                variant="caption"
                sx={{
                  color:
                    variacao.sinal === "positivo"
                      ? ax.danger
                      : variacao.sinal === "negativo"
                        ? ax.accentSolid
                        : QUEIMADAS_TOKENS.colors.textMuted,
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {variacao.texto}
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
                {qt("cardVsPreviousWindow", "fires.localized.chartValue")}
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
              borderLeft: `4px solid ${ax.accentSolid}`,
              transition: "transform 0.2s ease, box-shadow 0.2s ease",
              "&:hover": {
                transform: "translateY(-2px)",
                boxShadow: `0 6px 20px ${ax.shadow}`,
              },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                "&:hover": { transform: "none" },
              },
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
                {qt("cardDailyAverage", "fires.title")}
              </Typography>
              <SpeedRoundedIcon sx={{ fontSize: 20, color: ax.accentText }} />
            </Box>

            <Typography
              variant="h4"
              sx={{
                ...queimadasStyles.numericValue,
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                my: 1,
              }}
            >
              <AnimatedNumber value={mediaDiaria} decimals={2} />
            </Typography>

            <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
              {qt("cardFiresPerDay", "fires.localized.chartValue")}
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
              borderLeft: `4px solid ${ax.fireSolid}`,
              transition: "transform 0.2s ease, box-shadow 0.2s ease",
              "&:hover": {
                transform: "translateY(-2px)",
                boxShadow: `0 6px 20px ${ax.shadow}`,
              },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                "&:hover": { transform: "none" },
              },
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
                {qt("cardFireRisk", "fires.title")}
              </Typography>
              <Tooltip title={qt("cardFireRiskTooltip", "fires.localized.chartSummary")}>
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
              <AnimatedNumber value={medias?.riscoFogo?.valor} decimals={2} fallback={qt("unavailable", "fires.localized.chartNoData")} />
            </Typography>

            <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
              {medias?.riscoFogo?.amostras ? (
                <>
                  <AnimatedNumber value={medias.riscoFogo.amostras} /> {qt("validSamples", "fires.localized.chartSummary")}
                </>
              ) : (
                qt("noSamplesInArea", "fires.localized.chartNoData")
              )}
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
              borderLeft: `4px solid ${ax.accentSolid}`,
              transition: "transform 0.2s ease, box-shadow 0.2s ease",
              "&:hover": {
                transform: "translateY(-2px)",
                boxShadow: `0 6px 20px ${ax.shadow}`,
              },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                "&:hover": { transform: "none" },
              },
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
                {qt("cardBurnedHectares", "fires.title")}
              </Typography>
              <LandscapeRoundedIcon sx={{ fontSize: 20, color: ax.accentText }} />
            </Box>

            <Typography
              variant="h4"
              sx={{
                ...queimadasStyles.numericValue,
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                my: 1,
              }}
            >
              <AnimatedNumber
                value={areaQueimada?.hectares}
                suffix=" ha"
                fallback={statusAreaIndisponivel}
              />
            </Typography>

            <Tooltip title={areaQueimada?.motivoIndisponibilidade ?? qt("burnedAreaTooltipDefault", "fires.localized.chartSummary")}>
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
                  : (areaQueimada?.fonte ?? qt("burnedAreaFonteDefault", "fires.localized.chartSummary"))}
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
              transition: "transform 0.2s ease, box-shadow 0.2s ease",
              "&:hover": {
                transform: "translateY(-2px)",
                boxShadow: `0 6px 20px ${ax.shadow}`,
              },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                "&:hover": { transform: "none" },
              },
            }}
          >
            <Box>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, display: "block" }}>
                {qt("cardFrpAverage", "fires.title")}
              </Typography>
              <Typography variant="h6" sx={{ ...queimadasStyles.numericValue, color: QUEIMADAS_TOKENS.colors.textPrimary }}>
                {medias?.frp?.valor !== null && medias?.frp?.valor !== undefined ? (
                  <AnimatedNumber value={medias.frp.valor} decimals={1} suffix=" MW" />
                ) : (
                  qt("unavailable", "fires.localized.chartNoData")
                )}
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
                {medias?.frp?.amostras ? (
                  <>
                    <AnimatedNumber value={medias.frp.amostras} /> {qt("cardFiresWithFrp", "fires.localized.chartSummary")}
                  </>
                ) : (
                  t("fires.localized.noSensorData")
                )}
              </Typography>
            </Box>
            <LocalFireDepartmentRoundedIcon sx={{ fontSize: 28, color: tint(ax.fireText, 40) }} />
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
              transition: "transform 0.2s ease, box-shadow 0.2s ease",
              "&:hover": {
                transform: "translateY(-2px)",
                boxShadow: `0 6px 20px ${ax.shadow}`,
              },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                "&:hover": { transform: "none" },
              },
            }}
          >
            <Box>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, display: "block" }}>
                {qt("cardPrecipitationAverage", "fires.title")}
              </Typography>
              <Typography variant="h6" sx={{ ...queimadasStyles.numericValue, color: QUEIMADAS_TOKENS.colors.textPrimary }}>
                {medias?.precipitacao?.valor !== null && medias?.precipitacao?.valor !== undefined ? (
                  <AnimatedNumber value={medias.precipitacao.valor} decimals={1} suffix=" mm" />
                ) : (
                  qt("unavailable", "fires.localized.chartNoData")
                )}
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
                {medias?.precipitacao?.amostras ? (
                  <>
                    <AnimatedNumber value={medias.precipitacao.amostras} /> {qt("meteorologicalMeasurements", "fires.localized.chartSummary")}
                  </>
                ) : (
                  qt("noStationsInPeriod", "fires.localized.chartNoData")
                )}
              </Typography>
            </Box>
            <OpacityRoundedIcon sx={{ fontSize: 28, color: tint(ax.accentText, 40) }} />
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
              transition: "transform 0.2s ease, box-shadow 0.2s ease",
              "&:hover": {
                transform: "translateY(-2px)",
                boxShadow: `0 6px 20px ${ax.shadow}`,
              },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                "&:hover": { transform: "none" },
              },
            }}
          >
            <Box>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, display: "block" }}>
                {qt("cardDryDaysAverage", "fires.title")}
              </Typography>
              <Typography variant="h6" sx={{ ...queimadasStyles.numericValue, color: QUEIMADAS_TOKENS.colors.textPrimary }}>
                {medias?.diasSemChuva?.valor !== null && medias?.diasSemChuva?.valor !== undefined ? (
                  <AnimatedNumber value={medias.diasSemChuva.valor} decimals={0} suffix={qt("daysSuffix", "fires.localized.chartUnit")} />
                ) : (
                  qt("unavailable", "fires.localized.chartNoData")
                )}
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
                {qt("estimatedDroughtInRegion", "fires.localized.chartSummary")}
              </Typography>
            </Box>
            <WbSunnyRoundedIcon sx={{ fontSize: 28, color: tint(ax.fireText, 40) }} />
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};
