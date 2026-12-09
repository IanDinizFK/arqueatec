import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Chip, Container, Grid, Paper, Stack, Typography } from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import PrecisionManufacturingOutlinedIcon from "@mui/icons-material/PrecisionManufacturingOutlined";
import type { HowItWorksItem } from "../../features/home/home-content";
import { HOME_APPROVED_CONTENT } from "../../features/home/home-content";
import { ScrollReveal } from "../common/ScrollReveal";
import { useI18n } from "../../i18n/useI18n";
import type { HomeHowItWorksMessageId, TranslationKey } from "../../i18n/messages";
import { ax, tint } from "../../theme";

/**
 * HomeHowItWorksHeader
 * Cabeçalho da seção revelado ao entrar no viewport.
 */
export const HomeHowItWorksHeader: React.FC = () => {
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
            icon={<PrecisionManufacturingOutlinedIcon aria-hidden="true" sx={{ fontSize: "1rem !important" }} />}
            label={t("home.howItWorksEyebrow")}
            size="small"
            sx={{
              bgcolor: tint(ax.accentSolid, 8),
              color: "primary.main",
              fontWeight: 700,
              fontSize: "0.75rem",
              borderRadius: 1.5,
            }}
          />
        </Box>

        <Typography
          id="how-it-works-heading"
          variant="h2"
          component="h2"
          sx={{
            fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.75rem" },
            fontWeight: 800,
            color: "text.primary",
            letterSpacing: "-0.02em",
            lineHeight: 1.2,
            textWrap: "balance",
          }}
        >
          {t("home.howItWorksTitle")}
        </Typography>

        <Typography
          variant="body1"
          sx={{
            fontSize: { xs: "1rem", sm: "1.125rem" },
            color: "text.secondary",
            lineHeight: 1.6,
            textWrap: "pretty",
          }}
        >
          {t("home.localized.howItWorksDescription")}
        </Typography>
      </Stack>
    </ScrollReveal>
  );
};

interface HomeHowItWorksStepCardProps {
  item: HowItWorksItem;
  index: number;
}

/**
 * HomeHowItWorksStepCard
 * Card de etapa individual com animação de passada ativada quando entra no viewport.
 */
export const HomeHowItWorksStepCard: React.FC<HomeHowItWorksStepCardProps> = ({ item, index }) => {
  const { t } = useI18n();
  const itemId = item.step as HomeHowItWorksMessageId;
  const titleKey = `home.localized.howItWorksItems.${itemId}.title` as TranslationKey;
  const descriptionKey = `home.localized.howItWorksItems.${itemId}.description` as TranslationKey;
  return (
    <ScrollReveal
      variant="fadeUp"
      delay={index * 0.1}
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
          border: "1px solid",
          borderColor: ax.border,
          bgcolor: ax.bgAlt,
          display: "flex",
          flexDirection: "column",
          position: "relative",
          transition: "border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease",
          "&:hover": {
            borderColor: "primary.main",
            boxShadow: `0 12px 30px ${ax.shadow}`,
            transform: "translateY(-4px)",
            "& .step-badge": {
              color: "primary.dark",
              transform: "scale(1.05)",
            },
          },
          "@media (prefers-reduced-motion: reduce)": {
            "&:hover": {
              transform: "none",
            },
          },
        }}
      >
        {/* Número do Passo com transição suave */}
        <Typography
          className="step-badge"
          component="div"
          sx={{
            fontSize: "2.5rem",
            fontWeight: 800,
            color: "primary.main",
            fontVariantNumeric: "tabular-nums",
            lineHeight: 1,
            mb: 2,
            opacity: 0.85,
            display: "inline-block",
            transition: "color 0.2s ease, transform 0.2s ease",
            "@media (prefers-reduced-motion: reduce)": {
              transition: "none",
            },
          }}
        >
          {item.step}
        </Typography>

        {/* Título */}
        <Typography
          variant="h3"
          component="h3"
          sx={{
            fontSize: "1.25rem",
            fontWeight: 700,
            color: "text.primary",
            mb: 1.25,
            lineHeight: 1.3,
            textWrap: "balance",
          }}
        >
          {t(titleKey)}
        </Typography>

        {/* Descrição */}
        <Typography
          variant="body2"
          sx={{
            color: "text.secondary",
            lineHeight: 1.6,
            flexGrow: 1,
            textWrap: "pretty",
          }}
        >
          {t(descriptionKey)}
        </Typography>
      </Paper>
    </ScrollReveal>
  );
};

/**
 * HomeHowItWorksCTA
 * Botão de encaminhamento revelado individualmente.
 */
export const HomeHowItWorksCTA: React.FC = () => {
  const { t } = useI18n();
  return (
    <ScrollReveal variant="fadeUp" delay={0.15}>
      <Box sx={{ mt: 5, textAlign: "center" }}>
        <Button
          component={RouterLink}
          to="/tecnologia-exclusiva"
          variant="outlined"
          size="large"
          endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
          aria-label={t("home.localized.howItWorksActionAria")}
          sx={{
            minHeight: 48,
            px: 3.5,
            fontWeight: 600,
            fontSize: "0.9375rem",
            borderRadius: 2,
            borderColor: ax.border,
            color: "text.primary",
            transition: "border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease",
            "&:hover": {
              borderColor: "primary.main",
              bgcolor: tint(ax.accentSolid, 4),
              transform: "translateY(-2px)",
            },
            "&:focus-visible": {
              outline: `2px solid ${ax.focus}`,
              outlineOffset: 2,
            },
            "@media (prefers-reduced-motion: reduce)": {
              transition: "none",
              "&:hover": {
                transform: "none",
              },
            },
          }}
        >
          {t("home.localized.howItWorksAction")}
        </Button>
      </Box>
    </ScrollReveal>
  );
};

/**
 * HomeHowItWorks
 * Mecanismo de ação em 3 etapas modularizado com ScrollReveal sob demanda.
 */
export const HomeHowItWorks: React.FC = () => {
  const { howItWorks } = HOME_APPROVED_CONTENT;

  return (
    <Box
      component="section"
      aria-labelledby="how-it-works-heading"
      sx={{
        py: { xs: 8, sm: 10, md: 12 },
        bgcolor: ax.surface,
        borderBottom: "1px solid",
        borderColor: ax.border,
      }}
    >
      <Container maxWidth="lg">
        <HomeHowItWorksHeader />

        {/* Sequência de 3 Etapas com efeito de passada sequencial */}
        <Grid container spacing={{ xs: 3, md: 3.5 }}>
          {howItWorks.map((item, idx) => (
            <Grid size={{ xs: 12, md: 4 }} key={item.step}>
              <HomeHowItWorksStepCard item={item} index={idx} />
            </Grid>
          ))}
        </Grid>

        <HomeHowItWorksCTA />
      </Container>
    </Box>
  );
};

export default HomeHowItWorks;
