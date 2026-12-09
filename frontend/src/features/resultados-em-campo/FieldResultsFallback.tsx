import React from "react";
import { Box, Paper, Stack, Typography } from "@mui/material";
import HourglassEmptyOutlinedIcon from "@mui/icons-material/HourglassEmptyOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useI18n } from "../../i18n/useI18n";
import { fieldContent } from "./field-localization";
import { ax } from "../../theme";

interface FieldResultsFallbackProps { title?: string; description?: string; eyebrow?: string; }

export const FieldResultsFallback: React.FC<FieldResultsFallbackProps> = ({ title, description, eyebrow }) => {
  const { messages } = useI18n();
  const resolvedTitle = title ?? fieldContent(messages, "field.fallback.title", "Registros audiovisuais e novos protocolos em validação");
  const resolvedDescription = description ?? fieldContent(messages, "field.fallback.description", "Filmagens em campo e relatórios instrumentados passam por análise de integridade técnica e autorização prévia da equipe Arqueatec antes da disponibilização pública.");
  const resolvedEyebrow = eyebrow ?? fieldContent(messages, "field.fallback.eyebrow", "Homologação editorial em andamento");
  return <Paper role="status" aria-live="polite" elevation={0} sx={{ p: { xs: 3.5, sm: 4.5 }, borderRadius: 3, border: "1px dashed", borderColor: ax.border, bgcolor: ax.bgAlt }}><Stack spacing={2} alignItems="flex-start"><Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}><HourglassEmptyOutlinedIcon aria-hidden="true" sx={{ color: ax.textMuted }} /><Typography variant="caption" sx={{ fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: ax.textSubtle }}>{resolvedEyebrow}</Typography></Box><Typography variant="h3" component="h3" sx={{ fontSize: "1.25rem", fontWeight: 700, color: "text.primary" }}>{resolvedTitle}</Typography><Typography variant="body2" sx={{ color: "text.secondary", lineHeight: 1.6, maxWidth: "760px" }}>{resolvedDescription}</Typography><Box sx={{ display: "inline-flex", alignItems: "center", gap: 1, px: 2, py: 1, borderRadius: 1.5, bgcolor: ax.surface, border: `1px solid ${ax.border}` }}><LockOutlinedIcon aria-hidden="true" sx={{ fontSize: 16, color: ax.textSubtle }} /><Typography variant="caption" sx={{ color: ax.textMuted, fontWeight: 600 }}>{fieldContent(messages, "field.fallback.notice", "Publicação condicionada à homologação técnica formal")}</Typography></Box></Stack></Paper>;
};

export default FieldResultsFallback;
