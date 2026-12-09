import React, { useState } from "react";
import { Alert, Box, Button, Chip, Paper, Snackbar, Stack, Tooltip, Typography } from "@mui/material";
import EmailIcon from "@mui/icons-material/Email";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import InstagramIcon from "@mui/icons-material/Instagram";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import type { ContactChannel } from "./contact-channels";
import { contactContent } from "./contact-localization";
import { useI18n } from "../../i18n/useI18n";
import { ax, tint, FONTS } from "../../theme";

interface ContactChannelCardProps {
  channel: ContactChannel;
}

export const ContactChannelCard: React.FC<ContactChannelCardProps> = ({ channel }) => {
  const { messages } = useI18n();
  const [copied, setCopied] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const copyLabel = messages.contact.localized.emailCopy;
  const copiedLabel = messages.contact.localized.emailCopied;
  const copySuccess = messages.contact.localized.emailCopySuccess.replace("{email}", channel.value);

  const icon = channel.id === "email"
    ? <EmailIcon sx={{ fontSize: "1.75rem", color: ax.accentText }} aria-hidden="true" />
    : channel.id === "linkedin"
      ? <LinkedInIcon sx={{ fontSize: "1.75rem", color: ax.accentText }} aria-hidden="true" />
      : <InstagramIcon sx={{ fontSize: "1.75rem", color: ax.danger }} aria-hidden="true" />;
  const iconStyle = channel.id === "email"
    ? { bgcolor: ax.bgAlt, borderColor: tint(ax.accentSolid, 35) }
    : channel.id === "linkedin"
      ? { bgcolor: ax.bgAlt, borderColor: tint(ax.accentSolid, 35) }
      : { bgcolor: ax.bgAlt, borderColor: tint(ax.danger, 35) };

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(channel.value);
    } finally {
      setCopied(true);
      setSnackbarOpen(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  return (
    <Paper elevation={0} component="article" aria-labelledby={`channel-heading-${channel.id}`} sx={{ p: { xs: 3, sm: 3.5 }, borderRadius: 3, bgcolor: ax.surface, border: `1px solid ${ax.border}`, display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
      <Box>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
          <Box sx={{ width: 50, height: 50, borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", bgcolor: iconStyle.bgcolor, border: `1px solid ${iconStyle.borderColor}` }}>{icon}</Box>
          <Chip icon={<AccessTimeIcon sx={{ fontSize: "0.9rem !important", color: "inherit" }} />} label={channel.responseExpectation} size="small" sx={{ bgcolor: ax.bgAlt, color: ax.textMuted, border: `1px solid ${ax.border}`, fontWeight: 600, fontSize: "0.75rem" }} />
        </Stack>
        <Typography id={`channel-heading-${channel.id}`} variant="h5" component="h2" sx={{ fontWeight: 700, color: ax.text, fontSize: { xs: "1.2rem", sm: "1.3rem" }, mb: 0.75 }}>{channel.title}</Typography>
        <Typography variant="body2" sx={{ color: ax.textMuted, lineHeight: 1.55, mb: 2, fontSize: "0.875rem" }}>{channel.description}</Typography>
        <Box sx={{ p: 1.5, mb: 2.5, borderRadius: 2, bgcolor: ax.bgAlt, border: `1px solid ${ax.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          <Typography variant="body2" sx={{ fontFamily: FONTS.body, fontVariantNumeric: "tabular-nums", fontWeight: 600, color: ax.text, fontSize: "0.85rem", wordBreak: "break-all" }}>{channel.value}</Typography>
          <Tooltip title={copied ? copiedLabel : copyLabel} arrow>
            <Button size="small" onClick={handleCopy} aria-label={contactContent(messages, "contact.channel.copyAria", "Copiar endereço") + ` ${channel.value}`} sx={{ minWidth: 44, width: 44, height: 44, p: 0 }}>{copied ? <CheckCircleOutlineIcon sx={{ color: ax.limeText }} /> : <ContentCopyIcon />}</Button>
          </Tooltip>
        </Box>
        <Stack component="ul" spacing={1.25} sx={{ m: 0, p: 0, pl: 2, mb: 3, color: ax.textMuted }}>
          {channel.highlights.map((highlight) => <Typography component="li" variant="body2" key={highlight} sx={{ fontSize: "0.8125rem", lineHeight: 1.5 }}>{highlight}</Typography>)}
        </Stack>
      </Box>
      <Box sx={{ pt: 2, borderTop: `1px solid ${ax.border}` }}>
        <Button component="a" href={channel.href} target={channel.isExternal ? "_blank" : undefined} rel={channel.isExternal ? "noopener noreferrer" : undefined} aria-label={channel.accessibleLabel} fullWidth variant="contained" endIcon={channel.isExternal ? <OpenInNewIcon /> : undefined} sx={{ py: 1.1, minHeight: 44, fontWeight: 600, textTransform: "none", borderRadius: 2, bgcolor: ax.accentSolid }}>{channel.actionLabel}</Button>
      </Box>
      <Snackbar open={snackbarOpen} autoHideDuration={3000} onClose={() => setSnackbarOpen(false)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert onClose={() => setSnackbarOpen(false)} severity="success" sx={{ width: "100%" }}>{copySuccess}</Alert>
      </Snackbar>
    </Paper>
  );
};

export default ContactChannelCard;
