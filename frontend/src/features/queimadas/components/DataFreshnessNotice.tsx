import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import type { AtualizacaoInfo, JanelaInfo } from "../model/queimadas";
import { QUEIMADAS_TOKENS } from "../queimadas.styles";
import { useQueimadasI18n } from "../queimadas-i18n";
import { ax } from "../../../theme";

export interface DataFreshnessNoticeProps {
  readonly atualizacao?: AtualizacaoInfo;
  readonly janela?: JanelaInfo;
  readonly isFetching?: boolean;
  readonly personalizado?: boolean;
}

export const DataFreshnessNotice: React.FC<DataFreshnessNoticeProps> = ({
  atualizacao,
  janela,
  isFetching,
  personalizado = false,
}) => {
  const { t, qt, formatDate, formatNumber } = useQueimadasI18n();
  const formatarData = (dataIso?: string): string => {
    if (!dataIso) return t("fires.noData");
    const data = new Date(`${dataIso}T00:00:00Z`);
    return Number.isNaN(data.getTime())
      ? dataIso
      : formatDate(data, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
  };
  const isDesatualizado = atualizacao?.desatualizado ?? false;
  const dataRef = formatarData(atualizacao?.competencia ?? atualizacao?.data);
  const dataInicio = formatarData(janela?.inicio);
  const dataFim = formatarData(janela?.fim);
  const coberturaIncompleta = janela?.completa === false;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, mb: 3 }}>
      {isDesatualizado && (
        <Alert
          severity="warning"
          icon={<WarningAmberRoundedIcon sx={{ color: ax.fireText }} />}
          sx={{
            backgroundColor: ax.bgAlt,
            color: ax.fireText,
            border: `1px solid ${ax.fireSolid}`,
            borderRadius: 2,
            "& .MuiAlert-icon": { alignItems: "center" },
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {qt("delayedData", "fires.localized.delayedData")}
          </Typography>
          <Typography variant="caption" sx={{ color: ax.fireText, display: "block", mt: 0.5 }}>
            {qt("delayedDataDescription", "fires.localized.delayedDataDescription", { date: dataRef })}
          </Typography>
        </Alert>
      )}

      {coberturaIncompleta && (
        <Alert
          severity="warning"
          icon={<WarningAmberRoundedIcon sx={{ color: ax.fireText }} />}
          sx={{
            backgroundColor: ax.bgAlt,
            color: ax.fireText,
            border: `1px solid ${ax.fireSolid}`,
            borderRadius: 2,
            "& .MuiAlert-icon": { alignItems: "center" },
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            {qt("partialCoverageTitle", "fires.localized.partialCoverageTitle")}
          </Typography>
          <Typography variant="caption" sx={{ color: ax.fireText, display: "block", mt: 0.5 }}>
            {qt("partialCoverageDescription", "fires.localized.partialCoverageDescription", {
              available: formatNumber(janela?.diasDisponiveis ?? 0),
              total: formatNumber(janela?.dias ?? 0),
            })}
          </Typography>
        </Alert>
      )}

      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
          px: 2,
          py: 1.25,
          borderRadius: 1.5,
          backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated,
          border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
        }}
      >
        <Box role="status" aria-live="polite" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <InfoOutlinedIcon sx={{ fontSize: 18, color: QUEIMADAS_TOKENS.colors.accentAmber }} />
          <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }}>
            {qt("analyzedPeriod", "fires.localized.analyzedPeriod")}:{" "}
            <Box component="span" sx={{ color: QUEIMADAS_TOKENS.colors.textPrimary, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
              {dataInicio} a {dataFim}
            </Box>{" "}
            ({personalizado
              ? qt("customPeriodSummary", "fires.localized.customPeriodSummary", { days: janela?.dias ?? 0 })
              : qt("rollingPeriodSummary", "fires.localized.rollingPeriodSummary", { days: janela?.dias ?? 30 })})
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {isFetching ? (
            <>
              <CircularProgress size={14} sx={{ color: QUEIMADAS_TOKENS.colors.accentAmber }} />
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.accentAmber, fontWeight: 600, letterSpacing: "0.02em" }}>
                {t("fires.localized.updating")}
              </Typography>
            </>
          ) : (
            <>
              <CheckCircleOutlineRoundedIcon sx={{ fontSize: 16, color: ax.accentText }} />
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
                {qt("syncedUntil", "fires.dataUpdated", { date: dataRef })}
              </Typography>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
};
