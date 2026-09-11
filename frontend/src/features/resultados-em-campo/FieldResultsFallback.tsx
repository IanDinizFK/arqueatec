import React from "react";
import { Box, Paper, Stack, Typography } from "@mui/material";
import HourglassEmptyOutlinedIcon from "@mui/icons-material/HourglassEmptyOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

interface FieldResultsFallbackProps {
  title?: string;
  description?: string;
  eyebrow?: string;
}

/**
 * FieldResultsFallback
 * Estado editorial neutro exibido quando não há mídia aprovada ou para registros pendentes.
 * Conforme AC-003 e AC-005, NUNCA renderiza iframe vazio, VIDEO_ID, thumbnail fictícia
 * ou player simulado.
 */
export const FieldResultsFallback: React.FC<FieldResultsFallbackProps> = ({
  title = "Registros Audiovisuais e Novos Protocolos em Validação",
  description = "Filmagens em campo (incluindo ensaios em canaviais e áreas de palhada) e relatórios instrumentados passam por análise de integridade técnica e autorização prévia da equipe Arqueatec antes da disponibilização pública.",
  eyebrow = "Homologação Editorial em Andamento",
}) => {
  return (
    <Paper
      role="status"
      aria-live="polite"
      elevation={0}
      sx={{
        p: { xs: 3.5, sm: 4.5 },
        borderRadius: 3,
        border: "1px dashed",
        borderColor: "#cbd5e1",
        bgcolor: "#f8fafc",
      }}
    >
      <Stack spacing={2} alignItems="flex-start">
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "rgba(100, 116, 139, 0.12)",
              color: "#475569",
            }}
          >
            <HourglassEmptyOutlinedIcon aria-hidden="true" sx={{ fontSize: 20 }} />
          </Box>
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#64748b",
            }}
          >
            {eyebrow}
          </Typography>
        </Box>

        <Typography
          variant="h3"
          component="h3"
          sx={{
            fontSize: "1.25rem",
            fontWeight: 700,
            color: "text.primary",
            lineHeight: 1.3,
            textWrap: "balance",
          }}
        >
          {title}
        </Typography>

        <Typography
          variant="body2"
          sx={{
            color: "text.secondary",
            lineHeight: 1.6,
            maxWidth: "760px",
            textWrap: "pretty",
          }}
        >
          {description}
        </Typography>

        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 1,
            px: 2,
            py: 1,
            borderRadius: 1.5,
            bgcolor: "#ffffff",
            border: "1px solid",
            borderColor: "#e2e8f0",
          }}
        >
          <LockOutlinedIcon aria-hidden="true" sx={{ fontSize: 16, color: "#64748b" }} />
          <Typography variant="caption" sx={{ color: "#475569", fontWeight: 600 }}>
            Publicação condicionada à homologação técnica formal (AC-005)
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
};

export default FieldResultsFallback;
