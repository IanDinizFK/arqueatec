import React from "react";
import { Avatar, Box, Chip, Paper, Stack, Typography } from "@mui/material";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import ScienceIcon from "@mui/icons-material/Science";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { useI18n } from "../../i18n/useI18n";
import { contactContent } from "./contact-localization";
import { ax } from "../../theme";

export const FoundersBridgeCard: React.FC = () => {
  const { messages } = useI18n();
  const guaranteeFallbacks = ["Sem respostas automáticas genéricas", "Avaliação técnica da dosagem por hectare", "Confidencialidade e rigor em ensaios"];
  return (
    <Paper elevation={0} component="aside" aria-labelledby="founders-bridge-heading" sx={{ p: { xs: 3, sm: 3.5 }, borderRadius: 3, bgcolor: ax.surface, border: `1px solid ${ax.border}`, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <Box>
        <Chip icon={<ScienceIcon sx={{ fontSize: "0.85rem !important", color: ax.accentText }} />} label={messages.contact.localized.foundersTitle} size="small" sx={{ mb: 2, backgroundColor: ax.bgAlt, color: ax.accentText, fontWeight: 700 }} />
        <Typography id="founders-bridge-heading" variant="h6" component="h2" sx={{ fontWeight: 700, color: ax.text, mb: 1.25 }}>{contactContent(messages, "contact.founders.heading", "Diálogo direto com quem desenvolve a tecnologia")}</Typography>
        <Typography variant="body2" sx={{ color: ax.textMuted, lineHeight: 1.6, mb: 2.5 }}>{messages.contact.localized.foundersDescription}</Typography>
        <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: ax.bgAlt, border: `1px solid ${ax.border}`, mb: 2.5 }}><Stack direction="row" spacing={2} alignItems="center"><Avatar src="/assets/team/jose-yago.jpg" alt={contactContent(messages, "contact.founders.name", "Dr. José Yago")} sx={{ width: 56, height: 56, border: `2px solid ${ax.accentSolid}` }} /><Box><Stack direction="row" spacing={0.75} alignItems="center"><Typography variant="subtitle2" sx={{ fontWeight: 700, color: ax.text }}>{contactContent(messages, "contact.founders.name", "Dr. José Yago")}</Typography><VerifiedOutlinedIcon sx={{ fontSize: "1rem", color: ax.accentText }} aria-label={messages.contact.localized.officialVerified} /></Stack><Typography variant="caption" sx={{ color: ax.accentText, fontWeight: 700, display: "block" }}>{contactContent(messages, "contact.founders.role", "CEO & Doutor em Ciência de Materiais")}</Typography><Typography variant="caption" sx={{ color: ax.textSubtle }}>{contactContent(messages, "contact.founders.expertise", "Especialista em nanobiopolímeros retardantes")}</Typography></Box></Stack></Box>
      </Box>
      <Box sx={{ pt: 2, borderTop: `1px solid ${ax.border}` }}><Typography variant="caption" sx={{ color: ax.textMuted, textTransform: "uppercase", fontWeight: 700, display: "block", mb: 1.25 }}>{contactContent(messages, "contact.founders.guaranteesHeading", messages.contact.localized.foundersGuarantees)}:</Typography><Stack spacing={0.85}>{guaranteeFallbacks.map((fallback, index) => <Typography key={fallback} variant="caption" sx={{ color: ax.textMuted, display: "flex", alignItems: "center", gap: 1 }}><CheckCircleOutlineIcon sx={{ fontSize: "1rem", color: ax.limeText }} />{contactContent(messages, `contact.founders.guarantee${index + 1}`, fallback)}</Typography>)}</Stack></Box>
    </Paper>
  );
};

export default FoundersBridgeCard;
