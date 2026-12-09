import React from "react";
import { Box, Container, Paper, Stack, Typography } from "@mui/material";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import HubOutlinedIcon from "@mui/icons-material/HubOutlined";
import VolunteerActivismOutlinedIcon from "@mui/icons-material/VolunteerActivismOutlined";
import { FieldRecordCard } from "../features/resultados-em-campo/FieldRecordCard";
import { FieldResultsCta } from "../features/resultados-em-campo/FieldResultsCta";
import { FieldResultsHero } from "../features/resultados-em-campo/FieldResultsHero";
import { getLocalizedFieldEcosystem, getLocalizedFieldRecords } from "../features/resultados-em-campo/field-localization";
import { ScrollReveal } from "../components/common/ScrollReveal";
import { useI18n } from "../i18n/useI18n";
import { ax, tint } from "../theme";

const ResultadosEmCampo: React.FC = () => {
  const { messages } = useI18n();
  const records = getLocalizedFieldRecords(messages);
  const ecosystem = getLocalizedFieldEcosystem(messages);
  const ecosystemCards = [
    { icon: ScienceOutlinedIcon, label: messages.content["field.origin"] ?? "Origem", text: ecosystem.origin },
    { icon: HubOutlinedIcon, label: messages.content["field.incubation"] ?? "Incubação", text: ecosystem.incubation },
    { icon: VolunteerActivismOutlinedIcon, label: messages.content["field.support"] ?? "Apoio", text: ecosystem.supporters.join(", ") },
  ];
  return <Box sx={{ width: "100%", overflowX: "hidden", bgcolor: ax.bgAlt }}><FieldResultsHero /><Container maxWidth="lg"><Box component="section" aria-label={messages.field.localized.recordsTitle}>{records.map((record, index) => <ScrollReveal key={record.id} variant="fadeUp" delay={index * 0.12}><FieldRecordCard record={record} index={index} /></ScrollReveal>)}</Box></Container><Box component="section" aria-labelledby="ecosystem-heading" sx={{ bgcolor: ax.surfaceSunken, py: { xs: 8, md: 10 }, borderBlock: `1px solid ${ax.border}` }}><Container maxWidth="lg"><Stack direction={{ xs: "column", md: "row" }} spacing={{ xs: 4, md: 7 }} alignItems={{ md: "center" }}><ScrollReveal variant="fadeUp" sx={{ maxWidth: 420, flex: "0 0 38%" }}><Box><Typography variant="overline" sx={{ color: ax.fireText, fontWeight: 850 }}>{messages.content["field.ecosystemEyebrow"] ?? "Da pesquisa à aplicação"}</Typography><Typography id="ecosystem-heading" component="h2" sx={{ mt: 1, color: ax.text, fontSize: { xs: "2rem", md: "2.6rem" }, fontWeight: 780, lineHeight: 1.1 }}>{messages.content["field.ecosystemTitle"] ?? "Tecnologia construída em colaboração"}</Typography></Box></ScrollReveal><Box sx={{ flex: 1, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 3 }}>{ecosystemCards.map(({ icon: Icon, label, text }, index) => <ScrollReveal key={label} variant="fadeUp" delay={index * 0.12}><Paper elevation={0} sx={{ p: 3, height: "100%", borderRadius: 2.5, bgcolor: tint(ax.surface, 70), border: `1px solid ${ax.border}` }}><Stack spacing={1.5}><Icon aria-hidden="true" sx={{ color: ax.textMuted, fontSize: 28 }} /><Typography variant="caption" sx={{ color: ax.textMuted, fontWeight: 850, textTransform: "uppercase" }}>{label}</Typography><Typography variant="body2" sx={{ color: ax.textMuted, lineHeight: 1.6 }}>{text}</Typography></Stack></Paper></ScrollReveal>)}</Box></Stack></Container></Box><FieldResultsCta /></Box>;
};

export default ResultadosEmCampo;
