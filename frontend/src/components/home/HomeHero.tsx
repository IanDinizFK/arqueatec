import React from "react";
import { Box, Container, Grid, Paper, Stack, Typography } from "@mui/material";
import LocalFireDepartmentOutlinedIcon from "@mui/icons-material/LocalFireDepartmentOutlined";
import { useTypewriter } from "../../hooks/useTypewriter";
import { NoFireBrandMark } from "../common/NoFireBrandMark";
import { HexagonField } from "../common/HexagonField";
import { useI18n } from "../../i18n/useI18n";
import { ax, tint } from "../../theme";

export const HomeHero: React.FC = () => {
  const { t } = useI18n();
  const ciencia = useTypewriter(t("home.localized.heroScience"), { startDelay: 120, speed: 38 });
  const contraOFogo = useTypewriter(t("home.localized.heroAgainstFire"), { startDelay: 420, speed: 32 });

  return (
    <Box
      component="section"
      aria-labelledby="hero-heading"
      sx={{
        position: "relative",
        bgcolor: ax.inverseBg,
        color: ax.inverseText,
        pt: { xs: 7, sm: 9, md: 12 },
        pb: { xs: 8, sm: 10, md: 12 },
        overflow: "hidden",
        borderBottom: "1px solid",
        borderColor: ax.inverseBorder,
        "@keyframes heroSlideInLeft": {
          from: {
            opacity: 0,
            transform: "translateX(-40px)",
          },
          to: {
            opacity: 1,
            transform: "translateX(0)",
          },
        },
        "@keyframes heroSlideInRight": {
          from: {
            opacity: 0,
            transform: "translateX(60px)",
          },
          to: {
            opacity: 1,
            transform: "translateX(0)",
          },
        },
        "@keyframes blinkCaret": {
          "0%, 100%": { opacity: 1 },
          "50%": { opacity: 0 },
        },
      }}
    >
      {/* Background glow radial animado sutilmente */}
      <Box
        aria-hidden="true"
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: 0.25,
          background:
            `radial-gradient(ellipse 60% 55% at 78% 45%, ${tint(ax.inverseFire, 55)} 0%, transparent 70%), radial-gradient(circle at 0% 100%, ${tint(ax.inverseFire, 35)} 0%, transparent 45%)`,
          pointerEvents: "none",
        }}
      />

      <HexagonField />

      <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1 }}>
        <Grid container spacing={{ xs: 4, lg: 5 }} alignItems="center">
          {/* Coluna Esquerda: Textos, Máquina de Escrever e Alerta */}
          <Grid size={{ xs: 12, lg: 7 }}>
            <Stack spacing={{ xs: 2.5, md: 3 }} alignItems="flex-start">
              {/* H1 Principal: Arrasta > | Escreve | Escreve | Arrasta > */}
              <Typography
                variant="h1"
                id="hero-heading"
                sx={{
                  fontSize: { xs: "1.95rem", sm: "2.5rem", md: "3.2rem" },
                  fontWeight: 900,
                  lineHeight: { xs: 1.15, md: 1.1 },
                  color: ax.inverseText,
                  letterSpacing: "-0.025em",
                  m: 0,
                  "@media (prefers-reduced-motion: reduce)": {
                    animation: "none",
                  },
                }}
              >
                {/* Linha 1: Arrasta > (transição suave e fluida) */}
                <Box
                  component="span"
                  sx={{
                    display: "block",
                    animation: "heroSlideInLeft 0.85s cubic-bezier(0.16, 1, 0.3, 1) 0.05s backwards",
                    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
                  }}
                >
                  <NoFireBrandMark variant="inline" />
                </Box>

                {/* Linha 2: escreve (máquina de escrever ágil) */}
                <Box
                  component="span"
                  aria-label={t("home.localized.heroScience")}
                  sx={{
                    display: "block",
                    minHeight: "1.15em",
                    color: ax.inverseText,
                    mt: { xs: 0.5, md: 0.75 },
                  }}
                >
                  {ciencia.displayedText}
                  {ciencia.isTyping && (
                    <Box
                      component="span"
                      aria-hidden="true"
                      sx={{
                        display: "inline-block",
                        width: { xs: "3px", md: "4px" },
                        height: "0.85em",
                        bgcolor: ax.inverseAccent,
                        ml: { xs: 0.75, md: 1 },
                        verticalAlign: "baseline",
                        animation: "blinkCaret 0.7s step-end infinite",
                      }}
                    />
                  )}
                </Box>

                {/* Linha 3: escreve (máquina de escrever ágil) */}
                <Box
                  component="span"
                  aria-label={t("home.localized.heroAgainstFire")}
                  sx={{
                    display: "block",
                    minHeight: "1.15em",
                    color: ax.inverseText,
                  }}
                >
                  {contraOFogo.displayedText}
                  {(contraOFogo.isTyping || (!contraOFogo.isComplete && ciencia.isComplete)) && (
                    <Box
                      component="span"
                      aria-hidden="true"
                      sx={{
                        display: "inline-block",
                        width: { xs: "3px", md: "4px" },
                        height: "0.85em",
                        bgcolor: ax.inverseAccent,
                        ml: { xs: 0.75, md: 1 },
                        verticalAlign: "baseline",
                        animation: "blinkCaret 0.7s step-end infinite",
                      }}
                    />
                  )}
                </Box>

                {/* Linha 4: Arrasta > (transição suave e fluida) */}
                <Box
                  component="span"
                  sx={{
                    display: "block",
                    color: ax.inverseFire,
                    fontSize: { xs: "1.1rem", sm: "1.45rem", md: "1.85rem" },
                    fontWeight: 800,
                    letterSpacing: "0.03em",
                    mt: { xs: 0.75, md: 1 },
                    mb: { xs: 0.25, md: 0.5 },
                    animation: "heroSlideInLeft 0.85s cubic-bezier(0.16, 1, 0.3, 1) 0.95s backwards",
                    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
                  }}
                >
                  {t("home.localized.heroEfficiency")}
                </Box>
              </Typography>

              {/* Descrição geral com Arrasto Lateral */}
              <Typography
                variant="body1"
                sx={{
                  fontSize: { xs: "1rem", sm: "1.08rem", md: "1.15rem" },
                  lineHeight: 1.6,
                  color: ax.inverseMuted,
                  maxWidth: "680px",
                  textAlign: "justify",
                  textWrap: "pretty",
                  animation: "heroSlideInLeft 0.88s cubic-bezier(0.16, 1, 0.3, 1) 1.12s backwards",
                  "@media (prefers-reduced-motion: reduce)": {
                    animation: "none",
                  },
                }}
              >
                 {t("home.description")}
              </Typography>

              {/* Efeito Lateral / Passada da Esquerda: Alerta de Queimadas no Brasil */}
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 2, sm: 2.25 },
                  borderRadius: 2.5,
                  bgcolor: tint(ax.inverseFire, 8),
                  border: "1px solid",
                  borderColor: tint(ax.inverseFire, 25),
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 2,
                  maxWidth: "680px",
                  animation: "heroSlideInLeft 0.9s cubic-bezier(0.16, 1, 0.3, 1) 1.28s backwards",
                  transition: "border-color 0.2s ease, background-color 0.2s ease",
                  "&:hover": {
                    borderColor: tint(ax.inverseFire, 45),
                    bgcolor: tint(ax.inverseFire, 12),
                  },
                  "@media (prefers-reduced-motion: reduce)": {
                    animation: "none",
                  },
                }}
              >
                <LocalFireDepartmentOutlinedIcon
                  aria-hidden="true"
                  sx={{ color: ax.inverseFire, fontSize: 24, mt: 0.25, flexShrink: 0 }}
                />
                <Box>
                  <Typography
                    variant="subtitle2"
                    sx={{ color: ax.inverseFire, fontWeight: 700, mb: 0.5, fontSize: "0.9rem" }}
                  >
                    {t("home.localized.heroChallengeTitle")}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: ax.inverseMuted, lineHeight: 1.5, fontSize: "0.85rem", textWrap: "pretty" }}
                  >
                    {t("home.localized.heroChallengeDescription")}
                  </Typography>
                </Box>
              </Paper>
            </Stack>
          </Grid>

          {/* Coluna Direita: Imagem dos Galões NoFire com arrasto da direita para a esquerda (<-) */}
          <Grid
            size={{ xs: 12, lg: 5 }}
            sx={{
              display: "flex",
              justifyContent: { xs: "center", lg: "flex-end" },
              alignItems: "center",
              mt: { xs: 2, lg: 0 },
            }}
          >
            <Box
              sx={{
                position: "relative",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                width: "100%",
                maxWidth: { xs: "320px", sm: "380px", md: "440px", lg: "480px" },
                animation: "heroSlideInRight 0.95s cubic-bezier(0.16, 1, 0.3, 1) 0.95s backwards",
                "@media (prefers-reduced-motion: reduce)": {
                  animation: "none",
                },
                "&::before": {
                  content: '""',
                  position: "absolute",
                  width: "90%",
                  height: "90%",
                  borderRadius: "50%",
                  background:
                    `radial-gradient(circle, ${tint(ax.inverseFire, 30)} 0%, ${tint(ax.inverseFire, 12)} 45%, transparent 70%)`,
                  filter: "blur(28px)",
                  zIndex: 0,
                  pointerEvents: "none",
                },
              }}
            >
              <Box
                component="img"
                src="/assets/nofire-product-canisters.png"
                alt={t("home.localized.heroImageAlt")}
                loading="eager"
                sx={{
                  position: "relative",
                  zIndex: 1,
                  width: "100%",
                  height: "auto",
                  objectFit: "contain",
                  filter:
                    `drop-shadow(0 20px 30px ${tint(ax.inverseBg, 50)}) drop-shadow(0 0 20px ${tint(ax.inverseFire, 18)})`,
                  transition: "transform 0.35s ease",
                  "&:hover": {
                    transform: "translateY(-6px) scale(1.02)",
                  },
                }}
              />
            </Box>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default HomeHero;
