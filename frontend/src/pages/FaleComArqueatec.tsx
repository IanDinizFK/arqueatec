import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Container, Grid, Paper, Stack, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import { getLocalizedContactChannels } from "../features/contato/contact-localization";
import ContactForm from "../features/contato/ContactForm";
import ContactChannelCard from "../features/contato/ContactChannelCard";
import PrivacyNoticeCard from "../features/contato/PrivacyNoticeCard";
import FoundersBridgeCard from "../features/contato/FoundersBridgeCard";
import ContactProtocolSteps from "../features/contato/ContactProtocolSteps";
import ContactHero from "../features/contato/ContactHero";
import { useI18n } from "../i18n/useI18n";
import { getLocalizedPath } from "../i18n/locales";
import { ax } from "../theme";

export const FaleComArqueatec: React.FC = () => {
  const { messages, locale } = useI18n();
  const channels = getLocalizedContactChannels(messages);
  return <Box component="main" sx={{ width: "100%", overflowX: "hidden" }}><ContactHero /><Box component="section" sx={{ bgcolor: ax.bgAlt, py: { xs: 6, sm: 8, md: 10 } }}><Container maxWidth="lg"><Stack spacing={{ xs: 6, md: 8 }}><Grid container spacing={4} alignItems="flex-start"><Grid size={{ xs: 12, lg: 7 }}><ContactForm /></Grid><Grid size={{ xs: 12, lg: 5 }}><Stack spacing={3.5}><FoundersBridgeCard /><PrivacyNoticeCard /></Stack></Grid></Grid><Box component="section" aria-labelledby="official-channels-heading"><Stack spacing={1} sx={{ mb: 3.5, maxWidth: "720px" }}><Typography id="official-channels-heading" variant="h4" component="h2" sx={{ fontWeight: 700, color: ax.text }}>{messages.content["contact.officialChannelsTitle"] ?? messages.contact.localized.channelsTitle}</Typography><Typography variant="body2" sx={{ color: ax.textSubtle }}>{messages.content["contact.officialChannelsDescription"] ?? messages.contact.localized.channelsDescription}</Typography></Stack><Grid container spacing={3}>{channels.map((channel) => <Grid key={channel.id} size={{ xs: 12, md: 4 }}><ContactChannelCard channel={channel} /></Grid>)}</Grid></Box><ContactProtocolSteps /><Paper elevation={0} sx={{ p: { xs: 3, sm: 4 }, bgcolor: ax.surface, borderRadius: 3, border: `1px solid ${ax.border}`, display: "flex", flexDirection: { xs: "column", sm: "row" }, alignItems: { xs: "stretch", sm: "center" }, justifyContent: "space-between", gap: 2.5 }}><Button component={RouterLink} to={getLocalizedPath("/home", locale)} startIcon={<ArrowBackIcon />} variant="outlined" sx={{ textTransform: "none" }}>{messages.content["contact.backHome"]}</Button><Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}><Button component={RouterLink} to={getLocalizedPath("/tecnologia-exclusiva", locale)} endIcon={<ScienceOutlinedIcon />} variant="outlined" sx={{ textTransform: "none" }}>{messages.content["contact.technology"]}</Button><Button component={RouterLink} to={getLocalizedPath("/resultados-em-campo", locale)} endIcon={<AssessmentOutlinedIcon />} variant="contained" sx={{ textTransform: "none" }}>{messages.content["contact.field"]}</Button></Stack></Paper></Stack></Container></Box></Box>;
};

export default FaleComArqueatec;
