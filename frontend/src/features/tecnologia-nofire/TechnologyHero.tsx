import React from "react";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import { Box, Chip, Container, Stack, Typography } from "@mui/material";
import { TECHNOLOGY_CONTENT } from "./technology-content";

const TECHNOLOGY_PILLARS = [
  "Mecanismos de ação",
  "Cenários de aplicação",
  "Segurança operacional",
] as const;

export const TechnologyHero: React.FC = () => {
  const { intro } = TECHNOLOGY_CONTENT;

  return (
    <Box
      component="section"
      aria-labelledby="tech-intro-heading"
      sx={{
        position: "relative",
        overflow: "hidden",
        bgcolor: "#07172b",
        color: "#ffffff",
        borderBottom: "1px solid rgba(255,255,255,.08)",
      }}
    >
      <Box
        aria-hidden="true"
        sx={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 70% 60% at 8% 0%, rgba(25,118,210,.3) 0%, transparent 66%), radial-gradient(circle at 88% 58%, rgba(56,189,248,.14) 0%, transparent 42%)",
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
            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
              <Box aria-hidden="true" sx={{ width: 44, height: 2, bgcolor: "#38bdf8" }} />
              <Typography
                variant="overline"
                sx={{ color: "#38bdf8", fontWeight: 800, letterSpacing: ".16em" }}
              >
                {intro.eyebrow}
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
                color: "#ffffff",
                textWrap: "balance",
              }}
            >
              {intro.title}
            </Typography>

            {intro.subtitle && (
              <Typography
                component="p"
                sx={{
                  mt: { xs: 4, md: 5 },
                  mb: 0,
                  maxWidth: 650,
                  color: "#e2e8f0",
                  fontSize: { xs: "1.2rem", sm: "1.4rem", md: "1.6rem" },
                  fontWeight: 600,
                  lineHeight: 1.35,
                  letterSpacing: "-.015em",
                  textWrap: "balance",
                }}
              >
                {intro.subtitle}
              </Typography>
            )}

            <Typography
              variant="body1"
              sx={{
                mt: 2.5,
                maxWidth: 650,
                color: "#aebfce",
                fontSize: { xs: "1rem", sm: "1.1rem" },
                lineHeight: 1.75,
                textWrap: "pretty",
              }}
            >
              {intro.description}
            </Typography>

            <Box
              sx={{
                mt: { xs: 4, md: 5 },
                pt: 2.5,
                borderTop: "1px solid rgba(255,255,255,.14)",
                display: "flex",
                flexWrap: "wrap",
                gap: { xs: 2, sm: 3.5 },
              }}
            >
              {TECHNOLOGY_PILLARS.map((label) => (
                <Stack key={label} direction="row" spacing={1} alignItems="center">
                  <Box aria-hidden="true" sx={{ width: 5, height: 5, borderRadius: "50%", bgcolor: "#f59e0b" }} />
                  <Typography sx={{ color: "#d7e3eb", fontSize: { xs: ".78rem", sm: ".9rem" }, fontWeight: 700 }}>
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
            }}
          >
            <Box
              aria-hidden="true"
              sx={{
                position: "absolute",
                width: { xs: 320, sm: 450, lg: 500 },
                aspectRatio: "1",
                borderRadius: "50%",
                border: "1px solid rgba(56,189,248,.34)",
                boxShadow: "inset 0 0 90px rgba(56,189,248,.06)",
              }}
            />
            <Box
              aria-hidden="true"
              sx={{
                position: "absolute",
                width: { xs: 240, sm: 350, lg: 390 },
                aspectRatio: "1",
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,.14)",
                bgcolor: "rgba(13,40,69,.42)",
                boxShadow: "0 34px 90px rgba(0,0,0,.3)",
              }}
            />
            <Box
              aria-hidden="true"
              sx={{
                position: "absolute",
                width: { xs: 170, sm: 250, lg: 280 },
                height: { xs: 170, sm: 250, lg: 280 },
                borderRadius: "50%",
                bgcolor: "rgba(56,189,248,.1)",
                filter: "blur(12px)",
              }}
            />

            <Box
              component="img"
              src="/assets/nofire-product-canisters.png"
              alt="Três embalagens de 5 litros da tecnologia NoFire"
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
                filter: "drop-shadow(0 30px 24px rgba(0,0,0,.36))",
              }}
            />

            <Chip
              icon={<ScienceOutlinedIcon aria-hidden="true" sx={{ fontSize: "1.05rem !important" }} />}
              label={intro.badge}
              sx={{
                position: "absolute",
                zIndex: 2,
                right: { xs: 0, sm: 10, lg: -10 },
                bottom: { xs: 6, sm: 24, lg: 32 },
                maxWidth: "calc(100% - 16px)",
                height: "auto",
                py: 0.75,
                bgcolor: "#0a192f",
                color: "#ffffff",
                border: "1px solid rgba(56,189,248,.3)",
                borderRadius: "4px 14px 4px 4px",
                boxShadow: "0 12px 30px rgba(0,0,0,.28)",
                fontWeight: 800,
                letterSpacing: ".035em",
                "& .MuiChip-icon": { color: "#38bdf8" },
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
