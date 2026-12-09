import React, { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select, { type SelectChangeEvent } from "@mui/material/Select";
import Typography from "@mui/material/Typography";
import ButtonGroup from "@mui/material/ButtonGroup";
import CircularProgress from "@mui/material/CircularProgress";
import TextField from "@mui/material/TextField";
import {
  JANELAS_DIAS_VALIDAS,
  type JanelaDias,
  type QueimadasFiltersState,
  type TipoTerritorio,
} from "../model/queimadas";
import { QUEIMADAS_TOKENS } from "../queimadas.styles";
import { useQueimadasEstados, useQueimadasMunicipios } from "../hooks/useQueimadasQueries";
import { useQueimadasI18n } from "../queimadas-i18n";
import { ax, tint } from "../../../theme";

export interface QueimadasFilterBarProps {
  readonly filters: QueimadasFiltersState;
  readonly tipoTerritorio: TipoTerritorio;
  readonly territorioId?: string;
  readonly isDefaultFilters: boolean;
  readonly onJanelaChange: (janela: JanelaDias) => void;
  readonly onPeriodoPersonalizadoChange: (dataInicio: string, dataFim: string) => void;
  readonly onEstadoChange: (estadoId?: string) => void;
  readonly onMunicipioChange: (municipioId?: string) => void;
  readonly onVoltarBrasil: () => void;
  readonly onVoltarEstado: () => void;
  readonly onResetFilters: () => void;
  readonly ultimaDataDisponivel?: string;
}

const UM_DIA_MS = 86_400_000;

function hojeIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function deslocarDias(dataIso: string, dias: number): string {
  const data = new Date(`${dataIso}T00:00:00Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

export const QueimadasFilterBar: React.FC<QueimadasFilterBarProps> = ({
  filters,
  tipoTerritorio,
  isDefaultFilters,
  onJanelaChange,
  onPeriodoPersonalizadoChange,
  onEstadoChange,
  onMunicipioChange,
  onVoltarBrasil,
  onVoltarEstado,
  onResetFilters,
  ultimaDataDisponivel,
}) => {
  const { t, qt, formatNumber, formatDate } = useQueimadasI18n();

  const labelsJanela: Record<JanelaDias, string> = {
    1: qt("window24h", "fires.localized.rollingPeriodSummary", { days: 1 }),
    30: qt("window30d", "fires.localized.rollingPeriodSummary", { days: 30 }),
    90: qt("window90d", "fires.localized.rollingPeriodSummary", { days: 90 }),
    180: qt("window180d", "fires.localized.rollingPeriodSummary", { days: 180 }),
    365: qt("window365d", "fires.localized.rollingPeriodSummary", { days: 365 }),
  };

  const dataMaxima = (ultimaDataDisponivel ?? hojeIso()).slice(0, 10);
  const dataMinima = deslocarDias(dataMaxima, -364);
  const periodoPersonalizadoAtivo = Boolean(filters.dataInicio && filters.dataFim);
  const [personalizadoAberto, setPersonalizadoAberto] = useState(periodoPersonalizadoAtivo);
  const [dataInicio, setDataInicio] = useState(filters.dataInicio ?? deslocarDias(dataMaxima, -29));
  const [dataFim, setDataFim] = useState(filters.dataFim ?? dataMaxima);

  useEffect(() => {
    if (filters.dataInicio && filters.dataFim) {
      setDataInicio(filters.dataInicio);
      setDataFim(filters.dataFim);
      setPersonalizadoAberto(true);
    }
  }, [filters.dataInicio, filters.dataFim]);

  useEffect(() => {
    if (!periodoPersonalizadoAtivo && personalizadoAberto) {
      setDataInicio((atual) => atual > dataMaxima || atual < dataMinima ? deslocarDias(dataMaxima, -29) : atual);
      setDataFim((atual) => atual > dataMaxima || atual < dataMinima ? dataMaxima : atual);
    }
  }, [dataMaxima, dataMinima, periodoPersonalizadoAtivo, personalizadoAberto]);

  const formatarDataCurta = (iso: string) => {
    try {
      const d = new Date(`${iso}T00:00:00Z`);
      return formatDate(d, { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" });
    } catch {
      return iso.split("-").reverse().join("/");
    }
  };

  const erroPeriodo = useMemo(() => {
    if (!dataInicio || !dataFim) return qt("filterErrTwoDates", "fires.localized.invalidPeriod");
    if (dataInicio > dataFim) return qt("filterErrStartAfterEnd", "fires.localized.invalidPeriod");
    if (dataInicio < dataMinima || dataFim > dataMaxima) {
      return qt("filterErrRange", "fires.localized.invalidPeriod", {
        min: formatarDataCurta(dataMinima),
        max: formatarDataCurta(dataMaxima),
      });
    }
    const dias = Math.floor((Date.parse(`${dataFim}T00:00:00Z`) - Date.parse(`${dataInicio}T00:00:00Z`)) / UM_DIA_MS) + 1;
    if (dias > 365) return qt("filterErrMaxDays", "fires.localized.invalidPeriod");
    return undefined;
  }, [dataFim, dataInicio, dataMaxima, dataMinima, qt]);

  const { data: estadosData, isLoading: loadingEstados } = useQueimadasEstados(
    filters.janelaDias, filters.dataInicio, filters.dataFim
  );
  const { data: municipiosData, isLoading: loadingMunicipios } = useQueimadasMunicipios(
    filters.estadoId,
    filters.janelaDias,
    filters.dataInicio,
    filters.dataFim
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
      aria-label={t("fires.localized.filtersLabel")}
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
            {qt("temporalWindow", "fires.localized.rollingWindow")}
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
              const isSelected = !periodoPersonalizadoAtivo && filters.janelaDias === dias;
              return (
                <Button
                  key={dias}
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={qt("rollingWindowAria", "fires.localized.rollingWindow", { window: labelsJanela[dias] })}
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
                  {labelsJanela[dias]}
                </Button>
              );
            })}
            <Button
              role="radio"
              aria-checked={periodoPersonalizadoAtivo}
              aria-expanded={personalizadoAberto}
              aria-controls="filtro-periodo-personalizado"
              onClick={() => setPersonalizadoAberto((aberto) => !aberto)}
              sx={{
                minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
                px: 2,
                fontWeight: periodoPersonalizadoAtivo ? 700 : 500,
                color: periodoPersonalizadoAtivo
                  ? QUEIMADAS_TOKENS.colors.textInverse
                  : QUEIMADAS_TOKENS.colors.textPrimary,
                backgroundColor: periodoPersonalizadoAtivo
                  ? QUEIMADAS_TOKENS.colors.accentAmber
                  : QUEIMADAS_TOKENS.colors.surfaceElevated,
                "&:hover": {
                  backgroundColor: periodoPersonalizadoAtivo
                    ? QUEIMADAS_TOKENS.colors.accentAmberHover
                    : QUEIMADAS_TOKENS.colors.surfaceHover,
                },
                "&:focus-visible": {
                  outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                  outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                },
              }}
            >
              {t("fires.localized.customPeriod")}
            </Button>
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
              {t("fires.localized.state")}
            </InputLabel>
            <Select
              labelId="select-estado-label"
              id="select-estado"
              value={filters.estadoId ?? "BR"}
              label={t("fires.localized.state")}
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
                <em>{t("fires.localized.allBrazil")}</em>
              </MenuItem>
              {loadingEstados && (
                <MenuItem disabled value="">
                  <CircularProgress size={16} sx={{ mr: 1 }} /> {t("fires.localized.loadingStates")}
                </MenuItem>
              )}
              {estados.map((item) => (
                <MenuItem key={item.id} value={item.id}>
                  {item.nome} ({formatNumber(item.focos)} {qt("fireCountLabel", "fires.localized.mapStatusTerritory")})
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
              {t("fires.localized.municipality")}
            </InputLabel>
            <Select
              labelId="select-municipio-label"
              id="select-municipio"
              value={filters.municipioId ?? "ALL"}
              label={t("fires.localized.municipality")}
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
                <em>{filters.estadoId ? t("fires.localized.allMunicipalities") : t("fires.localized.selectStateFirst")}</em>
              </MenuItem>
              {loadingMunicipios && (
                <MenuItem disabled value="">
                  <CircularProgress size={16} sx={{ mr: 1 }} /> {t("fires.localized.loadingMunicipalities")}
                </MenuItem>
              )}
              {municipios.map((item) => (
                <MenuItem key={item.id} value={item.id}>
                  {item.nome} ({formatNumber(item.focos)} {qt("fireCountLabel", "fires.localized.mapStatusTerritory")})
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
                borderColor: tint(ax.danger, 30),
                border: "1px solid",
                textTransform: "none",
                fontWeight: 600,
                "&:hover": {
                  backgroundColor: tint(ax.danger, 8),
                },
                "&:focus-visible": {
                  outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                  outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
                },
              }}
            >
              {t("fires.localized.backToState")}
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
              {t("fires.localized.backToBrazil")}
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
              {t("fires.reset")}
            </Button>
          )}
        </Box>
      </Box>
      {personalizadoAberto && (
        <Box
          id="filtro-periodo-personalizado"
          sx={{
            mt: 2.5,
            pt: 2.5,
            borderTop: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            gap: 2,
          }}
        >
          <TextField
            label={t("fires.localized.startDate")}
            type="date"
            size="small"
            value={dataInicio}
            onChange={(event) => setDataInicio(event.target.value)}
            error={Boolean(erroPeriodo)}
            slotProps={{ htmlInput: { min: dataMinima, max: dataMaxima } }}
            sx={{ minWidth: { xs: "100%", sm: 190 } }}
          />
          <TextField
            label={t("fires.localized.endDate")}
            type="date"
            size="small"
            value={dataFim}
            onChange={(event) => setDataFim(event.target.value)}
            error={Boolean(erroPeriodo)}
            slotProps={{ htmlInput: { min: dataMinima, max: dataMaxima } }}
            sx={{ minWidth: { xs: "100%", sm: 190 } }}
          />
          <Button
            variant="contained"
            disabled={Boolean(erroPeriodo)}
            onClick={() => onPeriodoPersonalizadoChange(dataInicio, dataFim)}
            sx={{
              minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
              backgroundColor: QUEIMADAS_TOKENS.colors.accentAmber,
              "&:hover": { backgroundColor: QUEIMADAS_TOKENS.colors.accentAmberHover },
            }}
          >
            {t("fires.localized.applyPeriod")}
          </Button>
          <Typography
            role={erroPeriodo ? "alert" : undefined}
            variant="caption"
            sx={{ width: "100%", color: erroPeriodo ? "error.main" : QUEIMADAS_TOKENS.colors.textSecondary }}
          >
            {erroPeriodo ?? qt("filterPeriodHelp", "fires.localized.invalidPeriod", {
              min: formatarDataCurta(dataMinima),
              max: formatarDataCurta(dataMaxima),
            })}
          </Typography>
        </Box>
      )}
    </Box>
  );
};
