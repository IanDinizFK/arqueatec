import React, { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import ButtonGroup from "@mui/material/ButtonGroup";
import LinearProgress from "@mui/material/LinearProgress";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import DeviceThermostatRoundedIcon from "@mui/icons-material/DeviceThermostatRounded";
import TableViewRoundedIcon from "@mui/icons-material/TableViewRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import type { MediasAmbientais } from "../model/queimadas";
import { QUEIMADAS_TOKENS, queimadasStyles } from "../queimadas.styles";
import { AnimatedNumber } from "./AnimatedNumber";
import { useQueimadasI18n } from "../queimadas-i18n";
import { ax, tint } from "../../../theme";

export interface EnvironmentalAverageChartProps {
  readonly medias?: MediasAmbientais;
}

type MetricaChave = "risco" | "frp" | "chuva" | "estiagem";

export const EnvironmentalAverageChart: React.FC<EnvironmentalAverageChartProps> = ({
  medias,
}) => {
  const { t, qt } = useQueimadasI18n();
  const [selectedKey, setSelectedKey] = useState<MetricaChave>("risco");
  const [viewMode, setViewMode] = useState<"grafico" | "tabela">("grafico");

  const configMetricas = [
    {
      key: "risco" as const,
      label: qt("metricFireRiskLabel", "fires.localized.chartSummary"),
      sigla: qt("metricFireRiskShort", "fires.localized.chartSummary"),
      metrica: medias?.riscoFogo,
      unidade: qt("metricFireRiskUnit", "fires.localized.chartUnit"),
      max: 1.0,
      cor: ax.fireSolid,
      descricao: qt("metricFireRiskDesc", "fires.localized.chartSummary"),
    },
    {
      key: "frp" as const,
      label: qt("metricFrpLabel", "fires.localized.chartSummary"),
      sigla: "FRP",
      metrica: medias?.frp,
      unidade: "MW",
      max: 200,
      cor: ax.danger,
      descricao: qt("metricFrpDesc", "fires.localized.chartSummary"),
    },
    {
      key: "chuva" as const,
      label: qt("metricRainLabel", "fires.localized.chartSummary"),
      sigla: qt("metricRainShort", "fires.localized.chartSummary"),
      metrica: medias?.precipitacao,
      unidade: "mm",
      max: 150,
      cor: ax.accentSolid,
      descricao: qt("metricRainDesc", "fires.localized.chartSummary"),
    },
    {
      key: "estiagem" as const,
      label: qt("metricDryLabel", "fires.localized.chartSummary"),
      sigla: qt("metricDryShort", "fires.localized.chartSummary"),
      metrica: medias?.diasSemChuva,
      unidade: qt("metricDryUnit", "fires.localized.chartUnit"),
      max: 60,
      cor: ax.fireSolid,
      descricao: qt("metricDryDesc", "fires.localized.chartSummary"),
    },
  ];

  const atual = configMetricas.find((c) => c.key === selectedKey) ?? configMetricas[0];
  const valor = atual.metrica?.valor;
  const isIndisponivel = valor === null || valor === undefined;
  const porcentagem = isIndisponivel ? 0 : Math.min(100, Math.max(0, (valor / atual.max) * 100));

  return (
    <Box
      component="article"
      aria-label={t("fires.localized.chartMetricsAria")}
      sx={{
        ...queimadasStyles.card,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Cabeçalho */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <DeviceThermostatRoundedIcon sx={{ fontSize: 22, color: atual.cor }} />
          <Box>
            <Typography
              variant="subtitle1"
              component="h3"
              sx={{ fontWeight: 700, color: QUEIMADAS_TOKENS.colors.textPrimary }}
            >
              {qt("envSamplingTitle", "fires.localized.chartSummary")}
            </Typography>
            <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }}>
              {qt("envSamplingSubtitle", "fires.localized.chartSummary")}
            </Typography>
          </Box>
        </Box>

        <Button
          size="small"
          startIcon={viewMode === "grafico" ? <TableViewRoundedIcon /> : <BarChartRoundedIcon />}
          onClick={() => setViewMode((prev) => (prev === "grafico" ? "tabela" : "grafico"))}
          aria-label={
            viewMode === "grafico"
              ? qt("envToggleTableAria", "fires.localized.chartToggleTable")
              : qt("envToggleChartAria", "fires.localized.chartToggleChart")
          }
          sx={{
            minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
            color: QUEIMADAS_TOKENS.colors.accentAmber,
            borderColor: tint(ax.danger, 30),
            border: "1px solid",
            textTransform: "none",
            fontWeight: 600,
            fontSize: "0.8rem",
            px: 1.5,
            "&:focus-visible": {
              outline: QUEIMADAS_TOKENS.a11y.focusOutline,
              outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
            },
          }}
        >
          {viewMode === "grafico" ? t("fires.localized.chartToggleTable") : qt("envViewPanel", "fires.localized.chartToggleChart")}
        </Button>
      </Box>

      {/* Seletor de métrica em botões acessíveis */}
      <ButtonGroup
        role="tablist"
        aria-label={t("fires.localized.chartMetricSelect")}
        variant="outlined"
        sx={{
          mb: 3,
          display: "flex",
          flexWrap: "wrap",
          gap: 1,
          "& .MuiButtonGroup-grouped": {
            border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle} !important`,
            borderRadius: "8px !important",
          },
        }}
      >
        {configMetricas.map((c) => {
          const isSelected = selectedKey === c.key;
          return (
            <Button
              key={c.key}
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedKey(c.key)}
              sx={{
                minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
                px: 2,
                fontSize: "0.8125rem",
                fontWeight: isSelected ? 700 : 500,
                color: isSelected ? ax.onAccent : QUEIMADAS_TOKENS.colors.textSecondary,
                backgroundColor: isSelected ? c.cor : QUEIMADAS_TOKENS.colors.surfaceElevated,
                borderColor: isSelected ? `${c.cor} !important` : undefined,
                "&:hover": {
                  backgroundColor: isSelected ? c.cor : QUEIMADAS_TOKENS.colors.surfaceHover,
                },
                "&:focus-visible": {
                  outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                  outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                },
              }}
            >
              {c.sigla}
            </Button>
          );
        })}
      </ButtonGroup>

      {/* Visualização: Painel/Barra ou Tabela Acessível */}
      {viewMode === "grafico" ? (
        <Box
          sx={{
            minHeight: 180,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            p: 2.5,
            borderRadius: 2,
            backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated,
            border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
          }}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", mb: 1.5 }}>
            <Box>
              <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textPrimary, fontWeight: 600 }}>
                {atual.label}
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }}>
                {atual.descricao}
              </Typography>
            </Box>
            <Box sx={{ textAlign: "right" }}>
              <Typography variant="h4" sx={{ ...queimadasStyles.numericValue, color: atual.cor }}>
                {isIndisponivel ? qt("unavailable", "fires.localized.chartNoData") : <AnimatedNumber value={valor} decimals={1} />}
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
                {atual.unidade}
              </Typography>
            </Box>
          </Box>

          {/* Barra de escala relativa */}
          <LinearProgress
            variant="determinate"
            value={porcentagem}
            sx={{
              height: 10,
              borderRadius: 5,
              backgroundColor: tint(ax.accentSolid, 12),
              "& .MuiLinearProgress-bar": {
                backgroundColor: atual.cor,
                borderRadius: 5,
                transition: "transform 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
              },
              mb: 2,
            }}
          />

          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
              {qt("validSamplesInWindow", "fires.localized.chartSummary")}{" "}
              <Box component="span" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 600 }}>
                {atual.metrica?.amostras ? <AnimatedNumber value={atual.metrica.amostras} /> : 0}
              </Box>
            </Typography>
            {isIndisponivel && (
              <Typography variant="caption" sx={{ color: ax.fireText }}>
                {atual.metrica?.motivoIndisponibilidade ?? t("fires.localized.chartNoData")}
              </Typography>
            )}
          </Box>
        </Box>
      ) : (
        <TableContainer sx={{ minHeight: 180 }}>
          <Table size="small" aria-label={t("fires.localized.chartSummary")}>
            <TableHead>
              <TableRow sx={{ borderBottom: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}` }}>
                <TableCell sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}>
                  {qt("envTableParamHeader", "fires.localized.chartSummary")}
                </TableCell>
                <TableCell align="right" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}>
                  {qt("envTableObservedHeader", "fires.localized.chartSummary")}
                </TableCell>
                <TableCell align="right" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}>
                  {qt("envTableSamplesHeader", "fires.localized.chartSummary")}
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {configMetricas.map((item) => (
                <TableRow
                  key={item.key}
                  sx={{
                    borderBottom: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
                    "&:hover": { backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated },
                  }}
                >
                  <TableCell sx={{ color: QUEIMADAS_TOKENS.colors.textPrimary, fontWeight: 500 }}>
                    {item.label} ({item.unidade})
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      ...queimadasStyles.numericValue,
                      color: item.cor,
                    }}
                  >
                    {item.metrica?.valor !== null && item.metrica?.valor !== undefined ? (
                      <AnimatedNumber value={item.metrica.valor} decimals={1} />
                    ) : (
                      qt("unavailable", "fires.localized.chartNoData")
                    )}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      ...queimadasStyles.numericValue,
                      color: QUEIMADAS_TOKENS.colors.textSecondary,
                    }}
                  >
                    {item.metrica?.amostras ? <AnimatedNumber value={item.metrica.amostras} /> : "0"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};
