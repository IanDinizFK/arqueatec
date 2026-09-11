import React from "react";
import { Box, Container, Stack, Typography, alpha } from "@mui/material";
import AgricultureRoundedIcon from "@mui/icons-material/AgricultureRounded";
import ForestRoundedIcon from "@mui/icons-material/ForestRounded";
import SavingsRoundedIcon from "@mui/icons-material/SavingsRounded";
import useReveal from "../hooks/useReveal";

interface StatConfig {
  id: string;
  label: string;
  value: number;
  formatter: (value: number) => string;
  description: string;
  icon: typeof AgricultureRoundedIcon;
}

interface AnimatedStatProps {
  value: number;
  formatter: (value: number) => string;
  duration?: number;
  active?: boolean;
}

const hectaresFormatter = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 0,
});

const co2Formatter = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 0,
});

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const stats: StatConfig[] = [
  {
    id: "barreira",
    label: "Hectares quadrados de barreira construída",
    value: 1280,
    formatter: (value) => `${hectaresFormatter.format(Math.round(value))} ha`,
    description: "Proteção ativa implementada em 27 fazendas certificadas.",
    icon: AgricultureRoundedIcon,
  },
  {
    id: "co2",
    label: "Quantidade de emissão de CO₂ evitada na atmosfera",
    value: 3420,
    formatter: (value) => `${co2Formatter.format(Math.round(value))} t`,
    description: "Equivalente a 2,4 milhões de árvores jovens preservadas.",
    icon: ForestRoundedIcon,
  },
  {
    id: "economia",
    label: "Ganho econômico com o NoFire",
    value: 1870000,
    formatter: (value) => currencyFormatter.format(Math.round(value)),
    description: "Economia acumulada em seguros, insumos e mão de obra.",
    icon: SavingsRoundedIcon,
  },
];

const AnimatedStat: React.FC<AnimatedStatProps> = React.memo(
  ({ value, formatter, duration = 1400, active = true }) => {
    const [displayValue, setDisplayValue] = React.useState(0);

    React.useEffect(() => {
      if (!active) {
        setDisplayValue(0);
        return;
      }

      let frameId: number;
      let startTime: number | null = null;
      const startValue = 0;

      const step = (timestamp: number) => {
        if (startTime === null) {
          startTime = timestamp;
        }

        const progress = Math.min((timestamp - startTime) / duration, 1);
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        const currentValue = startValue + (value - startValue) * easedProgress;

        setDisplayValue(currentValue);

        if (progress < 1) {
          frameId = window.requestAnimationFrame(step);
        }
      };

      frameId = window.requestAnimationFrame(step);

      return () => {
        window.cancelAnimationFrame(frameId);
      };
    }, [active, duration, value]);

    return (
      <Typography
        variant="h3"
        component="p"
        sx={{
          fontWeight: 800,
          letterSpacing: 0.5,
          fontSize: { xs: "2.1rem", md: "2.6rem" },
        }}
      >
        {formatter(displayValue)}
      </Typography>
    );
  }
);

