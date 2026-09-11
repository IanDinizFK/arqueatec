import React from "react";
import { Box, Chip, Container, Stack, Typography, alpha } from "@mui/material";
import WhatshotRoundedIcon from "@mui/icons-material/WhatshotRounded";
import YardRoundedIcon from "@mui/icons-material/YardRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import useReveal from "../hooks/useReveal";

const featureItems = [
  {
    icon: WhatshotRoundedIcon,
    title: "Extinção imediata",
    description: "Neutraliza focos em tecidos, revestimentos e vegetação antes que o fogo se espalhe.",
  },
  {
    icon: ShieldRoundedIcon,
    title: "Barreira inteligente",
    description: "Cria uma película antichamas que protege ambientes, equipamentos e pessoas.",
  },
  {
    icon: YardRoundedIcon,
    title: "Sustentável",
    description: "Formulação biodegradável, atóxica e acessível para operações em larga escala.",
  },
];

const hashTags = [
  "#biotecnology",
  "#antichamas",
  "#incendios",
  "#incendie",
  "#NoFire",
  "#arqueatec",
];

const TecnologiaNoFireSection: React.FC = () => {
  const { ref, isVisible } = useReveal<HTMLDivElement>({ threshold: 0.3, rootMargin: "-10% 0px" });

  return (
    <Box
      component="section"
      ref={ref}
      sx={{
        position: "relative",
        width: "100vw",
        left: "50%",
        overflow: "hidden",
        py: { xs: 10, md: 14 },
        background: "radial-gradient(circle at top right, #102944 0%, #050b13 55%, #02060a 100%)",
        color: "common.white",
        opacity: isVisible ? 1 : 0,
        transformStyle: "preserve-3d",
        transition: "opacity 0.95s ease, transform 0.95s ease",
        transform: isVisible ? "translateX(-50%) rotateX(0deg)" : "translateX(-50%) rotateX(8deg)",
        "@keyframes gradientSweep": {
          "0%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
          "100%": { backgroundPosition: "0% 50%" },
        },
        "@keyframes pulseRing": {
          "0%": { transform: "scale(0.95)", opacity: 0.35 },
          "50%": { transform: "scale(1)", opacity: 0.65 },
          "100%": { transform: "scale(0.95)", opacity: 0.35 },
        },
      }}
    >
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at center, rgba(4, 128, 219, 0.12) 0%, transparent 65%)",
        }}
      />

      <Box
        sx={{
          position: "absolute",
          top: { xs: "10%", md: "-20%" },
          right: { xs: "-18%", md: "-8%" },
          width: { xs: 280, md: 520 },
          height: { xs: 280, md: 520 },
          borderRadius: "50%",
          border: `1px solid ${alpha("#29b6f6", 0.2)}`,
          background: "radial-gradient(circle, rgba(41, 182, 246, 0.18) 0%, rgba(41, 182, 246, 0) 70%)",
          animation: "pulseRing 14s ease-in-out infinite",
          filter: "blur(0.5px)",
        }}
      />

      <Container
        maxWidth="xl"
        sx={{
          position: "relative",
          zIndex: 1,
          px: { xs: 3, sm: 4, md: 8 },
          transition: "transform 0.95s ease 0.1s, opacity 0.95s ease 0.1s",
          transform: isVisible ? "translateY(0)" : "translateY(80px)",
          opacity: isVisible ? 1 : 0,
        }}
      >
        <Stack spacing={{ xs: 6, md: 8 }}>
          <Stack spacing={{ xs: 3, md: 4 }} alignItems={{ xs: "flex-start", md: "center" }} textAlign={{ xs: "left", md: "center" }}>
            <Typography
              variant="overline"
              sx={{
                fontWeight: 700,
                letterSpacing: 1.8,
                color: alpha("#76d1ff", 0.75),
              }}
            >
              TECNOLOGIA NOFIRE
            </Typography>

            <Box
              sx={{
                position: "relative",
                width: "100%",
                display: "grid",
                justifyItems: "center",
              }}
            >
              <Typography
                variant="h2"
                sx={{
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: 4,
                  backgroundImage: "linear-gradient(120deg, #ffd76f 0%, #fff2b0 35%, #f7fffe 55%, #5fe0ff 80%, #ffd76f 100%)",
                  backgroundSize: "200% 200%",
                  backgroundClip: "text",
                  color: "transparent",
                  animation: "gradientSweep 10s ease infinite",
                  mb: { xs: 1, md: 2 },
                }}
              >
                Inteligente · Rentável · Sustentável
              </Typography>

              <Typography
                variant="h3"
                sx={{
                  fontWeight: 800,
                  lineHeight: 1,
                  letterSpacing: 2,
                  backgroundImage: "linear-gradient(135deg, #4de2a5 0%, #02b2ff 50%, #5a73ff 100%)",
                  backgroundSize: "180% 180%",
                  backgroundClip: "text",
                  color: "transparent",
                  animation: "gradientSweep 12s ease alternate infinite",
                }}
              >
                NoFire protege antes que o fogo comece
              </Typography>
            </Box>

            <Typography
              variant="body1"
              sx={{
                color: alpha("#eaf6ff", 0.82),
                maxWidth: 760,
              }}
            >
              NoFire é o produto desenvolvido pela Arqueatec para extinguir as chamas em tecidos, revestimentos e vegetação. Ele atua
              como uma barreira antichamas, impedindo que o fogo se propague e protegendo ambientes, equipes e ativos críticos. Uma
              solução biodegradável, atóxica e de baixo custo pensada para o campo e para a cidade.
            </Typography>

            <Stack direction="row" spacing={1.5} flexWrap="wrap" justifyContent={{ xs: "flex-start", md: "center" }}>
              {hashTags.map((hash) => (
                <Chip
                  key={hash}
                  label={hash}
                  variant="outlined"
                  sx={{
                    color: alpha("#eaf6ff", 0.9),
                    borderColor: alpha("#4de2a5", 0.6),
                    fontWeight: 600,
                    backdropFilter: "blur(6px)",
                    borderRadius: 999,
                  }}
                />
              ))}
            </Stack>
          </Stack>

          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={{ xs: 4, md: 5 }}
            alignItems={{ xs: "stretch", md: "flex-start" }}
          >
            <Box
              sx={{
                flex: 1,
                p: { xs: 3, md: 4 },
                borderRadius: 3,
                background: alpha("#102944", 0.65),
                border: `1px solid ${alpha("#66d9ff", 0.18)}`,
                boxShadow: `0 24px 50px ${alpha("#050f1a", 0.6)}`,
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                Por que ele é diferente?
              </Typography>

              <Typography variant="body1" sx={{ color: alpha("#eaf6ff", 0.78) }}>
                A formulação NoFire interage com a superfície criando uma camada térmica inteligente. Quando exposta ao calor, ela
                libera compostos que absorvem energia e neutralizam a ignição, enquanto mantém a integridade do material protegido.
              </Typography>

              <Typography variant="body2" sx={{ color: alpha("#eaf6ff", 0.64) }}>
                Aplicação prática em pulverização, embebição, pintura ou adição em revestimentos industriais, com resultados
                comprovados em campo.
              </Typography>
            </Box>

            <Stack
              spacing={2.5}
              sx={{
                flex: 1,
                width: "100%",
              }}
            >
              {featureItems.map(({ icon: Icon, title, description }) => (
                <Stack
                  key={title}
                  direction="row"
                  spacing={2.5}
                  alignItems="flex-start"
                  sx={{
                    p: { xs: 2.5, md: 3 },
                    borderRadius: 2.5,
                    background: alpha("#0b1624", 0.7),
                    border: `1px solid ${alpha("#4de2a5", 0.18)}`,
                    boxShadow: `0 14px 32px ${alpha("#01060c", 0.6)}`,
                    transition: "transform 0.25s ease, border-color 0.25s ease",
                    "&:hover": {
                      transform: "translateY(-6px)",
                      borderColor: alpha("#4de2a5", 0.4),
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      background: alpha("#4de2a5", 0.15),
                      border: `1px solid ${alpha("#4de2a5", 0.45)}`,
                    }}
                  >
                    <Icon sx={{ color: alpha("#5fe0ff", 0.9) }} />
                  </Box>

                  <Stack spacing={1}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: alpha("#eaf6ff", 0.92) }}>
                      {title}
                    </Typography>
                    <Typography variant="body2" sx={{ color: alpha("#eaf6ff", 0.75) }}>
                      {description}
                    </Typography>
                  </Stack>
                </Stack>
              ))}
            </Stack>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
};

export default TecnologiaNoFireSection;
