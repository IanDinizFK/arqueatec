import React from "react";
import LocalFireDepartmentOutlinedIcon from "@mui/icons-material/LocalFireDepartmentOutlined";
import { Box, Chip } from "@mui/material";
import { InstitutionalPageHero } from "../../components/common/InstitutionalPageHero";
import { useI18n } from "../../i18n/useI18n";
import { fieldContent } from "./field-localization";
import { ax } from "../../theme";

export const FieldResultsHero: React.FC = () => {
  const { messages } = useI18n();
  const pillars = [1, 2, 3].map((index) => fieldContent(messages, `field.heroPillar${index}`, ["Contexto documentado", "Aplicação real", "Limites explícitos"][index - 1] ?? ""));
  return <InstitutionalPageHero headingId="field-intro-heading" eyebrow={fieldContent(messages, "field.heroEyebrow", "NoFire em situações reais")} title={messages.field.title} description={messages.field.description} pillars={pillars} visual={<Box sx={{ position: "relative", px: { xs: 0, sm: 4, lg: 0 }, pb: { xs: 3, lg: 4 } }}><Box component="img" src="/assets/field/aplicacao-nofire.png" alt={fieldContent(messages, "field.heroImageAlt", "Aplicação do NoFire em lavoura com pulverização mecanizada")} width={1920} height={1080} loading="eager" fetchPriority="high" sx={{ display: "block", width: "100%", height: { xs: 210, sm: 280, lg: 330 }, objectFit: "cover", objectPosition: "center 58%", borderRadius: "28px 8px 28px 8px", border: `1px solid ${ax.inverseBorder}`, boxShadow: `0 28px 65px ${ax.shadow}` }} /><Chip icon={<LocalFireDepartmentOutlinedIcon aria-hidden="true" />} label={fieldContent(messages, "field.heroBadge", messages.field.recordsTitle)} sx={{ position: "absolute", zIndex: 2, left: { xs: -4, sm: 16, lg: -24 }, bottom: { xs: 4, lg: 8 }, bgcolor: ax.inverseBg, color: ax.inverseText, fontWeight: 800 }} /></Box>} />;
};

export default FieldResultsHero;
