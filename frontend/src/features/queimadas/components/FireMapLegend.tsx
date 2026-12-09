import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { QUEIMADAS_TOKENS } from "../queimadas.styles";
import { useQueimadasI18n } from "../queimadas-i18n";
import { ax, tint } from "../../../theme";

export const FireMapLegend: React.FC = () => {
  const { qt } = useQueimadasI18n();
  const faixas = [
    { label: qt("legendLow", "fires.localized.legendLow"), color: QUEIMADAS_TOKENS.colors.severity.baixo.color },
    { label: qt("legendModerate", "fires.localized.legendModerate"), color: QUEIMADAS_TOKENS.colors.severity.moderado.color },
    { label: qt("legendHigh", "fires.localized.legendHigh"), color: QUEIMADAS_TOKENS.colors.severity.elevado.color },
    { label: qt("legendCritical", "fires.localized.legendCritical"), color: QUEIMADAS_TOKENS.colors.severity.critico.color },
    { label: qt("legendExtreme", "fires.localized.legendExtreme"), color: QUEIMADAS_TOKENS.colors.severity.extremo.color },
    { label: qt("legendZero", "fires.localized.legendZero"), color: QUEIMADAS_TOKENS.colors.severity.zero.color },
  ];

  return (
    <Box
      component="aside"
      aria-label={qt("legendAria", "fires.legend")}
      sx={{
        backgroundColor: tint(ax.surface, 96),
        backdropFilter: "blur(12px)",
        border: `1px solid ${ax.border}`,
        borderRadius: 2,
        p: 1.75,
        boxShadow: `0 8px 24px ${ax.shadow}, 0 2px 6px ${ax.shadow}`,
        maxWidth: 240,
      }}
    >
      <Typography
        variant="caption"
        sx={{
          color: QUEIMADAS_TOKENS.colors.textSecondary,
          fontWeight: 800,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          fontSize: "0.72rem",
          display: "block",
          mb: 1,
        }}
      >
        {qt("legendTitle", "fires.legend")}
      </Typography>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
        {faixas.map((f) => (
          <Box key={f.label} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Box
              sx={{
                width: 14,
                height: 14,
                borderRadius: "3px",
                backgroundColor: f.color,
                border: `1px solid ${ax.border}`,
                boxShadow: `0 1px 2px ${ax.shadow}`,
                flexShrink: 0,
              }}
            />
            <Typography
              variant="caption"
              sx={{
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                fontSize: "0.75rem",
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {f.label}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
};
