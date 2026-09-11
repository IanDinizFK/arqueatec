import React, { useState } from "react";
import { Box, Paper, Stack, Typography, alpha } from "@mui/material";
import VideocamOutlinedIcon from "@mui/icons-material/VideocamOutlined";
import ErrorOutlineOutlinedIcon from "@mui/icons-material/ErrorOutlineOutlined";
import type { FieldMediaConfig } from "./field-records";

interface FieldMediaProps {
  media?: FieldMediaConfig;
  approvalState?: "approved";
}

/**
 * FieldMedia
 * Renderiza mídia de campo condicionalmente.
 * Atende a:
 * - AC-004: Título, descrição, crédito, alternativa textual e comportamento de falha seguro.
 * - AC-005: Só renderiza se todos os metadados estiverem completos e aprovados; nunca exibe iframe vazio ou VIDEO_ID.
 * - AC-006: Acessibilidade e legibilidade sem depender apenas de visualização.
 */
export const FieldMedia: React.FC<FieldMediaProps> = ({ media, approvalState }) => {
  const [hasError, setHasError] = useState(false);

  // Validação estrita de metadados antes de qualquer tentativa de renderização
  if (
    !media ||
    approvalState !== "approved" ||
    !media.url ||
    media.url.includes("VIDEO_ID") ||
    media.url.includes("placeholder") ||
    !media.title ||
    !media.description ||
    !media.credit
  ) {
    return null;
  }

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, sm: 3.5 },
        borderRadius: 3,
        border: "1px solid",
        borderColor: "#e2e8f0",
        bgcolor: "#f8fafc",
        mt: 3,
      }}
    >
      <Stack spacing={2}>
        {/* Cabeçalho de Mídia com Crédito */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          alignItems={{ xs: "flex-start", sm: "center" }}
          justifyContent="space-between"
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <VideocamOutlinedIcon aria-hidden="true" sx={{ color: "primary.main", fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "text.primary" }}>
              {media.title}
            </Typography>
          </Box>
          <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 500 }}>
            Registro e crédito: {media.credit}
          </Typography>
        </Stack>

        {/* Player ou Fallback de Falha */}
        {hasError ? (
          <Box
            role="alert"
            sx={{
              p: 3,
              borderRadius: 2,
              bgcolor: alpha("#ef4444", 0.06),
              border: "1px solid",
              borderColor: alpha("#ef4444", 0.25),
              display: "flex",
              alignItems: "flex-start",
              gap: 2,
            }}
          >
            <ErrorOutlineOutlinedIcon aria-hidden="true" sx={{ color: "error.main", mt: 0.25 }} />
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "error.dark", mb: 0.5 }}>
                Vídeo temporariamente indisponível no provedor
              </Typography>
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                A gravação não pôde ser carregada. Consulte o resumo descritivo abaixo para compreender o ensaio.
              </Typography>
            </Box>
          </Box>
        ) : (
          <Box
            sx={{
              width: "100%",
              aspectRatio: "16 / 9",
              borderRadius: 2,
              overflow: "hidden",
              bgcolor: "#000000",
              position: "relative",
            }}
          >
            <Box
              component="iframe"
              src={media.url}
              title={media.title}
              aria-label={media.title}
              onError={() => setHasError(true)}
              sx={{
                width: "100%",
                height: "100%",
                border: 0,
              }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </Box>
        )}

        {/* Alternativa Textual Completa Obrigatória (AC-004 e AC-006) */}
        <Box
          sx={{
            p: 2,
            borderRadius: 1.5,
            bgcolor: "#ffffff",
            border: "1px solid",
            borderColor: "#e2e8f0",
          }}
        >
          <Typography variant="caption" component="span" sx={{ fontWeight: 700, color: "text.primary", display: "block", mb: 0.5 }}>
            Alternativa Textual do Registro Audiovisual:
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary", lineHeight: 1.6 }}>
            {media.description}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
};

export default FieldMedia;
