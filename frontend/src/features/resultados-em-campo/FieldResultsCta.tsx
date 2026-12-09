import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Container, Paper, Stack, Typography } from "@mui/material";
import ContactPhoneOutlinedIcon from "@mui/icons-material/ContactPhoneOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { ScrollReveal } from "../../components/common/ScrollReveal";
import { useI18n } from "../../i18n/useI18n";
import { getLocalizedPath } from "../../i18n/locales";
import { fieldContent } from "./field-localization";
import { ax, tint } from "../../theme";

export const FieldResultsCta: React.FC = () => {
  const { messages, locale } = useI18n();
  return <Box component="section" aria-labelledby="field-results-cta-heading" sx={{ py: { xs: 8, md: 12 }, bgcolor: ax.bgAlt }}><Container maxWidth="lg"><ScrollReveal variant="fadeUp" threshold={0.1}><Paper elevation={0} sx={{ p: { xs: 4, sm: 6, md: 8 }, borderRadius: 4, bgcolor: ax.inverseBg, color: ax.inverseText, border: "1px solid", borderColor: ax.inverseBorder }}><Stack spacing={{ xs: 4, md: 6 }} sx={{ position: "relative", zIndex: 1 }}><Stack spacing={2} sx={{ maxWidth: "760px" }}><Typography variant="caption" component="span" sx={{ fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: ax.inverseLime }}>{fieldContent(messages, "field.cta.eyebrow", "Leve o NoFire para o seu contexto")}</Typography><Typography variant="h2" id="field-results-cta-heading" sx={{ fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" }, fontWeight: 700, color: ax.inverseText }}>{fieldContent(messages, "field.cta.title", "Quer avaliar uma aplicação em sua área?")}</Typography><Typography variant="body1" sx={{ color: ax.inverseMuted, fontSize: { xs: "1rem", sm: "1.125rem" }, lineHeight: 1.6 }}>{fieldContent(messages, "field.cta.description", "Converse com a equipe da Arqueatec sobre o tipo de vegetação, o relevo e o risco da sua operação. A orientação parte das condições reais de cada área.")}</Typography></Stack><Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 2, sm: 3 }}><Button component={RouterLink} to={getLocalizedPath("/fale-com-a-arqueatec", locale)} variant="contained" size="large" startIcon={<ContactPhoneOutlinedIcon aria-hidden="true" />} endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />} aria-label={fieldContent(messages, "field.cta.contactAria", "Fale com a Arqueatec: entrar em contato com equipe técnica")} sx={{ minHeight: 48, px: 3.5, bgcolor: ax.inverseFire, color: ax.onFire, fontWeight: 600, textTransform: "none" }}>{fieldContent(messages, "field.cta.contact", "Fale com a Arqueatec")}</Button><Button component={RouterLink} to={getLocalizedPath("/tecnologia-exclusiva", locale)} variant="outlined" size="large" startIcon={<ScienceOutlinedIcon aria-hidden="true" />} aria-label={fieldContent(messages, "field.cta.technologyAria", "Ver Tecnologia Exclusiva NoFire: fundamentos científicos e funcionamento")} sx={{ minHeight: 48, px: 3, borderColor: tint(ax.inverseText, 40), color: ax.inverseText, fontWeight: 600, textTransform: "none" }}>{fieldContent(messages, "field.cta.technology", "Entenda a Tecnologia NoFire")}</Button></Stack></Stack></Paper></ScrollReveal></Container></Box>;
};

export default FieldResultsCta;
