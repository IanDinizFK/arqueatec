import React from "react";
import { Box, Container, Typography } from "@mui/material";
import Grid from "@mui/material/GridLegacy";
import ufpeLogo from "../assets/parceiros/ufpe.png";
import useReveal from "../hooks/useReveal";

type Partner = { name: string; logo: string; url?: string };

const LOGO_WIDTH = 280;
const LOGO_HEIGHT = 100;

const partners: Partner[] = [
  { name: "UFPE 1", logo: ufpeLogo },
  { name: "UFPE 2", logo: ufpeLogo },
  { name: "UFPE 3", logo: ufpeLogo },
  { name: "UFPE 4", logo: ufpeLogo },
];

interface PartnersSectionProps {
  title?: string;
  subtitle?: string;
  width?: number;
  height?: number;
}

const PartnersSection: React.FC<PartnersSectionProps> = ({
  title = "Parceiros",
  subtitle = "Empresas que confiam e colaboram conosco.",
  width = LOGO_WIDTH,
  height = LOGO_HEIGHT,
}) => {
  const { ref, isVisible } = useReveal<HTMLDivElement>({ threshold: 0.15 });

  return (
    <Container
      ref={ref}
      maxWidth="xl"
      disableGutters
      sx={{
        px: 0,
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "translateY(0)" : "translateY(50px)",
        transition: "opacity 0.8s ease, transform 0.8s ease",
      }}
    >
      <Typography variant="h5" fontWeight={700} textAlign="center">
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 1, mb: 4 }}>
        {subtitle}
      </Typography>

      <Grid
        container
        spacing={0}
        justifyContent="center"
        alignItems="center"
      >
        {partners.map((p, idx) => (
          <Grid
            key={`${p.name}-${idx}`}
            item
            xs={6}
            sm={3}
            md={3}
            sx={{ p: 0, m: 0, display: "flex", justifyContent: "center" }}
          >
            <Box
              component="img"
              src={p.logo}
              alt={p.name}
              loading="lazy"
              sx={{
                width,
                height,
                objectFit: "contain",
                display: "block",
                m: 0,
              }}
            />
          </Grid>
        ))}
      </Grid>
    </Container>
  );
};

export default PartnersSection;