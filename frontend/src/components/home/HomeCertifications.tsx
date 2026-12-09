import React from "react";
import { Box, Chip, Container, Grid, Paper, Stack, Typography } from "@mui/material";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import type { CertificationItem } from "../../features/home/home-content";
import { HOME_APPROVED_CONTENT } from "../../features/home/home-content";
import { ScrollReveal } from "../common/ScrollReveal";
import { useI18n } from "../../i18n/useI18n";
import type { HomeCertificationMessageId, TranslationKey } from "../../i18n/messages";
import { ax, tint } from "../../theme";

/**
 * HomeCertificationsHeader
 * Cabeçalho da seção revelado individualmente ao entrar no viewport.
 */
export const HomeCertificationsHeader: React.FC = () => {
  const { t } = useI18n();
  return (
    <ScrollReveal variant="fadeUp">
      <Stack
        spacing={2}
        sx={{
          maxWidth: "780px",
          mb: { xs: 5, md: 7 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Chip
            icon={<VerifiedUserOutlinedIcon aria-hidden="true" sx={{ fontSize: "1rem !important", color: `${ax.accentText} !important` }} />}
            label={t("home.certificationsEyebrow")}
            size="small"
            sx={{
              bgcolor: tint(ax.accentSolid, 12),
              color: ax.accentText,
              fontWeight: 700,
              fontSize: "0.75rem",
              borderRadius: 1.5,
            }}
          />
        </Box>

        <Typography
          id="certifications-heading"
          variant="h2"
          component="h2"
          sx={{
            fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.75rem" },
            fontWeight: 800,
            color: ax.text,
            letterSpacing: "-0.02em",
            lineHeight: 1.2,
            textWrap: "balance",
          }}
        >
          {t("home.certificationsTitle")}
        </Typography>

        <Typography
          variant="body1"
          sx={{
            fontSize: { xs: "1rem", sm: "1.125rem" },
            color: ax.textSubtle,
            lineHeight: 1.6,
            textWrap: "pretty",
          }}
        >
          {t("home.localized.certificationsDescription")}
        </Typography>
      </Stack>
    </ScrollReveal>
  );
};

interface HomeCertificationCardProps {
  item: CertificationItem;
  index: number;
}

/**
 * HomeCertificationCard
 * Card individual de certificação com revelação em escala ativada apenas
 * quando o usuário rola até a respectiva linha de cards.
 */
export const HomeCertificationCard: React.FC<HomeCertificationCardProps> = ({ item, index }) => {
  const { t } = useI18n();
  const itemId = item.id as HomeCertificationMessageId;
  const badgeKey = `home.localized.certificationItems.${itemId}.badge` as TranslationKey;
  const descriptionKey = `home.localized.certificationItems.${itemId}.description` as TranslationKey;
  const institutionKey = `home.localized.certificationItems.${itemId}.institution` as TranslationKey;
  return (
    <ScrollReveal
      variant="scale"
      delay={(index % 3) * 0.08}
      duration={0.65}
      threshold={0.1}
      sx={{ height: "100%" }}
    >
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, sm: 3.5 },
          height: "100%",
          borderRadius: 3,
          bgcolor: tint(ax.text, 4),
          border: "1px solid",
          borderColor: ax.border,
          display: "flex",
          flexDirection: "column",
          transition: "border-color 0.25s ease, background-color 0.25s ease, transform 0.25s ease",
          "&:hover": {
            borderColor: tint(ax.accentSolid, 50),
            bgcolor: tint(ax.text, 8),
            transform: "translateY(-4px)",
          },
          "@media (prefers-reduced-motion: reduce)": {
            "&:hover": {
              transform: "none",
            },
          },
        }}
      >
        {/* Badge no topo */}
        <Box sx={{ mb: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Chip
            label={t(badgeKey)}
            size="small"
            sx={{
              bgcolor: tint(ax.accentSolid, 25),
              color: ax.accentText,
              fontWeight: 700,
              fontSize: "0.75rem",
              borderRadius: 1,
            }}
          />
          <WorkspacePremiumOutlinedIcon
            aria-hidden="true"
            sx={{ color: ax.accentText, fontSize: 22, opacity: 0.8 }}
          />
        </Box>

        {/* Título */}
        <Typography
          variant="h3"
          component="h3"
          sx={{
            fontSize: "1.2rem",
            fontWeight: 700,
            color: ax.text,
            mb: 1.25,
            lineHeight: 1.3,
            textWrap: "balance",
          }}
        >
          {item.title}
        </Typography>

        {/* Descrição */}
        <Typography
          variant="body2"
          sx={{
            color: ax.textMuted,
            lineHeight: 1.6,
            mb: 2.5,
            flexGrow: 1,
            textWrap: "pretty",
          }}
        >
          {t(descriptionKey)}
        </Typography>

        {/* Instituição validadora */}
        <Box sx={{ pt: 1.5, borderTop: "1px solid", borderColor: ax.border }}>
          <Typography
            variant="caption"
            sx={{ color: ax.textSubtle, fontWeight: 600, display: "block" }}
          >
            {t(institutionKey)}
          </Typography>
        </Box>
      </Paper>
    </ScrollReveal>
  );
};

/**
 * HomeCertifications
 * Seção de certificações modularizada com revelação progressiva no scroll.
 */
export const HomeCertifications: React.FC = () => {
  const { certifications } = HOME_APPROVED_CONTENT;

  return (
    <Box
      component="section"
      aria-labelledby="certifications-heading"
      sx={{
        py: { xs: 8, sm: 10, md: 12 },
        bgcolor: ax.surface, // Deep Navy
        color: ax.text,
        borderBottom: "1px solid",
        borderColor: ax.border,
      }}
    >
      <Container maxWidth="lg">
        <HomeCertificationsHeader />

        {/* Grade de Certificações com entrada sob demanda */}
        <Grid container spacing={{ xs: 2.5, md: 3 }} justifyContent="center">
          {certifications.map((item, idx) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={item.id}>
              <HomeCertificationCard item={item} index={idx} />
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};

export default HomeCertifications;
