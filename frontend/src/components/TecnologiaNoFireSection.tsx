import React from "react";
import { Box, Chip, Container, Stack, Typography } from "@mui/material";
import WhatshotRoundedIcon from "@mui/icons-material/WhatshotRounded";
import YardRoundedIcon from "@mui/icons-material/YardRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import useReveal from "../hooks/useReveal";
import { ax, tint } from "../theme";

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
        background: `radial-gradient(circle at top right, ${ax.surface} 0%, ${ax.bg} 55%, ${ax.bg} 100%)`,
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
          background: `radial-gradient(circle at center, ${tint(ax.accentSolid, 12)} 0%, transparent 65%)`,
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
          border: `1px solid ${tint(ax.accentSolid, 20)}`,
          background: `radial-gradient(circle, ${tint(ax.accentSolid, 18)} 0%, ${tint(ax.accentSolid, 0)} 70%)`,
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
                color: tint(ax.accentText, 75),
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
                  backgroundImage: `linear-gradient(120deg, ${ax.fireSolid} 0%, ${ax.fireSolid} 35%, ${ax.surface} 55%, ${ax.accentSolid} 80%, ${ax.fireSolid} 100%)`,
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
                  backgroundImage: `linear-gradient(135deg, ${ax.limeSolid} 0%, ${ax.accentSolid} 50%, ${ax.accentSolid} 100%)`,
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
                color: tint(ax.text, 82),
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
                    color: tint(ax.text, 90),
                    borderColor: tint(ax.limeSolid, 60),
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
                background: ax.surface,
                border: `1px solid ${tint(ax.accentSolid, 18)}`,
                boxShadow: `0 24px 50px ${ax.shadow}`,
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                Por que ele é diferente?
              </Typography>

              <Typography variant="body1" sx={{ color: tint(ax.text, 78) }}>
                A formulação NoFire interage com a superfície criando uma camada térmica inteligente. Quando exposta ao calor, ela
                libera compostos que absorvem energia e neutralizam a ignição, enquanto mantém a integridade do material protegido.
              </Typography>

              <Typography variant="body2" sx={{ color: tint(ax.text, 64) }}>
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
                    background: ax.surface,
                    border: `1px solid ${tint(ax.limeSolid, 18)}`,
                    boxShadow: `0 14px 32px ${ax.shadow}`,
                    transition: "transform 0.25s ease, border-color 0.25s ease",
                    "&:hover": {
                      transform: "translateY(-6px)",
                      borderColor: tint(ax.limeSolid, 40),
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
                      background: tint(ax.limeSolid, 15),
                      border: `1px solid ${tint(ax.limeSolid, 45)}`,
                    }}
                  >
                    <Icon sx={{ color: tint(ax.accentText, 90) }} />
                  </Box>

                  <Stack spacing={1}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: tint(ax.text, 92) }}>
                      {title}
                    </Typography>
                    <Typography variant="body2" sx={{ color: tint(ax.text, 75) }}>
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
