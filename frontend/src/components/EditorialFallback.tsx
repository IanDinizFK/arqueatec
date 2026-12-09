import React from "react";
import { Box, Typography, Stack } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { ax } from "../theme";

export interface EditorialFallbackProps {
  readonly title: string;
  readonly message: string;
  readonly eyebrow?: string;
  readonly id?: string;
}

/**
 * EditorialFallback
 * Componente neutro que comunica com transparência a ausência temporária
 * de dados, vídeos, mapas ou certificados pendentes de homologação editorial.
 * Atende ao AC-005: sem números simulados, sem iframes vazios ou placeholders enganosos.
 */
export const EditorialFallback: React.FC<EditorialFallbackProps> = ({
  title,
  message,
  eyebrow,
  id,
}) => {
  return (
    <Box
      id={id}
      role="status"
      aria-live="polite"
      sx={{
        p: { xs: 3, sm: 4 },
        borderRadius: 2,
        border: "1px solid",
        borderColor: "divider",
        bgcolor: ax.bgAlt, // slate-50 neutro
        color: "text.primary",
      }}
    >
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="flex-start">
        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            p: 1,
            borderRadius: "50%",
            bgcolor: ax.surfaceSunken, // slate-200
            color: ax.textMuted, // slate-600 (contraste alto)
            flexShrink: 0,
          }}
        >
          <InfoOutlinedIcon aria-hidden="true" fontSize="small" />
        </Box>

        <Stack spacing={0.75} sx={{ flex: 1 }}>
          {eyebrow && (
            <Typography
              variant="caption"
              component="span"
              sx={{
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "text.secondary",
              }}
            >
              {eyebrow}
            </Typography>
          )}

          <Typography
            variant="subtitle1"
            component="h3"
            sx={{
              fontWeight: 600,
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
              textWrap: "pretty",
            }}
          >
            {message}
          </Typography>
        </Stack>
      </Stack>
    </Box>
  );
};

export default EditorialFallback;
