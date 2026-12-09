import React from "react";
import { Box, Chip, Paper, Stack, Typography } from "@mui/material";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useI18n } from "../../i18n/useI18n";
import { ax, tint } from "../../theme";

export const PrivacyNoticeCard: React.FC = () => {
  const { messages } = useI18n();
  const { privacyBadge, privacyTitle, privacyDescription } = messages.contact.localized;
  return (
    <Paper elevation={0} component="section" aria-labelledby="privacy-notice-heading" sx={{ p: { xs: 3, sm: 3.5 }, borderRadius: 3, bgcolor: ax.surface, border: `1px solid ${ax.border}` }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2.5} alignItems={{ sm: "flex-start" }}>
        <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: tint(ax.limeSolid, 10), border: `1px solid ${tint(ax.limeSolid, 25)}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><ShieldOutlinedIcon sx={{ fontSize: "1.75rem", color: ax.limeText }} aria-hidden="true" /></Box>
        <Box sx={{ flex: 1 }}>
          <Chip icon={<LockOutlinedIcon sx={{ fontSize: "0.85rem !important", color: `${ax.limeText} !important` }} />} label={privacyBadge} size="small" sx={{ mb: 1, backgroundColor: tint(ax.limeSolid, 8), color: ax.limeText, fontWeight: 700 }} />
          <Typography id="privacy-notice-heading" variant="h6" component="h2" sx={{ fontWeight: 700, color: ax.text, mb: 1 }}>{privacyTitle}</Typography>
          <Typography variant="body2" sx={{ color: ax.textMuted, lineHeight: 1.6 }}>{privacyDescription}</Typography>
        </Box>
      </Stack>
    </Paper>
  );
};

export default PrivacyNoticeCard;
