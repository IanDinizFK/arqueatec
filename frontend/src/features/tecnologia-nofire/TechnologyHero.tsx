import React from "react";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import { Box, Chip, Container, Stack, Typography } from "@mui/material";
import { TECHNOLOGY_CONTENT } from "./technology-content";
import { useI18n } from "../../i18n/useI18n";
import { ax, tint } from "../../theme";

export const TechnologyHero: React.FC = () => {
  const { intro } = TECHNOLOGY_CONTENT;
  const { messages } = useI18n();
  const content = messages.technology.localized;

  return (
    <Box
      component="section"
      aria-labelledby="tech-intro-heading"
      sx={{
        position: "relative",
        overflow: "hidden",
        bgcolor: ax.inverseBg,
        color: ax.inverseText,
        borderBottom: `1px solid ${ax.inverseBorder}`,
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
      }}
    >
      <Box
        aria-hidden="true"
        sx={{
          position: "absolute",
          inset: 0,
          background:
            `radial-gradient(ellipse 70% 60% at 8% 0%, ${tint(ax.inverseAccent, 30)} 0%, transparent 66%), radial-gradient(circle at 88% 58%, ${tint(ax.inverseAccent, 14)} 0%, transparent 42%)`,
          pointerEvents: "none",
        }}
      />

      <Container maxWidth="xl" sx={{ position: "relative", py: { xs: 6, sm: 8, lg: 10 } }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) minmax(460px, .88fr)" },
            gap: { xs: 6, lg: 8 },
            alignItems: "center",
          }}
        >
          <Stack sx={{ maxWidth: 720 }}>
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.5}
              sx={{
                mb: 3,
                animation: "heroSlideInLeft 0.85s cubic-bezier(0.16, 1, 0.3, 1) 0.05s backwards",
                "@media (prefers-reduced-motion: reduce)": { animation: "none" },
              }}
            >
              <Box aria-hidden="true" sx={{ width: 44, height: 2, bgcolor: ax.inverseAccent }} />
              <Typography
                variant="overline"
                sx={{ color: ax.inverseAccent, fontWeight: 800, letterSpacing: ".16em" }}
              >
                {messages.technology.title}
              </Typography>
            </Stack>

            <Typography
              component="h1"
              id="tech-intro-heading"
              sx={{
                m: 0,
                maxWidth: 700,
                fontSize: { xs: "clamp(2.75rem, 13vw, 4.2rem)", lg: "clamp(4.2rem, 6vw, 5.7rem)" },
                fontWeight: 800,
                lineHeight: 1.02,
                letterSpacing: "-.045em",
                color: ax.inverseText,
                textWrap: "balance",
                animation: "heroSlideInLeft 0.85s cubic-bezier(0.16, 1, 0.3, 1) 0.18s backwards",
                "@media (prefers-reduced-motion: reduce)": { animation: "none" },
              }}
            >
              {messages.technology.title}
            </Typography>

            {intro.subtitle && (
              <Typography
                component="p"
                sx={{
                  mt: { xs: 4, md: 5 },
                  mb: 0,
                  maxWidth: 650,
                  color: ax.inverseMuted,
                  fontSize: { xs: "1.2rem", sm: "1.4rem", md: "1.6rem" },
                  fontWeight: 600,
                  lineHeight: 1.35,
                  letterSpacing: "-.015em",
                  textWrap: "balance",
                  animation: "heroSlideInLeft 0.88s cubic-bezier(0.16, 1, 0.3, 1) 0.32s backwards",
                  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
                }}
              >
                {content.heroSubtitle}
              </Typography>
            )}

            <Typography
              variant="body1"
              sx={{
                mt: 2.5,
                maxWidth: 650,
                color: ax.inverseMuted,
                fontSize: { xs: "1rem", sm: "1.1rem" },
                lineHeight: 1.75,
                textWrap: "pretty",
                animation: "heroSlideInLeft 0.88s cubic-bezier(0.16, 1, 0.3, 1) 0.44s backwards",
                "@media (prefers-reduced-motion: reduce)": { animation: "none" },
              }}
            >
              {content.heroDescription}
            </Typography>

            <Box
              sx={{
                mt: { xs: 4, md: 5 },
                pt: 2.5,
                borderTop: `1px solid ${ax.inverseBorder}`,
                display: "flex",
                flexWrap: "wrap",
                gap: { xs: 2, sm: 3.5 },
                animation: "heroSlideInLeft 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.56s backwards",
                "@media (prefers-reduced-motion: reduce)": { animation: "none" },
              }}
            >
              {content.heroPillars.map((label, index) => (
                <Stack key={`tech-pillar-${index}`} direction="row" spacing={1} alignItems="center">
                  <Box aria-hidden="true" sx={{ width: 5, height: 5, borderRadius: "50%", bgcolor: ax.inverseFire }} />
                  <Typography sx={{ color: ax.inverseMuted, fontSize: { xs: ".78rem", sm: ".9rem" }, fontWeight: 700 }}>
                    {label}
                  </Typography>
                </Stack>
              ))}
            </Box>
          </Stack>

          <Box
            sx={{
              position: "relative",
              minHeight: { xs: 390, sm: 500, lg: 570 },
              display: "grid",
              placeItems: "center",
              isolation: "isolate",
              animation: "heroSlideInRight 0.95s cubic-bezier(0.16, 1, 0.3, 1) 0.25s backwards",
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            }}
          >
            <Box
              aria-hidden="true"
              sx={{
                position: "absolute",
                width: { xs: 320, sm: 450, lg: 500 },
                aspectRatio: "1",
                borderRadius: "50%",
                border: `1px solid ${tint(ax.inverseAccent, 34)}`,
                boxShadow: `inset 0 0 90px ${tint(ax.inverseAccent, 6)}`,
              }}
            />
            <Box
              aria-hidden="true"
              sx={{
                position: "absolute",
                width: { xs: 240, sm: 350, lg: 390 },
                aspectRatio: "1",
                borderRadius: "50%",
                border: `1px solid ${ax.inverseBorder}`,
                bgcolor: tint(ax.inverseSurface, 42),
                boxShadow: `0 34px 90px ${ax.shadow}`,
              }}
            />
            <Box
              aria-hidden="true"
              sx={{
                position: "absolute",
                width: { xs: 170, sm: 250, lg: 280 },
                height: { xs: 170, sm: 250, lg: 280 },
                borderRadius: "50%",
                background:
                  `radial-gradient(circle, ${tint(ax.inverseAccent, 25)} 0%, ${tint(ax.inverseAccent, 12)} 45%, transparent 70%)`,
                filter: "blur(24px)",
              }}
            />

            <Box
              component="img"
              src="/assets/nofire-product-canisters.png"
                alt={content.heroImageAlt}
              width={1024}
              height={1024}
              loading="eager"
              fetchPriority="high"
              sx={{
                position: "relative",
                zIndex: 1,
                display: "block",
                width: { xs: "min(92%, 390px)", sm: "min(90%, 520px)", lg: "min(95%, 570px)" },
                height: "auto",
                objectFit: "contain",
                filter: `drop-shadow(0 30px 24px ${ax.shadow}) drop-shadow(0 0 20px ${tint(ax.inverseAccent, 12)})`,
                transition: "transform 0.35s ease, filter 0.35s ease",
                "&:hover": {
                  transform: "translateY(-6px) scale(1.02)",
                  filter: `drop-shadow(0 36px 30px ${ax.shadow}) drop-shadow(0 0 28px ${tint(ax.inverseAccent, 22)})`,
                },
                "@media (prefers-reduced-motion: reduce)": {
                  transition: "none",
                  "&:hover": { transform: "none" },
                },
              }}
            />

            <Chip
              icon={<ScienceOutlinedIcon aria-hidden="true" sx={{ fontSize: "1.05rem !important" }} />}
              label={content.heroBadge}
              sx={{
                position: "absolute",
                zIndex: 2,
                right: { xs: 0, sm: 10, lg: -10 },
                bottom: { xs: 6, sm: 24, lg: 32 },
                maxWidth: "calc(100% - 16px)",
                height: "auto",
                py: 0.75,
                bgcolor: ax.inverseBg,
                color: ax.inverseText,
                border: `1px solid ${tint(ax.inverseAccent, 30)}`,
                borderRadius: "4px 14px 4px 4px",
                boxShadow: `0 12px 30px ${ax.shadow}`,
                fontWeight: 800,
                letterSpacing: ".035em",
                transition: "transform 0.25s ease, border-color 0.25s ease",
                "&:hover": {
                  transform: "translateY(-2px)",
                  borderColor: tint(ax.inverseAccent, 50),
                },
                "& .MuiChip-icon": { color: ax.inverseAccent },
                "& .MuiChip-label": { whiteSpace: "normal", py: 0.25 },
              }}
            />
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default TechnologyHero;
