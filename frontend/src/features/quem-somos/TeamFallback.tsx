import React from "react";
import { Box, Paper, Stack, Typography } from "@mui/material";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import GavelOutlinedIcon from "@mui/icons-material/GavelOutlined";
import { useI18n } from "../../i18n/useI18n";
import { ax, tint } from "../../theme";

interface TeamFallbackProps {
  title?: string;
  description?: string;
}

/**
 * TeamFallback
 * Estado neutro institucional exibido quando fotos ou autorizações de equipe estão em homologação.
 * Conforme AC-003, NÃO renderiza avatares humanos genéricos, nomes fictícios ou cargos simulados.
 */
export const TeamFallback: React.FC<TeamFallbackProps> = ({ title, description }) => {
  const { messages } = useI18n();
  const localized = messages.about.localized;
  return (
    <Paper
      role="status"
      aria-live="polite"
      elevation={0}
      sx={{
        p: { xs: 3.5, sm: 4.5 },
        borderRadius: 3,
        border: "1px dashed",
        borderColor: ax.border,
        bgcolor: ax.bgAlt,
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
              bgcolor: tint(ax.borderStrong, 12),
              color: ax.textMuted,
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
              color: ax.textSubtle,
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
          {title ?? localized.teamFallbackTitle}
        </Typography>

        <Typography
          variant="body2"
          sx={{
            color: "text.secondary",
            lineHeight: 1.6,
            maxWidth: "760px",
          }}
        >
          {description ?? localized.teamFallbackDescription}
        </Typography>

        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 1,
            px: 2,
            py: 1,
            borderRadius: 1.5,
            bgcolor: ax.surface,
            border: "1px solid",
            borderColor: ax.border,
          }}
        >
          <GavelOutlinedIcon aria-hidden="true" sx={{ fontSize: 16, color: ax.textSubtle }} />
          <Typography variant="caption" sx={{ color: ax.textMuted, fontWeight: 600 }}>
            {localized.teamFallbackBadge}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
};

export default TeamFallback;