const ResultadosEmCampoSection: React.FC = () => {
  const { ref, isVisible } = useReveal<HTMLDivElement>({ threshold: 0.3, rootMargin: "-10% 0px" });

  return (
    <Box
      component="section"
      ref={ref}
      sx={{
        position: "relative",
        width: "100vw",
        left: "50%",
        transform: isVisible ? "translate(-50%, 0)" : "translate(-50%, 60px)",
        opacity: isVisible ? 1 : 0,
        transition: "transform 0.9s ease, opacity 0.9s ease",
        overflow: "hidden",
        color: "common.white",
        background: "linear-gradient(140deg, #09426a 0%, #0b72a2 45%, #04956c 100%)",
        mb: { xs: 6, md: 10 },
        py: { xs: 8, md: 12 },
        "@keyframes glowPulse": {
          "0%": { opacity: 0.35, transform: "scale(1)" },
          "50%": { opacity: 0.7, transform: "scale(1.1)" },
          "100%": { opacity: 0.35, transform: "scale(1)" },
        },
        "@keyframes float": {
          "0%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(-24px, 18px, 0)" },
          "100%": { transform: "translate3d(0, 0, 0)" },
        },
      }}
    >
      <Box
        sx={{
          position: "absolute",
          top: "-20%",
          right: "-10%",
          width: { xs: 240, md: 420 },
          height: { xs: 240, md: 420 },
          background: "radial-gradient(circle, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 70%)",
          animation: "float 20s ease-in-out infinite",
          zIndex: 0,
        }}
      />

      <Box
        sx={{
          position: "absolute",
          bottom: "-25%",
          left: "-10%",
          width: { xs: 220, md: 360 },
          height: { xs: 220, md: 360 },
          background: "radial-gradient(circle, rgba(23,168,116,0.45) 0%, rgba(23,168,116,0) 70%)",
          filter: "blur(0px)",
          animation: "glowPulse 14s ease-in-out infinite",
          zIndex: 0,
        }}
      />

      <Container
        maxWidth="xl"
        sx={{
          position: "relative",
          zIndex: 1,
          px: { xs: 3, sm: 4, md: 8 },
          transition: "transform 0.9s ease 0.1s, opacity 0.9s ease 0.1s",
          transform: isVisible ? "translateY(0)" : "translateY(70px)",
          opacity: isVisible ? 1 : 0,
        }}
      >
        <Stack
          spacing={2}
          alignItems={{ xs: "flex-start", md: "center" }}
          textAlign={{ xs: "left", md: "center" }}
          sx={{ maxWidth: 780, mx: "auto" }}
        >
          <Typography
            variant="overline"
            sx={{
              fontWeight: 700,
              letterSpacing: 1.5,
              color: alpha("#ffffff", 0.75),
            }}
          >
            RESULTADOS EM CAMPO
          </Typography>

          <Typography
            variant="h3"
            sx={{
              fontWeight: 800,
              lineHeight: 1.05,
              textShadow: "0 12px 28px rgba(5, 29, 40, 0.4)",
            }}
          >
            Impacto mensurável das barreiras inteligentes NoFire
          </Typography>

          <Typography
            variant="body1"
            sx={{
              color: alpha("#ffffff", 0.82),
            }}
          >
            Monitoramos cada instalação em tempo real para garantir performance, segurança e retorno imediato no campo. Os números
            abaixo ilustram a escala do nosso trabalho em operações reais pelo Brasil.
          </Typography>
        </Stack>

        <Box
          sx={{
            mt: { xs: 5, md: 7 },
            display: "grid",
            gap: { xs: 3, md: 4 },
            gridTemplateColumns: { xs: "1fr", md: "repeat(3, minmax(0, 1fr))" },
          }}
        >
          {stats.map(({ id, label, value, formatter, description, icon: Icon }) => (
            <Box
              key={id}
              sx={{
                position: "relative",
                overflow: "hidden",
                borderRadius: { xs: 3.5, md: 4 },
                background: `linear-gradient(155deg, ${alpha("#0c2d4a", 0.95)} 0%, ${alpha("#0a5d7a", 0.82)} 55%, ${alpha("#04745f", 0.75)} 100%)`,
                border: `1px solid ${alpha("#82ecff", 0.2)}`,
                boxShadow: `0 24px 48px ${alpha("#031525", 0.55)}`,
                padding: { xs: 3, md: 4 },
                minHeight: { xs: 220, md: 250 },
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: { xs: 2.5, md: 3 },
                transition: "transform 0.35s ease, border-color 0.35s ease, box-shadow 0.35s ease",
                "&:before": {
                  content: "''",
                  position: "absolute",
                  inset: "-35% -40% auto auto",
                  width: "70%",
                  height: "70%",
                  background: `radial-gradient(circle, ${alpha("#81f8ff", 0.28)} 0%, transparent 65%)`,
                  opacity: 0,
                  transition: "opacity 0.35s ease",
                },
                "&:after": {
                  content: "''",
                  position: "absolute",
                  inset: 0,
                  background: `radial-gradient(circle at bottom left, ${alpha("#01f1b3", 0.2)} 0%, transparent 70%)`,
                  opacity: 0.6,
                  pointerEvents: "none",
                },
                "&:hover": {
                  transform: "translateY(-14px)",
                  borderColor: alpha("#82ecff", 0.5),
                  boxShadow: `0 30px 60px ${alpha("#02101c", 0.6)}`,
                  "&:before": {
                    opacity: 1,
                  },
                },
              }}
            >
              <Stack spacing={{ xs: 2.5, md: 3 }} sx={{ position: "relative", zIndex: 1, flexGrow: 1 }}>
                <Stack direction="row" spacing={2.5} alignItems="center">
                  <Box
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      background: alpha("#86ffe5", 0.18),
                      border: `1px solid ${alpha("#86ffe5", 0.45)}`,
                      boxShadow: `0 0 18px ${alpha("#86ffe5", 0.35)}`,
                    }}
                  >
                    <Icon sx={{ fontSize: 30, color: alpha("#ffffff", 0.96) }} />
                  </Box>

                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: 700,
                      letterSpacing: 1.4,
                      textTransform: "uppercase",
                      color: alpha("#dffaff", 0.84),
                    }}
                  >
                    {label}
                  </Typography>
                </Stack>

                <Stack spacing={1.25}>
            <AnimatedStat value={value} formatter={formatter} active={isVisible} />
                  <Typography
                    variant="body2"
                    sx={{ color: alpha("#e2f8ff", 0.76), maxWidth: { xs: "100%", md: 280 } }}
                  >
                    {description}
                  </Typography>
                </Stack>
              </Stack>

              <Box
                sx={{
                  mt: { xs: 2, md: 3 },
                  height: 4,
                  borderRadius: 999,
                  background: `linear-gradient(90deg, ${alpha("#27ffc8", 0.85)} 0%, ${alpha("#6be6ff", 0.85)} 100%)`,
                  position: "relative",
                  zIndex: 1,
                }}
              />
            </Box>
          ))}
        </Box>
      </Container>
    </Box>
  );
};

export default ResultadosEmCampoSection;
