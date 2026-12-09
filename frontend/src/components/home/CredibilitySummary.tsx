import React from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Container,
  Grid,
  Link,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import YardRoundedIcon from "@mui/icons-material/YardRounded";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { HOME_APPROVED_CONTENT } from "../../features/home/home-content";
import { ax, tint } from "../../theme";

const PILLAR_ICONS: Record<string, React.ReactElement> = {
  atoxico: <YardRoundedIcon aria-hidden="true" fontSize="medium" />,
  barreira: <ShieldOutlinedIcon aria-hidden="true" fontSize="medium" />,
  pesquisa: <ScienceOutlinedIcon aria-hidden="true" fontSize="medium" />,
};

/**
 * CredibilitySummary
 * Bloco que resume os pilares científicos e de credibilidade do NoFire.
 * Cobre AC-002 (segundo bloco na ordem), AC-003 (cópia aprovada) e AC-006 (semântica e landmarks).
 */
export const CredibilitySummary: React.FC = () => {
  const { credibility } = HOME_APPROVED_CONTENT;

  return (
    <Box
      component="section"
      aria-labelledby="credibility-heading"
      sx={{
        py: { xs: 8, md: 12 },
        bgcolor: ax.bgAlt, // Slate 50
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      <Container maxWidth="lg">
        {/* Cabeçalho da seção */}
        <Stack spacing={2} sx={{ maxWidth: "760px", mb: { xs: 5, md: 7 } }}>
          <Typography
            variant="caption"
            component="span"
            sx={{
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "primary.main",
            }}
          >
            {credibility.eyebrow}
          </Typography>

          <Typography
            variant="h2"
            id="credibility-heading"
            sx={{
              fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.75rem" },
              fontWeight: 700,
              color: "text.primary",
              letterSpacing: "-0.01em",
              lineHeight: 1.25,
              textWrap: "balance",
            }}
          >
            {credibility.title}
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
            {credibility.description}
          </Typography>
        </Stack>

        {/* Pilares em Grid */}
        <Grid container spacing={{ xs: 3, md: 4 }}>
          {credibility.pillars.map((pillar) => (
            <Grid size={{ xs: 12, md: 4 }} key={pillar.id}>
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 3, sm: 4 },
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  borderRadius: 3,
                  border: "1px solid",
                  borderColor: ax.border,
                  bgcolor: ax.surface,
                  transition: "border-color 0.2s ease, box-shadow 0.2s ease",
                  "&:hover": {
                    borderColor: "primary.light",
                    boxShadow: `0 10px 25px -5px ${ax.shadow}`,
                  },
                  "@media (prefers-reduced-motion: reduce)": {
                    transition: "none",
                  },
                }}
              >
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: tint(ax.accentSolid, 8),
                    color: "primary.main",
                    mb: 2.5,
                  }}
                >
                  {PILLAR_ICONS[pillar.id] || <ShieldOutlinedIcon aria-hidden="true" />}
                </Box>

                <Typography
                  variant="h3"
                  component="h3"
                  sx={{
                    fontSize: "1.25rem",
                    fontWeight: 700,
                    color: "text.primary",
                    mb: 1.5,
                    lineHeight: 1.3,
                    textWrap: "balance",
                  }}
                >
                  {pillar.title}
                </Typography>

                <Typography
                  variant="body2"
                  sx={{
                    color: "text.secondary",
                    lineHeight: 1.6,
                    flex: 1,
                    textWrap: "pretty",
                  }}
                >
                  {pillar.description}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>

        {/* Link para aprofundamento */}
        {credibility.deepLink && (
          <Box sx={{ mt: { xs: 4, md: 6 } }}>
            <Link
              component={RouterLink}
              to={credibility.deepLink.href}
              underline="hover"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 1,
                fontWeight: 600,
                fontSize: "1rem",
                color: "primary.main",
                minHeight: 44,
                "&:focus-visible": {
                  outline: `2px solid ${ax.focus}`,
                  outlineOffset: 3,
                  borderRadius: 1,
                },
              }}
            >
              <span>{credibility.deepLink.label}</span>
              <ArrowForwardRoundedIcon aria-hidden="true" fontSize="small" />
            </Link>
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default CredibilitySummary;
