import React, { useState, useMemo } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import TablePagination from "@mui/material/TablePagination";
import LeaderboardRoundedIcon from "@mui/icons-material/LeaderboardRounded";
import TableViewRoundedIcon from "@mui/icons-material/TableViewRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import type { RankingMunicipioItem } from "../model/queimadas";
import { QUEIMADAS_TOKENS, queimadasStyles } from "../queimadas.styles";
import { formatarNumero } from "../utils/formatters";

export interface MunicipalityRankingProps {
  readonly ranking?: readonly RankingMunicipioItem[];
  readonly onSelectMunicipio?: (municipioId: string) => void;
}

type SortField = "posicao" | "nome" | "focos" | "percentual";
type SortOrder = "asc" | "desc";

export const MunicipalityRanking: React.FC<MunicipalityRankingProps> = ({
  ranking = [],
  onSelectMunicipio,
}) => {
  const [viewMode, setViewMode] = useState<"barras" | "tabela">("barras");
  const [sortField, setSortField] = useState<SortField>("focos");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const dados = useMemo(() => (Array.isArray(ranking) ? ranking : []), [ranking]);
  const top10 = useMemo(() => dados.slice(0, 10), [dados]);
  const totalFocosGeral = useMemo(
    () => (dados.length > 0 ? dados.reduce((acc, cur) => acc + cur.focos, 0) : 1),
    [dados]
  );
  const maxFocos = useMemo(
    () => (top10.length > 0 ? Math.max(...top10.map((i) => i.focos)) : 1),
    [top10]
  );

  const handleRequestSort = (field: SortField) => {
    const isAsc = sortField === field && sortOrder === "asc";
    setSortOrder(isAsc ? "desc" : "asc");
    setSortField(field);
  };

  const sortedDados = useMemo(() => {
    return [...dados].sort((a, b) => {
      let comparison = 0;
      if (sortField === "nome") {
        comparison = a.nome.localeCompare(b.nome);
      } else if (sortField === "focos" || sortField === "percentual") {
        comparison = a.focos - b.focos;
      } else {
        comparison = 0;
      }
      return sortOrder === "desc" ? -comparison : comparison;
    });
  }, [dados, sortField, sortOrder]);

  if (dados.length === 0) {
    return null;
  }

  return (
    <Box component="section" aria-label="Ranking de Municípios com Maior Incidência" sx={{ mb: 2 }}>
      <Box sx={{ ...queimadasStyles.card, p: { xs: 2, sm: 3 } }}>
        {/* Cabeçalho */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 1.5,
            mb: 3,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <LeaderboardRoundedIcon sx={{ fontSize: 24, color: QUEIMADAS_TOKENS.colors.accentAmber }} />
            <Box>
              <Typography
                variant="h6"
                component="h3"
                sx={{ fontWeight: 700, color: QUEIMADAS_TOKENS.colors.textPrimary }}
              >
                Municípios com Maior Concentração de Focos
              </Typography>
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }}>
                Classificação territorial na janela selecionada. Clique para filtrar o território (AC-003, AC-004)
              </Typography>
            </Box>
          </Box>

          <Button
            size="small"
            startIcon={viewMode === "barras" ? <TableViewRoundedIcon /> : <BarChartRoundedIcon />}
            onClick={() => setViewMode((prev) => (prev === "barras" ? "tabela" : "barras"))}
            aria-label={
              viewMode === "barras"
                ? "Exibir ranking em tabela completa ordenável"
                : "Exibir ranking em barras de proporção"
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
            {viewMode === "barras" ? "Ver Tabela Completa" : "Ver Top 10 em Barras"}
          </Button>
        </Box>

        {/* Modo 1: Barras Proporcionais Top 10 */}
        {viewMode === "barras" ? (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
            {top10.map((item, index) => {
              const porcentagemRelativa = maxFocos > 0 ? (item.focos / maxFocos) * 100 : 0;
              const porcentagemTotal = totalFocosGeral > 0 ? (item.focos / totalFocosGeral) * 100 : 0;
              const isTop3 = index < 3;

              return (
                <Box
                  key={item.id}
                  component="button"
                  type="button"
                  onClick={() => onSelectMunicipio?.(item.id)}
                  aria-label={`Filtrar município ${item.nome}, ${item.focos} focos de calor`}
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 0.75,
                    p: 1.25,
                    borderRadius: 1.5,
                    backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated,
                    border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
                    cursor: "pointer",
                    textAlign: "left",
                    color: "inherit",
                    width: "100%",
                    transition: "background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease",
                    touchAction: "manipulation",
                    "&:hover": {
                      backgroundColor: QUEIMADAS_TOKENS.colors.surfaceHover,
                      borderColor: QUEIMADAS_TOKENS.colors.borderActive,
                    },
                    "&:focus-visible": {
                      outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                      outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                    },
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                      <Box
                        sx={{
                          width: 24,
                          height: 24,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          backgroundColor: isTop3
                            ? QUEIMADAS_TOKENS.colors.accentAmber
                            : "rgba(13, 71, 105, 0.10)",
                          color: isTop3 ? "#FFFFFF" : QUEIMADAS_TOKENS.colors.textSecondary,
                        }}
                      >
                        {index + 1}
                      </Box>
                      <Typography
                        variant="body2"
                        sx={{ fontWeight: 600, color: QUEIMADAS_TOKENS.colors.textPrimary }}
                      >
                        {item.nome}
                      </Typography>
                    </Box>

                    <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          ...queimadasStyles.numericValue,
                          color: QUEIMADAS_TOKENS.colors.accentAmber,
                          fontWeight: 700,
                        }}
                      >
                        {formatarNumero(item.focos)} focos
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          color: QUEIMADAS_TOKENS.colors.textMuted,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        ({formatarNumero(porcentagemTotal, 1)}%)
                      </Typography>
                    </Box>
                  </Box>

                  {/* Barra proporcional horizontal */}
                  <Box
                    sx={{
                      width: "100%",
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: "rgba(13, 71, 105, 0.10)",
                      overflow: "hidden",
                    }}
                  >
                    <Box
                      sx={{
                        width: `${porcentagemRelativa}%`,
                        height: "100%",
                        backgroundColor: isTop3 ? QUEIMADAS_TOKENS.colors.accentAmber : "#F97316",
                        borderRadius: 3,
                        transition: "width 0.3s ease",
                      }}
                    />
                  </Box>
                </Box>
              );
            })}
          </Box>
        ) : (
          /* Modo 2: Tabela Completa Ordenável com aria-sort (AC-006) */
          <Box sx={{ width: "100%" }}>
            <TableContainer sx={{ maxHeight: 440 }}>
              <Table size="small" aria-label="Ranking completo de municípios">
                <TableHead>
                  <TableRow sx={{ borderBottom: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}` }}>
                    <TableCell sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}>
                      #
                    </TableCell>
                    <TableCell
                      sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}
                      aria-sort={sortField === "nome" ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}
                    >
                      <TableSortLabel
                        active={sortField === "nome"}
                        direction={sortField === "nome" ? sortOrder : "asc"}
                        onClick={() => handleRequestSort("nome")}
                        sx={{
                          color: `${QUEIMADAS_TOKENS.colors.textSecondary} !important`,
                          "& .MuiTableSortLabel-icon": { color: `${QUEIMADAS_TOKENS.colors.accentAmber} !important` },
                        }}
                      >
                        Município
                      </TableSortLabel>
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}
                      aria-sort={sortField === "focos" ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}
                    >
                      <TableSortLabel
                        active={sortField === "focos"}
                        direction={sortField === "focos" ? sortOrder : "desc"}
                        onClick={() => handleRequestSort("focos")}
                        sx={{
                          color: `${QUEIMADAS_TOKENS.colors.textSecondary} !important`,
                          "& .MuiTableSortLabel-icon": { color: `${QUEIMADAS_TOKENS.colors.accentAmber} !important` },
                        }}
                      >
                        Total de Focos
                      </TableSortLabel>
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 700 }}
                      aria-sort={sortField === "percentual" ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}
                    >
                      <TableSortLabel
                        active={sortField === "percentual"}
                        direction={sortField === "percentual" ? sortOrder : "desc"}
                        onClick={() => handleRequestSort("percentual")}
                        sx={{
                          color: `${QUEIMADAS_TOKENS.colors.textSecondary} !important`,
                          "& .MuiTableSortLabel-icon": { color: `${QUEIMADAS_TOKENS.colors.accentAmber} !important` },
                        }}
                      >
                        Participação (%)
                      </TableSortLabel>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sortedDados
                    .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                    .map((item, idx) => {
                      const pct = totalFocosGeral > 0 ? (item.focos / totalFocosGeral) * 100 : 0;
                      return (
                        <TableRow
                          key={item.id}
                          hover
                          sx={{
                            borderBottom: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
                            "&:hover": { backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated },
                          }}
                        >
                          <TableCell sx={{ color: QUEIMADAS_TOKENS.colors.textMuted, fontVariantNumeric: "tabular-nums" }}>
                            {page * rowsPerPage + idx + 1}
                          </TableCell>
                          <TableCell sx={{ color: QUEIMADAS_TOKENS.colors.textPrimary, fontWeight: 600 }}>
                            <Button
                              onClick={() => onSelectMunicipio?.(item.id)}
                              aria-label={`Filtrar pelo município ${item.nome}`}
                              sx={{
                                minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
                                px: 0,
                                justifyContent: "flex-start",
                                color: "inherit",
                                textTransform: "none",
                                fontWeight: 600,
                                touchAction: "manipulation",
                                "&:focus-visible": {
                                  outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                                  outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                                },
                              }}
                            >
                              {item.nome}
                            </Button>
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
                          <TableCell
                            align="right"
                            sx={{
                              ...queimadasStyles.numericValue,
                              color: QUEIMADAS_TOKENS.colors.textSecondary,
                            }}
                          >
                            {formatarNumero(pct, 1)}%
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={sortedDados.length}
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
    </Box>
  );
};
