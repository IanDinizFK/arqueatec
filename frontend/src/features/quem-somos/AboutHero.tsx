import React from "react";
import { Box, Container, Stack, Typography } from "@mui/material";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import { ABOUT_CONTENT } from "./about-content";
import { useI18n } from "../../i18n/useI18n";
import { ax, tint } from "../../theme";

export const AboutHero: React.FC = () => {
  const { intro } = ABOUT_CONTENT;
  const { messages } = useI18n();

  return (
    <Box
      component="section"
      aria-labelledby="about-intro-heading"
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
            `radial-gradient(ellipse 70% 55% at 10% 0%, ${tint(ax.inverseAccent, 28)} 0%, transparent 66%), radial-gradient(circle at 92% 86%, ${tint(ax.inverseAccent, 18)} 0%, transparent 48%)`,
          pointerEvents: "none",
        }}
      />

      <Container maxWidth="xl" sx={{ position: "relative", py: { xs: 6, sm: 8, lg: 10 } }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) minmax(480px, .95fr)" },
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
                color: ax.inverseText,
                textWrap: "balance",
                animation: "heroSlideInLeft 0.85s cubic-bezier(0.16, 1, 0.3, 1) 0.18s backwards",
                "@media (prefers-reduced-motion: reduce)": { animation: "none" },
              }}
            >
              {messages.about.title}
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
                {messages.about.localized.heroSubtitle}
              </Typography>
            )}

            <Typography
              variant="body1"
              sx={{
                mt: 2.5,
                maxWidth: 640,
                color: ax.inverseMuted,
                fontSize: { xs: "1rem", sm: "1.1rem" },
                lineHeight: 1.75,
                textWrap: "pretty",
                animation: "heroSlideInLeft 0.88s cubic-bezier(0.16, 1, 0.3, 1) 0.44s backwards",
                "@media (prefers-reduced-motion: reduce)": { animation: "none" },
              }}
            >
              {messages.about.description}
            </Typography>

            <Box
              sx={{
                mt: { xs: 4, md: 5 },
                pt: 2.5,
                borderTop: `1px solid ${ax.inverseBorder}`,
                display: "grid",
                gridTemplateColumns: "repeat(3, auto)",
                justifyContent: "start",
                columnGap: { xs: 2, sm: 4 },
                animation: "heroSlideInLeft 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.56s backwards",
                "@media (prefers-reduced-motion: reduce)": { animation: "none" },
              }}
            >
              {messages.about.localized.heroPillars.map((label, index) => (
                <Stack key={`about-pillar-${index}`} direction="row" spacing={1} alignItems="center">
                  <Box aria-hidden="true" sx={{ width: 5, height: 5, borderRadius: "50%", bgcolor: ax.inverseFire }} />
                  <Typography sx={{ color: ax.inverseMuted, fontSize: { xs: ".78rem", sm: ".9rem" }, fontWeight: 700 }}>
                    {label}
                  </Typography>
                </Stack>
              ))}
            </Box>
          </Stack>

          {/* Coluna Visual Direita: Foto Única da Equipe Completa */}
          <Box
            sx={{
              position: "relative",
              px: { xs: 0, sm: 2, lg: 0 },
              pb: { xs: 2, lg: 3 },
              animation: "heroSlideInRight 0.95s cubic-bezier(0.16, 1, 0.3, 1) 0.25s backwards",
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            }}
          >
            {/* Glow radial de fundo decorativo */}
            <Box
              aria-hidden="true"
              sx={{
                position: "absolute",
                inset: "-10%",
                borderRadius: "50%",
                background:
                  `radial-gradient(circle, ${tint(ax.inverseAccent, 24)} 0%, ${tint(ax.inverseAccent, 14)} 48%, transparent 72%)`,
                filter: "blur(36px)",
                pointerEvents: "none",
                zIndex: 0,
              }}
            />

            {/* Anel orbital decorativo */}
            <Box
              aria-hidden="true"
              sx={{
                position: "absolute",
                right: { xs: -16, sm: -8, lg: -36 },
                top: { xs: -16, lg: -32 },
                width: { xs: 160, sm: 220, lg: 260 },
                height: { xs: 160, sm: 220, lg: 260 },
                border: `1px solid ${tint(ax.inverseAccent, 32)}`,
                borderRadius: "50%",
                pointerEvents: "none",
                zIndex: 0,
              }}
            />

            {/* Container da Imagem com borda estilizada e sombras profundas */}
            <Box
              sx={{
                position: "relative",
                zIndex: 1,
                borderRadius: { xs: "20px 6px 20px 6px", sm: "28px 8px 28px 8px" },
                overflow: "hidden",
                border: `1px solid ${ax.inverseBorder}`,
                boxShadow: `0 28px 65px ${ax.shadow}, 0 0 35px ${tint(ax.inverseAccent, 12)}`,
                bgcolor: ax.inverseBg,
                transition: "transform 0.4s ease, border-color 0.4s ease, box-shadow 0.4s ease",
                "&:hover": {
                  borderColor: tint(ax.inverseAccent, 45),
                  boxShadow: `0 34px 75px ${ax.shadow}, 0 0 45px ${tint(ax.inverseAccent, 20)}`,
                },
              }}
            >
              <Box
                component="img"
                src="/assets/team/equipe-completa.jpg"
                alt="Equipe Arqueatec reunida durante apresentação institucional da tecnologia NoFire"
                width={1024}
                height={768}
                loading="eager"
                fetchPriority="high"
                sx={{
                  display: "block",
                  width: "100%",
                  height: "auto",
                  aspectRatio: "4 / 3",
                  objectFit: "cover",
                  objectPosition: "center 22%",
                  transition: "transform 0.45s ease, filter 0.45s ease",
                  "&:hover": {
                    transform: "scale(1.02)",
                  },
                  "@media (prefers-reduced-motion: reduce)": {
                    transition: "none",
                    "&:hover": { transform: "none" },
                  },
                }}
              />

              {/* Vinheta gradiente inferior suave */}
              <Box
                aria-hidden="true"
                sx={{
                  position: "absolute",
                  inset: 0,
                  background:
                    `linear-gradient(180deg, transparent 60%, ${tint(ax.inverseBg, 45)} 100%)`,
                  pointerEvents: "none",
                }}
              />
            </Box>

            {/* Badge de status no canto superior direito */}
            <Box
              sx={{
                position: "absolute",
                zIndex: 2,
                right: { xs: 12, sm: 16, lg: -12 },
                top: { xs: 12, sm: 16, lg: -12 },
                px: 1.75,
                py: 0.75,
                bgcolor: tint(ax.inverseBg, 92),
                backdropFilter: "blur(10px)",
                color: ax.inverseText,
                borderRadius: "30px",
                border: `1px solid ${tint(ax.inverseAccent, 35)}`,
                boxShadow: `0 8px 24px ${ax.shadow}`,
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <Box
                aria-hidden="true"
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  bgcolor: ax.inverseAccent,
                  boxShadow: `0 0 8px ${ax.inverseAccent}`,
                }}
              />
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  letterSpacing: ".04em",
                  color: ax.inverseMuted,
                  fontSize: { xs: ".72rem", sm: ".78rem" },
                }}
              >
                Inovação NoFire • Brasil
              </Typography>
            </Box>

            {/* Card informativo flutuante inferior */}
            <Box
              sx={{
                position: "absolute",
                zIndex: 2,
                left: { xs: 12, sm: 16, lg: -20 },
                bottom: { xs: -12, sm: -14, lg: -16 },
                px: 2.25,
                py: 1.25,
                bgcolor: ax.inverseBg,
                color: ax.inverseText,
                borderRadius: "4px 14px 4px 4px",
                border: `1px solid ${tint(ax.inverseAccent, 35)}`,
                boxShadow: `0 16px 36px ${ax.shadow}`,
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                transition: "transform 0.25s ease, border-color 0.25s ease",
                "&:hover": {
                  transform: "translateY(-2px)",
                  borderColor: tint(ax.inverseAccent, 60),
                },
                "@media (prefers-reduced-motion: reduce)": {
                  transition: "none",
                  "&:hover": { transform: "none" },
                },
              }}
            >
              <Box
                aria-hidden="true"
                sx={{
                  display: "grid",
                  placeItems: "center",
                  width: 36,
                  height: 36,
                  borderRadius: "8px",
                  bgcolor: tint(ax.inverseAccent, 12),
                  color: ax.inverseAccent,
                  flexShrink: 0,
                }}
              >
                <GroupsOutlinedIcon sx={{ fontSize: 22 }} />
              </Box>
              <Box>
                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    fontWeight: 800,
                    letterSpacing: ".08em",
                    color: ax.inverseAccent,
                    fontSize: ".7rem",
                    textTransform: "uppercase",
                    lineHeight: 1.2,
                  }}
                >
                  {messages.content["about.heroTeamLabel"]}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 600,
                    color: ax.inverseText,
                    fontSize: { xs: ".78rem", sm: ".84rem" },
                    lineHeight: 1.3,
                  }}
                >
                  {messages.content["about.heroTeamDescription"]}
                </Typography>
              </Box>
            </Box>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default AboutHero;
