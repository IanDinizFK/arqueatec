import React from "react";
import { Box, Container, Stack, Typography } from "@mui/material";
import { ax, tint } from "../../theme";

export interface InstitutionalPageHeroProps {
  readonly headingId: string;
  readonly eyebrow: string;
  readonly title: React.ReactNode;
  readonly description: React.ReactNode;
  readonly pillars: readonly string[];
  readonly visual: React.ReactNode;
}

/**
 * Moldura visual compartilhada pelos heroes das páginas institucionais.
 * O conteúdo lateral permanece específico de cada seção.
 */
export const InstitutionalPageHero: React.FC<InstitutionalPageHeroProps> = ({
  headingId,
  eyebrow,
  title,
  description,
  pillars,
  visual,
}) => (
  <Box
    component="header"
    aria-labelledby={headingId}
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
          gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(440px, .88fr)" },
          gap: { xs: 6, lg: 8 },
          alignItems: "center",
        }}
      >
        <Stack sx={{ maxWidth: 720, minWidth: 0 }}>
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
            <Box aria-hidden="true" sx={{ width: 44, height: 2, flexShrink: 0, bgcolor: ax.inverseAccent }} />
            <Typography
              variant="overline"
              sx={{ color: ax.inverseAccent, fontWeight: 800, letterSpacing: ".16em" }}
            >
              {eyebrow}
            </Typography>
          </Stack>

          <Typography
            component="h1"
            id={headingId}
            sx={{
              m: 0,
              maxWidth: 700,
              fontSize: { xs: "clamp(2.75rem, 13vw, 4.2rem)", lg: "clamp(4.2rem, 6vw, 5.7rem)" },
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: "-.045em",
              color: ax.inverseText,
              textWrap: "balance",
              overflowWrap: "anywhere",
              animation: "heroSlideInLeft 0.85s cubic-bezier(0.16, 1, 0.3, 1) 0.18s backwards",
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            }}
          >
            {title}
          </Typography>

          <Typography
            component="p"
            sx={{
              mt: { xs: 3.5, md: 4.5 },
              mb: 0,
              maxWidth: 650,
              color: ax.inverseMuted,
              fontSize: { xs: "1rem", sm: "1.1rem" },
              lineHeight: 1.75,
              textWrap: "pretty",
              animation: "heroSlideInLeft 0.88s cubic-bezier(0.16, 1, 0.3, 1) 0.35s backwards",
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            }}
          >
            {description}
          </Typography>

          <Box
            sx={{
              mt: { xs: 4, md: 5 },
              pt: 2.5,
              borderTop: `1px solid ${ax.inverseBorder}`,
              display: "flex",
              flexWrap: "wrap",
              gap: { xs: 2, sm: 3.5 },
              animation: "heroSlideInLeft 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.5s backwards",
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            }}
          >
            {pillars.map((label, index) => (
              <Stack key={`hero-pillar-${index}`} direction="row" spacing={1} alignItems="center">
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
            minWidth: 0,
            animation: "heroSlideInRight 0.95s cubic-bezier(0.16, 1, 0.3, 1) 0.25s backwards",
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        >
          {visual}
        </Box>
      </Box>
    </Container>
  </Box>
);

export default InstitutionalPageHero;
