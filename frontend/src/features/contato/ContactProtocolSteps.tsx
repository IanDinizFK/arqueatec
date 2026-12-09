import React from "react";
import { Box, Chip, Grid, Paper, Stack, Typography } from "@mui/material";
import TimelineIcon from "@mui/icons-material/Timeline";
import { useI18n } from "../../i18n/useI18n";
import { contactContent, getLocalizedProtocolSteps } from "./contact-localization";
import { ax, tint, FONTS } from "../../theme";

export const ContactProtocolSteps: React.FC = () => {
  const { messages } = useI18n();
  const steps = getLocalizedProtocolSteps(messages);
  return (
    <Paper elevation={0} component="section" aria-labelledby="protocol-heading" sx={{ p: { xs: 3.5, sm: 4 }, borderRadius: 3, bgcolor: ax.surface, border: `1px solid ${ax.border}` }}>
      <Stack spacing={1.5} sx={{ mb: 3.5 }}>
        <Chip icon={<TimelineIcon sx={{ fontSize: "0.9rem !important", color: ax.accentText }} />} label={contactContent(messages, "contact.protocol.badge", "Transparência operacional")} size="small" sx={{ alignSelf: "flex-start", backgroundColor: ax.bgAlt, color: ax.accentText, border: `1px solid ${tint(ax.accentSolid, 35)}`, fontWeight: 700 }} />
        <Typography id="protocol-heading" variant="h5" component="h2" sx={{ fontWeight: 700, color: ax.text }}>{messages.contact.localized.protocolTitle}</Typography>
        <Typography variant="body2" sx={{ color: ax.textSubtle, lineHeight: 1.6, maxWidth: "800px" }}>{messages.contact.localized.protocolDescription}</Typography>
      </Stack>
      <Grid container spacing={2.5}>
        {steps.map((step) => <Grid key={step.step} size={{ xs: 12, md: 4 }}><Box sx={{ p: 2.5, borderRadius: 2.5, backgroundColor: ax.bgAlt, border: `1px solid ${ax.border}`, height: "100%" }}><Typography variant="h3" sx={{ fontWeight: 900, color: ax.accentText, fontSize: "1.75rem", lineHeight: 1, mb: 1, fontFamily: FONTS.body, fontVariantNumeric: "tabular-nums" }}>{step.step}</Typography><Typography variant="subtitle2" sx={{ fontWeight: 700, color: ax.text, mb: 0.75 }}>{step.title}</Typography><Typography variant="body2" sx={{ color: ax.textMuted, lineHeight: 1.55 }}>{step.description}</Typography></Box></Grid>)}
      </Grid>
    </Paper>
  );
};

export default ContactProtocolSteps;
