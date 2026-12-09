import React from "react";
import ContactMailOutlinedIcon from "@mui/icons-material/ContactMailOutlined";
import HandshakeOutlinedIcon from "@mui/icons-material/HandshakeOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import { Box, Chip, Stack, Typography } from "@mui/material";
import { InstitutionalPageHero } from "../../components/common/InstitutionalPageHero";
import { useI18n } from "../../i18n/useI18n";
import { contactContent } from "./contact-localization";
import { ax, tint } from "../../theme";

const CONTACT_PATHS = [
  { icon: ScienceOutlinedIcon, key: "contact.pathTechnical", fallback: "Dúvidas técnicas" },
  { icon: HandshakeOutlinedIcon, key: "contact.pathPartnerships", fallback: "Parcerias institucionais" },
  { icon: VerifiedUserOutlinedIcon, key: "contact.pathResponsible", fallback: "Tratamento responsável" },
] as const;

export const ContactHero: React.FC = () => {
  const { messages } = useI18n();
  const contactPaths = CONTACT_PATHS.map(({ icon, key, fallback }) => ({
    icon,
    label: contactContent(messages, key, fallback),
  }));

  return (
    <InstitutionalPageHero
      headingId="contact-intro-heading"
      eyebrow={contactContent(messages, "contact.heroEyebrow", "Relacionamento e atendimento técnico")}
      title={messages.contact.title}
      description={contactContent(messages, "contact.heroDescription", "Converse diretamente com os pesquisadores e fundadores da primeira formulação brasileira em nanobiogel retardante de chamas. Tire dúvidas técnicas sobre o NoFire, solicite ensaios em lavoura ou estabeleça parcerias institucionais.")}
      pillars={messages.contact.localized.heroPillars}
      visual={
        <Box sx={{ position: "relative", minHeight: { xs: 350, sm: 430, lg: 500 }, display: "grid", placeItems: "center", isolation: "isolate" }}>
          {["94%", "70%", "46%"].map((size, index) => (
            <Box key={size} aria-hidden="true" sx={{ position: "absolute", width: size, aspectRatio: "1", maxWidth: 480, borderRadius: "50%", border: `1px solid ${tint(ax.inverseAccent, 14 + index * 8)}`, bgcolor: index === 2 ? tint(ax.inverseAccent, 6) : "transparent" }} />
          ))}
          <Stack spacing={2.5} alignItems="center" sx={{ position: "relative", zIndex: 1, width: { xs: "min(88%, 360px)", sm: "min(78%, 400px)" }, p: { xs: 3, sm: 4 }, bgcolor: tint(ax.inverseBg, 88), border: `1px solid ${tint(ax.inverseAccent, 28)}`, borderRadius: "48px 8px 48px 8px", boxShadow: `0 28px 65px ${ax.shadow}`, backdropFilter: "blur(8px)" }}>
            <Box aria-hidden="true" sx={{ width: 72, height: 72, display: "grid", placeItems: "center", borderRadius: "22px 22px 22px 6px", bgcolor: tint(ax.inverseAccent, 12), border: `1px solid ${tint(ax.inverseAccent, 30)}` }}>
              <ContactMailOutlinedIcon sx={{ color: ax.inverseAccent, fontSize: 36 }} />
            </Box>
            <Chip label={messages.contact.localized.heroBadge} sx={{ height: "auto", py: 0.5, bgcolor: tint(ax.inverseText, 7), color: ax.inverseText, border: `1px solid ${ax.inverseBorder}`, fontWeight: 800, "& .MuiChip-label": { whiteSpace: "normal", textAlign: "center", py: 0.25 } }} />
            <Stack spacing={1.25} sx={{ width: "100%" }}>
              {contactPaths.map(({ icon: Icon, label }) => (
                <Stack key={label} direction="row" spacing={1.25} alignItems="center">
                  <Icon aria-hidden="true" sx={{ color: ax.inverseFire, fontSize: 19, flexShrink: 0 }} />
                  <Typography sx={{ color: ax.inverseMuted, fontSize: ".88rem", fontWeight: 650 }}>{label}</Typography>
                </Stack>
              ))}
            </Stack>
          </Stack>
        </Box>
      }
    />
  );
};

export default ContactHero;
