import React from "react";
import { Box, Container, Stack, Typography } from "@mui/material";
import { ABOUT_CONTENT } from "./about-content";
import { APPROVED_TEAM_MEMBERS } from "./team-members";

const HERO_TEAM = APPROVED_TEAM_MEMBERS.slice(0, 4);

export const AboutHero: React.FC = () => {
  const { intro } = ABOUT_CONTENT;

  return (
    <Box
      component="section"
      aria-labelledby="about-intro-heading"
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
            "radial-gradient(ellipse 70% 55% at 10% 0%, rgba(25,118,210,.28) 0%, transparent 66%), radial-gradient(circle at 92% 86%, rgba(5,150,105,.18) 0%, transparent 48%)",
          pointerEvents: "none",
        }}
      />

      <Container maxWidth="xl" sx={{ position: "relative", py: { xs: 6, sm: 8, lg: 10 } }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) minmax(480px, .88fr)" },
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
                Arqueatec
              </Typography>
            </Stack>

            <Typography
              component="h1"
              id="about-intro-heading"
              sx={{
                m: 0,
                fontSize: { xs: "clamp(2.75rem, 14vw, 4.25rem)", lg: "clamp(4.5rem, 6.4vw, 6rem)" },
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
                maxWidth: 640,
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
                display: "grid",
                gridTemplateColumns: "repeat(3, auto)",
                justifyContent: "start",
                columnGap: { xs: 2, sm: 4 },
              }}
            >
              {["Ciência", "Campo", "Impacto"].map((label) => (
                <Stack key={label} direction="row" spacing={1} alignItems="center">
                  <Box aria-hidden="true" sx={{ width: 5, height: 5, borderRadius: "50%", bgcolor: "#f59e0b" }} />
                  <Typography sx={{ color: "#d7e3eb", fontSize: { xs: ".78rem", sm: ".9rem" }, fontWeight: 700 }}>
                    {label}
                  </Typography>
                </Stack>
              ))}
            </Box>
          </Stack>

          <Box sx={{ position: "relative", px: { xs: 0, sm: 4, lg: 0 }, pb: { xs: 2, lg: 3 } }}>
            <Box
              aria-hidden="true"
              sx={{
                position: "absolute",
                right: { xs: -24, sm: 0, lg: -56 },
                top: { xs: -24, lg: -42 },
                width: { xs: 150, lg: 210 },
                height: { xs: 150, lg: 210 },
                border: "1px solid rgba(56,189,248,.38)",
                borderRadius: "50%",
              }}
            />
            <Box
              sx={{
                position: "relative",
                display: "grid",
                gridTemplateColumns: "1.08fr .92fr",
                gridTemplateRows: { xs: "190px 190px", sm: "260px 260px", lg: "280px 280px" },
                gap: { xs: 1.25, sm: 2 },
              }}
            >
              {HERO_TEAM.map((member, index) => (
                <Box
                  key={member.id}
                  sx={{
                    position: "relative",
                    overflow: "hidden",
                    borderRadius:
                      index === 0
                        ? "48% 8px 8px 8px"
                        : index === 3
                          ? "8px 8px 48% 8px"
                          : "8px",
                    transform: index === 1 ? "translateY(24px)" : index === 2 ? "translateY(-8px)" : "none",
                    border: "1px solid rgba(255,255,255,.12)",
                    boxShadow: index === 0 ? "0 24px 55px rgba(0,0,0,.3)" : "none",
                  }}
                >
                  <Box
                    component="img"
                    src={member.image}
                    alt={member.alt}
                    width={420}
                    height={560}
                    loading={index < 2 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : "auto"}
                    sx={{
                      display: "block",
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: member.objectPosition ?? "center",
                      filter: "saturate(.78) contrast(1.04)",
                    }}
                  />
                  <Box
                    aria-hidden="true"
                    sx={{
                      position: "absolute",
                      inset: 0,
                      background: "linear-gradient(180deg, transparent 55%, rgba(7,23,43,.42) 100%)",
                      pointerEvents: "none",
                    }}
                  />
                </Box>
              ))}
            </Box>

            <Box
              sx={{
                position: "absolute",
                left: { xs: -8, sm: 12, lg: -28 },
                bottom: { xs: 0, lg: 2 },
                px: 2,
                py: 1.25,
                bgcolor: "#0a192f",
                color: "#ffffff",
                borderRadius: "4px 14px 4px 4px",
                border: "1px solid rgba(56,189,248,.28)",
                boxShadow: "0 12px 30px rgba(0,0,0,.28)",
              }}
            >
              <Typography variant="caption" sx={{ display: "block", fontWeight: 800, letterSpacing: ".08em" }}>
                EQUIPE ARQUEATEC
              </Typography>
            </Box>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default AboutHero;
