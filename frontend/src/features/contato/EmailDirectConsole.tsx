import React, { useState } from "react";
import { Alert, Box, Button, Chip, Paper, Snackbar, Stack, Tooltip, Typography } from "@mui/material";
import EmailIcon from "@mui/icons-material/Email";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import LaunchIcon from "@mui/icons-material/Launch";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import TuneIcon from "@mui/icons-material/Tune";
import { CONTACT_INFO } from "../../config/navigation";
import { useI18n } from "../../i18n/useI18n";
import { contactContent, getLocalizedEmailTopicPresets } from "./contact-localization";
import type { EmailTopicPreset } from "./contact-channels";
import { ax, tint, FONTS } from "../../theme";

export const EmailDirectConsole: React.FC = () => {
  const { messages } = useI18n();
  const presets = getLocalizedEmailTopicPresets(messages);
  const [selectedPreset, setSelectedPreset] = useState<EmailTopicPreset | null>(presets[0] ?? null);
  const [copied, setCopied] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const buildMailtoUrl = () => {
    if (!selectedPreset) return `mailto:${CONTACT_INFO.email}`;
    return `mailto:${CONTACT_INFO.email}?subject=${encodeURIComponent(selectedPreset.subject)}&body=${encodeURIComponent(selectedPreset.bodyTemplate)}`;
  };
  const handleCopy = async () => {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(CONTACT_INFO.email);
    setCopied(true); setSnackbarOpen(true); setTimeout(() => setCopied(false), 3000);
  };
  return (
    <Paper elevation={0} component="article" aria-labelledby="email-console-heading" sx={{ p: { xs: 3.5, sm: 4.5 }, borderRadius: 4, background: `linear-gradient(145deg, ${ax.surface} 0%, ${ax.bg} 100%)`, border: `1px solid ${tint(ax.accentSolid, 25)}` }}>
      <Stack spacing={3}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} spacing={2}>
          <Stack direction="row" spacing={2} alignItems="center"><Box sx={{ width: 54, height: 54, borderRadius: 3, display: "flex", alignItems: "center", justifyContent: "center", background: tint(ax.accentSolid, 10) }}><EmailIcon sx={{ fontSize: "1.9rem", color: ax.accentText }} aria-hidden="true" /></Box><Box><Typography id="email-console-heading" variant="h5" component="h2" sx={{ fontWeight: 800, color: ax.text }}>{messages.contact.localized.emailChannelTitle}</Typography><Typography variant="body2" sx={{ color: ax.accentText, fontWeight: 600, fontFamily: FONTS.body, fontVariantNumeric: "tabular-nums" }}>{CONTACT_INFO.email}</Typography></Box></Stack>
          <Chip icon={<AccessTimeIcon sx={{ fontSize: "0.95rem !important", color: ax.fireText }} />} label={messages.contact.localized.emailReturn} size="small" sx={{ alignSelf: { xs: "flex-start", sm: "center" }, backgroundColor: tint(ax.fireSolid, 10), color: ax.fireText, fontWeight: 700 }} />
        </Stack>
        <Typography variant="body2" sx={{ color: ax.textSubtle, lineHeight: 1.65 }}>{contactContent(messages, "contact.email.description", "Selecione um tópico abaixo para abrir seu cliente de e-mail com assunto e estrutura pré-definidos, facilitando a análise técnica por nossos pesquisadores sem exigir preenchimento de cadastros.")}</Typography>
        <Box sx={{ p: 2.5, borderRadius: 3, backgroundColor: tint(ax.text, 2), border: `1px solid ${ax.border}` }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}><TuneIcon sx={{ fontSize: "1rem", color: ax.textSubtle }} aria-hidden="true" /><Typography variant="caption" sx={{ fontWeight: 700, color: ax.textMuted, textTransform: "uppercase" }}>{messages.contact.localized.emailCustomize}:</Typography></Stack>
          <Stack direction="row" flexWrap="wrap" gap={1}>{presets.map((preset) => <Chip key={preset.id} label={preset.label} clickable onClick={() => setSelectedPreset(selectedPreset?.id === preset.id ? null : preset)} variant={selectedPreset?.id === preset.id ? "filled" : "outlined"} sx={{ color: ax.text }} />)}</Stack>
          {selectedPreset && <Box sx={{ mt: 2, pt: 1.5, borderTop: `1px dashed ${ax.border}` }}><Typography variant="caption" sx={{ color: ax.textSubtle, display: "block" }}>{contactContent(messages, "contact.email.subjectHint", "Assunto que será inserido automaticamente no seu cliente:")}</Typography><Typography variant="body2" sx={{ color: ax.accentText, fontWeight: 600, fontStyle: "italic" }}>“{selectedPreset.subject}”</Typography></Box>}
        </Box>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button variant="contained" component="a" href={buildMailtoUrl()} aria-label={`${messages.contact.localized.emailOpen}: ${CONTACT_INFO.email}`} endIcon={<LaunchIcon aria-hidden="true" />} sx={{ flex: 1.6, minHeight: 52, textTransform: "none", fontWeight: 800, backgroundColor: ax.accentSolid }}>{messages.contact.localized.emailOpen}</Button>
          <Tooltip title={copied ? messages.contact.localized.emailCopied : messages.contact.localized.emailCopy} arrow><Button variant="outlined" onClick={handleCopy} aria-label={`${messages.contact.localized.emailCopy}: ${CONTACT_INFO.email}`} startIcon={copied ? <CheckCircleOutlineIcon sx={{ color: ax.limeText }} /> : <ContentCopyIcon />} sx={{ flex: 1, minHeight: 52, textTransform: "none", fontWeight: 700, color: ax.text }}>{copied ? messages.contact.localized.emailCopied : messages.contact.localized.emailCopy}</Button></Tooltip>
        </Stack>
      </Stack>
      <Snackbar open={snackbarOpen} autoHideDuration={3000} onClose={() => setSnackbarOpen(false)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}><Alert onClose={() => setSnackbarOpen(false)} severity="success" variant="filled">{messages.contact.localized.emailCopySuccess.replace("{email}", CONTACT_INFO.email)}</Alert></Snackbar>
    </Paper>
  );
};

export default EmailDirectConsole;
