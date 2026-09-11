import React from "react";
import { Box, Paper, Stack, Typography } from "@mui/material";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import GavelOutlinedIcon from "@mui/icons-material/GavelOutlined";

interface TeamFallbackProps {
  title?: string;
  description?: string;
}

/**
 * TeamFallback
 * Estado neutro institucional exibido quando fotos ou autorizações de equipe estão em homologação.
 * Conforme AC-003, NÃO renderiza avatares humanos genéricos, nomes fictícios ou cargos simulados.
 */
export const TeamFallback: React.FC<TeamFallbackProps> = ({
  title = "Corpo Técnico e Liderança em Registro Institucional",
  description = "Os perfis executivos, conselho científico e pesquisadores da Arqueatec passam por atualização de dados cadastrais e termo formal de autorização de imagem antes da publicação no portal oficial.",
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
              width: 38,
              height: 38,
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "rgba(100, 116, 139, 0.12)",
              color: "#475569",
            }}
          >
            <GroupsOutlinedIcon aria-hidden="true" sx={{ fontSize: 22 }} />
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
            Governança & Equipe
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
          <GavelOutlinedIcon aria-hidden="true" sx={{ fontSize: 16, color: "#64748b" }} />
          <Typography variant="caption" sx={{ color: "#475569", fontWeight: 600 }}>
            Conformidade com LGPD e autorização prévia de uso de imagem (AC-002 e AC-003)
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
};

export default TeamFallback;
