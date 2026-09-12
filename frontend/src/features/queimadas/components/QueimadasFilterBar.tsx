import React from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select, { type SelectChangeEvent } from "@mui/material/Select";
import Typography from "@mui/material/Typography";
import ButtonGroup from "@mui/material/ButtonGroup";
import CircularProgress from "@mui/material/CircularProgress";
import {
  JANELAS_DIAS_VALIDAS,
  type JanelaDias,
  type QueimadasFiltersState,
  type TipoTerritorio,
} from "../model/queimadas";
import { QUEIMADAS_TOKENS } from "../queimadas.styles";
import { useQueimadasEstados, useQueimadasMunicipios } from "../hooks/useQueimadasQueries";

export interface QueimadasFilterBarProps {
  readonly filters: QueimadasFiltersState;
  readonly tipoTerritorio: TipoTerritorio;
  readonly territorioId?: string;
  readonly isDefaultFilters: boolean;
  readonly onJanelaChange: (janela: JanelaDias) => void;
  readonly onEstadoChange: (estadoId?: string) => void;
  readonly onMunicipioChange: (municipioId?: string) => void;
  readonly onVoltarBrasil: () => void;
  readonly onVoltarEstado: () => void;
  readonly onResetFilters: () => void;
}

const LABELS_JANELA: Record<JanelaDias, string> = {
  1: "24h",
  30: "30 dias",
  90: "90 dias",
  180: "180 dias",
  365: "1 ano",
};

