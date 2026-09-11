import React from "react";
import { Box, Chip, Divider, Paper, Stack, Typography, alpha } from "@mui/material";
import LandscapeOutlinedIcon from "@mui/icons-material/LandscapeOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import type { FieldRecord } from "./field-records";
import { KIND_LABELS } from "./field-records";
import { FieldMedia } from "./FieldMedia";
import useReveal from "../../hooks/useReveal";

interface FieldRecordCardProps {
  record: FieldRecord;
}

/**
 * FieldRecordCard
 * Apresenta o protocolo experimental rigorosamente ANTES do resultado comunicado,
 * com efeitos de revelação suave e zoom documental na foto.
 * Atende a AC-001, AC-002 e AC-006.
 */
export const FieldRecordCard: React.FC<FieldRecordCardProps> = ({ record }) => {
  const { ref: cardRef, isVisible } = useReveal<HTMLDivElement>({ threshold: 0.1 });
  const kindMeta = KIND_LABELS[record.kind] || {
    label: "Registro de Campo",
    description: "Protocolo técnico de aplicação.",
  };

  const headingId = `record-heading-${record.id}`;

  return (
    <Paper
      ref={cardRef}
      component="article"
      aria-labelledby={headingId}
      elevation={0}
      sx={{
        p: { xs: 3, sm: 4, md: 5 },
        borderRadius: 3.5,
        border: "1px solid",
        borderColor: "#e2e8f0",
        bgcolor: "#ffffff",
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "none" : "translateY(24px)",
        transition:
          "opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.25s ease, box-shadow 0.25s ease",
        "&:hover": {
          borderColor: "primary.light",
          boxShadow: "0 14px 34px -5px rgba(0, 0, 0, 0.08)",
          transform: isVisible ? "translateY(-3px)" : undefined,
          "& .field-photo-img": {
            transform: "scale(1.025)",
          },
        },
        "@media (prefers-reduced-motion: reduce)": {
          opacity: 1,
          transform: "none !important",
          transition: "none",
          "&:hover": {
            transform: "none",
          },
        },
      }}
    >
      <Stack spacing={3}>
        {/* Cabeçalho do Card: Categoria com Badge + Descrição da Categoria */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          alignItems={{ xs: "flex-start", sm: "center" }}
          justifyContent="space-between"
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
            <Chip
              icon={<VerifiedOutlinedIcon aria-hidden="true" sx={{ fontSize: "1rem !important" }} />}
              label={kindMeta.label}
              size="small"
              sx={{
                fontWeight: 700,
                fontSize: "0.8125rem",
                bgcolor:
                  record.kind === "demonstration"
                    ? alpha("#1976d2", 0.08)
                    : record.kind === "test"
                    ? alpha("#059669", 0.08)
                    : alpha("#d97706", 0.08),
                color:
                  record.kind === "demonstration"
                    ? "primary.main"
                    : record.kind === "test"
                    ? "#059669"
                    : "#d97706",
                border: "1px solid",
                borderColor:
                  record.kind === "demonstration"
                    ? alpha("#1976d2", 0.2)
                    : record.kind === "test"
                    ? alpha("#059669", 0.2)
                    : alpha("#d97706", 0.2),
              }}
            />
            <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 500 }}>
              {kindMeta.description}
            </Typography>
          </Box>

          <Typography
            variant="caption"
            sx={{
              color: "#64748b",
              fontWeight: 600,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            {record.sourceLabel}
          </Typography>
        </Stack>

        {/* Título do Registro */}
        <Typography
          id={headingId}
          variant="h3"
          component="h3"
          sx={{
            fontSize: { xs: "1.35rem", sm: "1.6rem" },
            fontWeight: 700,
            color: "text.primary",
            lineHeight: 1.3,
            textWrap: "balance",
          }}
        >
          {record.title}
        </Typography>

        <Divider sx={{ my: 0.5 }} />

        {/* Bloco de Protocolo: Cenário, Método e Limitações (apresentados antes do resultado) */}
        <Stack spacing={2.5}>
          <Typography
            variant="caption"
            component="span"
            sx={{
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "#475569",
            }}
          >
            Protocolo de Campo Aplicado
          </Typography>

          {/* Cenário */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: 2,
              bgcolor: "#f8fafc",
              border: "1px solid",
              borderColor: "#e2e8f0",
              display: "flex",
              alignItems: "flex-start",
              gap: 2,
            }}
          >
            <LandscapeOutlinedIcon
              aria-hidden="true"
              sx={{ color: "primary.main", fontSize: 22, mt: 0.25, flexShrink: 0 }}
            />
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "text.primary", mb: 0.5 }}>
                Cenário & Condições do Terreno
              </Typography>
              <Typography variant="body2" sx={{ color: "text.secondary", lineHeight: 1.6, textWrap: "pretty" }}>
                {record.scenario}
              </Typography>
            </Box>
          </Box>

          {/* Método */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: 2,
              bgcolor: "#f8fafc",
              border: "1px solid",
              borderColor: "#e2e8f0",
              display: "flex",
              alignItems: "flex-start",
              gap: 2,
            }}
          >
            <AssignmentOutlinedIcon
              aria-hidden="true"
              sx={{ color: "primary.main", fontSize: 22, mt: 0.25, flexShrink: 0 }}
            />
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "text.primary", mb: 0.5 }}>
                Método de Aplicação
              </Typography>
              <Typography variant="body2" sx={{ color: "text.secondary", lineHeight: 1.6, textWrap: "pretty" }}>
                {record.method}
              </Typography>
            </Box>
          </Box>

          {/* Limitações Técnicas / Escopo */}
          <Box
            sx={{
              p: 2.5,
              borderRadius: 2,
              bgcolor: alpha("#f59e0b", 0.05), // Amber 500 sutil
              border: "1px solid",
              borderColor: alpha("#f59e0b", 0.25),
              display: "flex",
              alignItems: "flex-start",
              gap: 2,
            }}
          >
            <WarningAmberOutlinedIcon
              aria-hidden="true"
              sx={{ color: "#d97706", fontSize: 22, mt: 0.25, flexShrink: 0 }}
            />
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#92400e", mb: 0.5 }}>
                Limitações e Condições de Interpretação
              </Typography>
              <Typography variant="body2" sx={{ color: "#78350f", lineHeight: 1.6, textWrap: "pretty" }}>
                {record.limitations}
              </Typography>
            </Box>
          </Box>
        </Stack>

        {/* Resultado Comunicado */}
        {record.resultDescription && (
          <Box
            sx={{
              p: 2.5,
              borderRadius: 2,
              bgcolor: alpha("#10b981", 0.06), // Emerald sutil
              border: "1px solid",
              borderColor: alpha("#10b981", 0.3),
              display: "flex",
              alignItems: "flex-start",
              gap: 2,
            }}
          >
            <CheckCircleOutlineRoundedIcon
              aria-hidden="true"
              sx={{ color: "#059669", fontSize: 22, mt: 0.25, flexShrink: 0 }}
            />
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#065f46", mb: 0.5 }}>
                Resultado Observado em Campo
              </Typography>
              <Typography variant="body2" sx={{ color: "#044e3a", lineHeight: 1.6, textWrap: "pretty" }}>
                {record.resultDescription}
              </Typography>
            </Box>
          </Box>
        )}

        {/* Fotografia Documental de Campo (se disponível) */}
        {record.image && (
          <Box sx={{ mt: 1 }}>
            <Box
              sx={{
                width: "100%",
                aspectRatio: "16 / 9",
                borderRadius: 2.5,
                overflow: "hidden",
                border: "1px solid",
                borderColor: "#e2e8f0",
                bgcolor: "#000000",
              }}
            >
              <Box
                className="field-photo-img"
                component="img"
                src={record.image.src}
                alt={record.image.alt}
                loading="lazy"
                width={800}
                height={450}
                sx={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                  transition: "transform 0.4s ease",
                  "@media (prefers-reduced-motion: reduce)": {
                    transition: "none",
                  },
                }}
              />
            </Box>
            {record.image.caption && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1.25, px: 0.5 }}>
                <PhotoCameraOutlinedIcon aria-hidden="true" sx={{ fontSize: 16, color: "text.secondary" }} />
                <Typography variant="caption" sx={{ color: "text.secondary", fontStyle: "italic", textWrap: "pretty" }}>
                  {record.image.caption}
                </Typography>
              </Box>
            )}
          </Box>
        )}

        {/* Mídia Audiovisual Condicional */}
        {record.media && (
          <FieldMedia media={record.media} approvalState={record.approvalState} />
        )}
      </Stack>
    </Paper>
  );
};

export default FieldRecordCard;
