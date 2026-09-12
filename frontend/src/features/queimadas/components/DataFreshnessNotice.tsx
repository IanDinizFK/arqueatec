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
import { formatarData, formatarNumero } from "../utils/formatters";

export interface DataFreshnessNoticeProps {
  readonly atualizacao?: AtualizacaoInfo;
  readonly janela?: JanelaInfo;
  readonly isFetching?: boolean;
}

export const DataFreshnessNotice: React.FC<DataFreshnessNoticeProps> = ({
  atualizacao,
  janela,
  isFetching,
}) => {
  const isDesatualizado = atualizacao?.desatualizado ?? false;
  const dataRef = formatarData(atualizacao?.competencia ?? atualizacao?.data);
  const dataInicio = formatarData(janela?.inicio);
  const dataFim = formatarData(janela?.fim);
  const coberturaIncompleta = janela?.completa === false;

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
        mb: 3,
      }}
    >
      {/* Alerta explícito de defasagem (AC-007) sem depender apenas de cor */}
      {isDesatualizado && (
        <Alert
          severity="warning"
          icon={<WarningAmberRoundedIcon sx={{ color: "#B45309" }} />}
          sx={{
            backgroundColor: "#FFF7ED",
            color: "#7C2D12",
            border: "1px solid #FED7AA",
            borderRadius: 2,
            "& .MuiAlert-icon": { alignItems: "center" },
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Dados com defasagem temporária de ingestão governamental
          </Typography>
          <Typography variant="caption" sx={{ color: "#9A3412", display: "block", mt: 0.5 }}>
            A base oficial de satélites não disponibilizou dados das últimas 48 horas para este
            território. Exibindo os últimos dados públicos consolidados processados até {dataRef}.
          </Typography>
        </Alert>
      )}

      {coberturaIncompleta && (
        <Alert
          severity="warning"
          icon={<WarningAmberRoundedIcon sx={{ color: "#B45309" }} />}
          sx={{
            backgroundColor: "#FFF7ED",
            color: "#7C2D12",
            border: "1px solid #FED7AA",
            borderRadius: 2,
            "& .MuiAlert-icon": { alignItems: "center" },
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            Histórico em recomposição — resultados parciais
          </Typography>
          <Typography variant="caption" sx={{ color: "#9A3412", display: "block", mt: 0.5 }}>
            {formatarNumero(janela?.diasDisponiveis ?? 0)} de {formatarNumero(janela?.dias ?? 0)} dias
            oficiais já foram processados. Totais, médias, gráficos e rankings desta janela podem
            aumentar até a carga histórica terminar.
          </Typography>
        </Alert>
      )}

      {/* Faixa de metadados: datas efetivas da janela e status de sincronização */}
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
        {/* Janela temporal efetiva (AC-002) */}
        <Box
          role="status"
          aria-live="polite"
          sx={{ display: "flex", alignItems: "center", gap: 1 }}
        >
          <InfoOutlinedIcon sx={{ fontSize: 18, color: QUEIMADAS_TOKENS.colors.accentAmber }} />
          <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }}>
            Período analisado:{" "}
            <Box
              component="span"
              sx={{
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {dataInicio} a {dataFim}
            </Box>{" "}
            ({janela?.dias ?? 30} dias móveis)
          </Typography>
        </Box>

        {/* Status de sincronização com indicador duplo (texto + ícone) */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {isFetching ? (
            <>
              <CircularProgress size={14} sx={{ color: QUEIMADAS_TOKENS.colors.accentAmber }} />
              <Typography
                variant="caption"
                sx={{
                  color: QUEIMADAS_TOKENS.colors.accentAmber,
                  fontWeight: 600,
                  letterSpacing: "0.02em",
                }}
              >
                Atualizando consulta…
              </Typography>
            </>
          ) : (
            <>
              <CheckCircleOutlineRoundedIcon sx={{ fontSize: 16, color: "#10B981" }} />
              <Typography variant="caption" sx={{ color: QUEIMADAS_TOKENS.colors.textMuted }}>
                Sincronizado até:{" "}
                <Box
                  component="span"
                  sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, fontWeight: 500 }}
                >
                  {dataRef}
                </Box>
              </Typography>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
};