export const QueimadasFilterBar: React.FC<QueimadasFilterBarProps> = ({
  filters,
  tipoTerritorio,
  isDefaultFilters,
  onJanelaChange,
  onEstadoChange,
  onMunicipioChange,
  onVoltarBrasil,
  onVoltarEstado,
  onResetFilters,
}) => {
  const { data: estadosData, isLoading: loadingEstados } = useQueimadasEstados(filters.janelaDias);
  const { data: municipiosData, isLoading: loadingMunicipios } = useQueimadasMunicipios(
    filters.estadoId,
    filters.janelaDias
  );

  const estados = estadosData?.itens ?? [];
  const municipios = municipiosData?.itens ?? [];

  const handleEstadoSelect = (event: SelectChangeEvent<string>) => {
    const val = event.target.value;
    onEstadoChange(val === "BR" || val === "" ? undefined : val);
  };

  const handleMunicipioSelect = (event: SelectChangeEvent<string>) => {
    const val = event.target.value;
    onMunicipioChange(val === "ALL" || val === "" ? undefined : val);
  };

  return (
    <Box
      component="section"
      aria-label="Filtros de análise temporal e territorial"
      sx={{
        backgroundColor: QUEIMADAS_TOKENS.colors.surfaceCard,
        border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
        borderRadius: 2,
        p: { xs: 2, sm: 2.5 },
        mb: 4,
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", lg: "row" },
          gap: 3,
          alignItems: { xs: "stretch", lg: "center" },
          justifyContent: "space-between",
        }}
      >
        {/* Bloco 1: Janelas Móveis Temporais (AC-002) */}
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <Typography
            id="filtro-janela-label"
            variant="caption"
            sx={{
              color: QUEIMADAS_TOKENS.colors.textSecondary,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Janela Temporal
          </Typography>
          <ButtonGroup
            role="radiogroup"
            aria-labelledby="filtro-janela-label"
            variant="outlined"
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 1,
              "& .MuiButtonGroup-grouped": {
                border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle} !important`,
                borderRadius: "8px !important",
              },
            }}
          >
            {JANELAS_DIAS_VALIDAS.map((dias) => {
              const isSelected = filters.janelaDias === dias;
              return (
                <Button
                  key={dias}
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`Janela móvel de ${LABELS_JANELA[dias]}`}
                  onClick={() => onJanelaChange(dias)}
                  sx={{
                    minWidth: { xs: "auto", sm: 72 },
                    minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
                    px: 2,
                    py: 1,
                    fontVariantNumeric: "tabular-nums",
                    fontWeight: isSelected ? 700 : 500,
                    fontSize: "0.875rem",
                    color: isSelected
                      ? QUEIMADAS_TOKENS.colors.textInverse
                      : QUEIMADAS_TOKENS.colors.textPrimary,
                    backgroundColor: isSelected
                      ? QUEIMADAS_TOKENS.colors.accentAmber
                      : QUEIMADAS_TOKENS.colors.surfaceElevated,
                    borderColor: isSelected
                      ? `${QUEIMADAS_TOKENS.colors.accentAmber} !important`
                      : `${QUEIMADAS_TOKENS.colors.borderSubtle} !important`,
                    "&:hover": {
                      backgroundColor: isSelected
                        ? QUEIMADAS_TOKENS.colors.accentAmberHover
                        : QUEIMADAS_TOKENS.colors.surfaceHover,
                    },
                    "&:focus-visible": {
                      outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                      outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                    },
                  }}
                >
                  {LABELS_JANELA[dias]}
                </Button>
              );
            })}
          </ButtonGroup>
        </Box>

        {/* Bloco 2: Seletores Territoriais (Estado e Município) */}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 2,
            alignItems: "center",
            flexGrow: 1,
            maxWidth: { lg: 560 },
          }}
        >
          {/* Seletor de Estado */}
          <FormControl
            size="small"
            sx={{
              minWidth: { xs: "100%", sm: 200 },
              flexGrow: 1,
            }}
          >
            <InputLabel
              id="select-estado-label"
              sx={{
                color: QUEIMADAS_TOKENS.colors.textSecondary,
                "&.Mui-focused": { color: QUEIMADAS_TOKENS.colors.accentAmber },
              }}
            >
              Estado / UF
            </InputLabel>
            <Select
              labelId="select-estado-label"
              id="select-estado"
              value={filters.estadoId ?? "BR"}
              label="Estado / UF"
              onChange={handleEstadoSelect}
              sx={{
                minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated,
                "& .MuiOutlinedInput-notchedOutline": {
                  borderColor: QUEIMADAS_TOKENS.colors.borderSubtle,
                },
                "&:hover .MuiOutlinedInput-notchedOutline": {
                  borderColor: QUEIMADAS_TOKENS.colors.borderActive,
                },
                "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                  borderColor: QUEIMADAS_TOKENS.colors.accentAmber,
                },
                "& .MuiSvgIcon-root": { color: QUEIMADAS_TOKENS.colors.textSecondary },
              }}
            >
              <MenuItem value="BR">
                <em>Brasil (Todos os Estados)</em>
              </MenuItem>
              {loadingEstados && (
                <MenuItem disabled value="">
                  <CircularProgress size={16} sx={{ mr: 1 }} /> Carregando estados…
                </MenuItem>
              )}
              {estados.map((item) => (
                <MenuItem key={item.id} value={item.id}>
                  {item.nome} ({item.focos.toLocaleString("pt-BR")} focos)
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Seletor de Município (ativo apenas quando há UF selecionada) */}
          <FormControl
            size="small"
            disabled={!filters.estadoId}
            sx={{
              minWidth: { xs: "100%", sm: 220 },
              flexGrow: 1,
            }}
          >
            <InputLabel
              id="select-municipio-label"
              sx={{
                color: QUEIMADAS_TOKENS.colors.textSecondary,
                "&.Mui-focused": { color: QUEIMADAS_TOKENS.colors.accentAmber },
              }}
            >
              Município
            </InputLabel>
            <Select
              labelId="select-municipio-label"
              id="select-municipio"
              value={filters.municipioId ?? "ALL"}
              label="Município"
              onChange={handleMunicipioSelect}
              sx={{
                minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated,
                "& .MuiOutlinedInput-notchedOutline": {
                  borderColor: QUEIMADAS_TOKENS.colors.borderSubtle,
                },
                "&:hover .MuiOutlinedInput-notchedOutline": {
                  borderColor: QUEIMADAS_TOKENS.colors.borderActive,
                },
                "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                  borderColor: QUEIMADAS_TOKENS.colors.accentAmber,
                },
                "& .MuiSvgIcon-root": { color: QUEIMADAS_TOKENS.colors.textSecondary },
              }}
            >
              <MenuItem value="ALL">
                <em>{filters.estadoId ? "Todos os Municípios do Estado" : "Selecione uma UF primeiro"}</em>
              </MenuItem>
              {loadingMunicipios && (
                <MenuItem disabled value="">
                  <CircularProgress size={16} sx={{ mr: 1 }} /> Carregando municípios…
                </MenuItem>
              )}
              {municipios.map((item) => (
                <MenuItem key={item.id} value={item.id}>
                  {item.nome} ({item.focos.toLocaleString("pt-BR")} focos)
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* Bloco 3: Ações de Retorno e Reset */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            flexWrap: "wrap",
          }}
        >
          {tipoTerritorio === "MUNICIPIO" && (
            <Button
              size="small"
              onClick={onVoltarEstado}
              sx={{
                minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
                px: 2,
                color: QUEIMADAS_TOKENS.colors.accentAmber,
                borderColor: "rgba(228, 71, 43, 0.30)",
                border: "1px solid",
                textTransform: "none",
                fontWeight: 600,
                "&:hover": {
                  backgroundColor: "rgba(228, 71, 43, 0.08)",
                },
                "&:focus-visible": {
                  outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                  outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                },
              }}
            >
              ← Voltar ao Estado
            </Button>
          )}

          {tipoTerritorio !== "BRASIL" && (
            <Button
              size="small"
              onClick={onVoltarBrasil}
              sx={{
                minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
                px: 2,
                color: QUEIMADAS_TOKENS.colors.textSecondary,
                borderColor: QUEIMADAS_TOKENS.colors.borderSubtle,
                border: "1px solid",
                textTransform: "none",
                fontWeight: 500,
                "&:hover": {
                  backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated,
                  color: QUEIMADAS_TOKENS.colors.textPrimary,
                },
                "&:focus-visible": {
                  outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                  outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                },
              }}
            >
              ← Visão Brasil
            </Button>
          )}

          {!isDefaultFilters && (
            <Button
              size="small"
              onClick={onResetFilters}
              sx={{
                minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
                px: 2,
                color: QUEIMADAS_TOKENS.colors.textMuted,
                textTransform: "none",
                fontWeight: 500,
                "&:hover": {
                  color: QUEIMADAS_TOKENS.colors.textPrimary,
                  textDecoration: "underline",
                },
                "&:focus-visible": {
                  outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                  outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                },
              }}
            >
              Redefinir Filtros
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  );
};
