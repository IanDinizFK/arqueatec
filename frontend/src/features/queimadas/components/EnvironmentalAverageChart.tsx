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
import { formatarNumero } from "../utils/formatters";

export interface EnvironmentalAverageChartProps {
  readonly medias?: MediasAmbientais;
}

type MetricaChave = "risco" | "frp" | "chuva" | "estiagem";

export const EnvironmentalAverageChart: React.FC<EnvironmentalAverageChartProps> = ({
  medias,
}) => {
  const [selectedKey, setSelectedKey] = useState<MetricaChave>("risco");
  const [viewMode, setViewMode] = useState<"grafico" | "tabela">("grafico");

  const configMetricas = [
    {
      key: "risco" as const,
      label: "Risco de Fogo",
      sigla: "Risco",
      metrica: medias?.riscoFogo,
      unidade: "índice (0-1)",
      max: 1.0,
      cor: "#C2410C",
      descricao: "Índice de risco meteorológico de ignição e propagação",
    },
    {
      key: "frp" as const,
      label: "Potência Radiativa (FRP)",
      sigla: "FRP",
      metrica: medias?.frp,
      unidade: "MW",
      max: 200,
      cor: "#B91C1C",
      descricao: "Energia térmica radiada instantânea por foco",
    },
    {
      key: "chuva" as const,
      label: "Precipitação Acumulada",
      sigla: "Chuva",
      metrica: medias?.precipitacao,
      unidade: "mm",
      max: 150,
      cor: "#0369A1",
      descricao: "Média pluviométrica nas estações do território",
    },
    {
      key: "estiagem" as const,
      label: "Dias Sem Chuva",
      sigla: "Estiagem",
      metrica: medias?.diasSemChuva,
      unidade: "dias",
      max: 60,
      cor: "#B45309",
      descricao: "Período consecutivo estimado de estiagem",
    },
  ];

  const atual = configMetricas.find((c) => c.key === selectedKey) ?? configMetricas[0];
  const valor = atual.metrica?.valor;
  const isIndisponivel = valor === null || valor === undefined;
  const porcentagem = isIndisponivel ? 0 : Math.min(100, Math.max(0, (valor / atual.max) * 100));

  return (
    <Box
      component="article"
      aria-label="Métricas e Médias Ambientais Selecionáveis"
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
              Parâmetros Ambientais de Amostragem
            </Typography>
            <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }}>
              Médias observadas com quantidade de amostras válidas (AC-004)
            </Typography>
          </Box>
        </Box>

        <Button
          size="small"
          startIcon={viewMode === "grafico" ? <TableViewRoundedIcon /> : <BarChartRoundedIcon />}
          onClick={() => setViewMode((prev) => (prev === "grafico" ? "tabela" : "grafico"))}
          aria-label={
            viewMode === "grafico"
              ? "Exibir métricas ambientais em tabela"
              : "Exibir métricas ambientais em visualizador"
          }
          sx={{
            minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
            color: QUEIMADAS_TOKENS.colors.accentAmber,
            borderColor: "rgba(228, 71, 43, 0.30)",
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
          {viewMode === "grafico" ? "Ver em Tabela" : "Ver Painel"}
        </Button>
      </Box>

      {/* Seletor de métrica em botões acessíveis */}
      <ButtonGroup
        role="tablist"
        aria-label="Selecionar métrica ambiental"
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
                color: isSelected ? "#FFFFFF" : QUEIMADAS_TOKENS.colors.textSecondary,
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
                {isIndisponivel ? "indisponível" : formatarNumero(valor, 1)}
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
              backgroundColor: "rgba(13, 71, 105, 0.12)",
              "& .MuiLinearProgress-bar": {
                backgroundColor: atual.cor,
                borderRadius: 5,
              },
              mb: 2,
            }}
          />

          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
              Amostras válidas na janela:{" "}
              <Box component="span" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 600 }}>
                {atual.metrica?.amostras ? formatarNumero(atual.metrica.amostras) : 0}
              </Box>
            </Typography>
            {isIndisponivel && (
              <Typography variant="caption" sx={{ color: "#92400E" }}>
                {atual.metrica?.motivoIndisponibilidade ?? "Sem dados suficientes no período"}
              </Typography>
            )}
          </Box>
        </Box>
      ) : (
        <TableContainer sx={{ minHeight: 180 }}>
          <Table size="small" aria-label="Tabela de resumo das médias ambientais">
            <TableHead>
              <TableRow sx={{ borderBottom: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}` }}>
                <TableCell sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}>
                  Parâmetro
                </TableCell>
                <TableCell align="right" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}>
                  Média Observada
                </TableCell>
                <TableCell align="right" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}>
                  Amostras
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
                    {item.metrica?.valor !== null && item.metrica?.valor !== undefined
                      ? formatarNumero(item.metrica.valor, 1)
                      : "indisponível"}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      ...queimadasStyles.numericValue,
                      color: QUEIMADAS_TOKENS.colors.textSecondary,
                    }}
                  >
                    {item.metrica?.amostras ? formatarNumero(item.metrica.amostras) : "0"}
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
