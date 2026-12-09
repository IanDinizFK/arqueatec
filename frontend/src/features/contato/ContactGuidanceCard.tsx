import React from "react";
import { Box, Chip, Grid, Paper, Stack, Typography } from "@mui/material";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import AgricultureOutlinedIcon from "@mui/icons-material/AgricultureOutlined";
import TaskAltOutlinedIcon from "@mui/icons-material/TaskAltOutlined";
import { useI18n } from "../../i18n/useI18n";
import { contactContent, getLocalizedContactGuidance } from "./contact-localization";
import { ax, tint } from "../../theme";

const TOPIC_ICONS = [PlaceOutlinedIcon, AgricultureOutlinedIcon, TaskAltOutlinedIcon] as const;

export const ContactGuidanceCard: React.FC = () => {
  const { messages } = useI18n();
  const items = getLocalizedContactGuidance(messages);
  return (
    <Paper elevation={0} component="section" aria-labelledby="contact-guidance-heading" sx={{ p: { xs: 3, sm: 4.5 }, borderRadius: 4, background: `linear-gradient(180deg, ${ax.surface} 0%, ${ax.bg} 100%)`, border: `1px solid ${ax.border}` }}>
      <Stack spacing={1.5} sx={{ mb: 3 }}>
        <Chip icon={<HelpOutlineIcon sx={{ fontSize: "0.9rem !important", color: ax.accentText }} />} label={contactContent(messages, "contact.guidance.badge", "Como agilizar seu atendimento")} size="small" sx={{ alignSelf: "flex-start", backgroundColor: tint(ax.accentSolid, 8), color: ax.accentText, border: `1px solid ${tint(ax.accentSolid, 20)}`, fontWeight: 700 }} />
        <Typography id="contact-guidance-heading" variant="h5" component="h2" sx={{ fontWeight: 700, color: ax.text }}>{contactContent(messages, "contact.guidance.title", "O que incluir no seu primeiro e-mail ou mensagem")}</Typography>
        <Typography variant="body2" sx={{ color: ax.textSubtle, lineHeight: 1.65, maxWidth: "800px" }}>{messages.contact.localized.guidanceDescription}</Typography>
      </Stack>
      <Grid container spacing={3}>
        {items.map((item, index) => {
          const Icon = TOPIC_ICONS[index] ?? TaskAltOutlinedIcon;
          return <Grid key={item.id} size={{ xs: 12, md: 4 }}><Box sx={{ p: 2.5, borderRadius: 3, backgroundColor: tint(ax.text, 3), border: `1px solid ${ax.border}`, height: "100%" }}><Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}><Box sx={{ width: 36, height: 36, borderRadius: 2, backgroundColor: tint(ax.text, 5), display: "flex", alignItems: "center", justifyContent: "center" }}><Icon sx={{ color: index === 0 ? ax.accentSolid : index === 1 ? ax.limeSolid : ax.fireSolid, fontSize: "1.3rem" }} aria-hidden="true" /></Box><Typography variant="subtitle1" sx={{ fontWeight: 700, color: ax.text }}>{item.topic}</Typography></Stack><Typography variant="body2" sx={{ color: ax.textMuted, lineHeight: 1.6 }}>{item.detail}</Typography></Box></Grid>;
        })}
      </Grid>
    </Paper>
  );
};

export default ContactGuidanceCard;
