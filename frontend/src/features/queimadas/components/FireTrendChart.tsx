import React, { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TablePagination from "@mui/material/TablePagination";
import ShowChartRoundedIcon from "@mui/icons-material/ShowChartRounded";
import TableViewRoundedIcon from "@mui/icons-material/TableViewRounded";
import { BarChart } from "@mui/x-charts/BarChart";
import type { JanelaInfo, PontoSerieDiaria } from "../model/queimadas";
import { QUEIMADAS_TOKENS, queimadasStyles } from "../queimadas.styles";
import { formatarData, formatarNumero } from "../utils/formatters";

export interface FireTrendChartProps {
  readonly serie?: readonly PontoSerieDiaria[];
  readonly janela?: JanelaInfo;
}

export const FireTrendChart: React.FC<FireTrendChartProps> = ({ serie = [], janela }) => {
  const [viewMode, setViewMode] = useState<"grafico" | "tabela">("grafico");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const dados = Array.isArray(serie) ? serie : [];
  const semDados = dados.length === 0;

  // Preparar dados para o MUI BarChart
  const xLabels = dados.map((d) => {
    const [, mes, dia] = d.data.split("-");
    return dia && mes ? `${dia}/${mes}` : d.data;
  });
  const uData = dados.map((d) => d.focos);

  return (
    <Box
      component="article"
      aria-label="Evolução Temporal Diária de Focos de Calor"
      sx={{
        ...queimadasStyles.card,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Cabeçalho do Card com alternância de visualização gráfica/tabular (AC-006) */}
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
          <ShowChartRoundedIcon sx={{ fontSize: 22, color: QUEIMADAS_TOKENS.colors.accentAmber }} />
          <Box>
            <Typography
              variant="subtitle1"
              component="h3"
              sx={{ fontWeight: 700, color: QUEIMADAS_TOKENS.colors.textPrimary }}
            >
              Evolução Diária de Focos
            </Typography>
            <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }}>
              Contagem dia a dia na janela de {janela?.dias ?? 30} dias
            </Typography>
          </Box>
        </Box>

        <Button
          size="small"
          startIcon={
            viewMode === "grafico" ? <TableViewRoundedIcon /> : <ShowChartRoundedIcon />
          }
          onClick={() => setViewMode((prev) => (prev === "grafico" ? "tabela" : "grafico"))}
          aria-label={
            viewMode === "grafico"
              ? "Alternar para tabela de dados acessível"
              : "Alternar para gráfico de barras"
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
          {viewMode === "grafico" ? "Ver em Tabela" : "Ver Gráfico"}
        </Button>
      </Box>

      {/* Conteúdo: Gráfico ou Tabela Equivalente */}
      {semDados ? (
        <Box
          sx={{
            height: 320,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            p: 3,
          }}
        >
          <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
            Nenhum registro de foco disponível nesta janela temporal.
          </Typography>
        </Box>
      ) : viewMode === "grafico" ? (
        <Box
          sx={{
            width: "100%",
            height: 320,
            "& .MuiChartsAxis-tickLabel": {
              fill: `${QUEIMADAS_TOKENS.colors.textSecondary} !important`,
              fontSize: "0.75rem",
            },
            "& .MuiChartsAxis-line, & .MuiChartsAxis-tick": {
              stroke: `${QUEIMADAS_TOKENS.colors.borderSubtle} !important`,
            },
          }}
        >
          <BarChart
            series={[
              {
                data: uData,
                label: "Focos",
                color: QUEIMADAS_TOKENS.colors.accentAmber,
                valueFormatter: (value) => formatarNumero(value),
              },
            ]}
            xAxis={[{ data: xLabels, scaleType: "band" }]}
            yAxis={[{ valueFormatter: (value: number) => formatarNumero(value) }]}
            height={320}
            margin={{ top: 20, bottom: 35, left: 45, right: 15 }}
          />
        </Box>
      ) : (
        <Box sx={{ width: "100%", display: "flex", flexDirection: "column" }}>
          <TableContainer sx={{ maxHeight: 320, overflowY: "auto" }}>
            <Table size="small" aria-label="Tabela acessível de evolução diária de focos">
              <TableHead>
                <TableRow sx={{ borderBottom: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}` }}>
                  <TableCell sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}>
                    Data
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}
                  >
                    Focos Registrados
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dados
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((item) => (
                    <TableRow
                      key={item.data}
                      sx={{
                        "&:hover": { backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated },
                        borderBottom: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
                      }}
                    >
                      <TableCell sx={{ color: QUEIMADAS_TOKENS.colors.textPrimary }}>
                        {formatarData(item.data)}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          ...queimadasStyles.numericValue,
                          color: QUEIMADAS_TOKENS.colors.accentAmber,
                        }}
                      >
                        {formatarNumero(item.focos)}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            component="div"
            count={dados.length}
            page={page}
            onPageChange={(_e, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            labelRowsPerPage="Linhas:"
            sx={{
              color: QUEIMADAS_TOKENS.colors.textSecondary,
              "& .MuiTablePagination-selectIcon": { color: QUEIMADAS_TOKENS.colors.textSecondary },
              "& .MuiTablePagination-actions button": {
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                minWidth: 44,
                minHeight: 44,
              },
            }}
          />
        </Box>
      )}
    </Box>
  );
};
