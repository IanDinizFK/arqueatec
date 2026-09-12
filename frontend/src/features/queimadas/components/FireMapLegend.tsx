import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { QUEIMADAS_TOKENS } from "../queimadas.styles";

export const FireMapLegend: React.FC = () => {
  const faixas = [
    { label: "1 a 10 (Baixo)", color: QUEIMADAS_TOKENS.colors.severity.baixo.color },
    { label: "11 a 50 (Moderado)", color: QUEIMADAS_TOKENS.colors.severity.moderado.color },
    { label: "51 a 200 (Elevado)", color: QUEIMADAS_TOKENS.colors.severity.elevado.color },
    { label: "201 a 500 (Crítico)", color: QUEIMADAS_TOKENS.colors.severity.critico.color },
    { label: "> 500 (Extremo)", color: QUEIMADAS_TOKENS.colors.severity.extremo.color },
    { label: "0 focos", color: QUEIMADAS_TOKENS.colors.severity.zero.color },
  ];

  return (
    <Box
      component="aside"
      aria-label="Legenda de severidade de focos de calor"
      sx={{
        backgroundColor: "rgba(17, 24, 39, 0.92)",
        backdropFilter: "blur(8px)",
        border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
        borderRadius: 1.5,
        p: 1.5,
        boxShadow: "0 4px 16px rgba(0, 0, 0, 0.4)",
        maxWidth: 220,
      }}
    >
      <Typography
        variant="caption"
        sx={{
          color: QUEIMADAS_TOKENS.colors.textSecondary,
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.05em",
          display: "block",
          mb: 1,
        }}
      >
        Incidência de Focos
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
                border: "1px solid rgba(0,0,0,0.2)",
                flexShrink: 0,
              }}
            />
            <Typography
              variant="caption"
              sx={{
                color: QUEIMADAS_TOKENS.colors.textPrimary,
                fontSize: "0.75rem",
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
