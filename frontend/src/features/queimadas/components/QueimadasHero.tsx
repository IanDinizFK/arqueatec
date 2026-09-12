import React from "react";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Chip from "@mui/material/Chip";
import { QUEIMADAS_TOKENS } from "../queimadas.styles";
import { useReducedMotion } from "../hooks/useReducedMotion";

export const QueimadasHero: React.FC = () => {
  const reducedMotion = useReducedMotion();

  return (
    <Box
      component="header"
      sx={{
        position: "relative",
        pt: { xs: 5, sm: 7, md: 9 },
        pb: { xs: 5, sm: 7, md: 8 },
        borderBottom: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
        background: "linear-gradient(118deg, #061C31 0%, #0B3B61 58%, #0A5B86 100%)",
        overflow: "hidden",
        "&::after": {
          content: '""',
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at 78% 40%, rgba(242, 85, 50, 0.24), transparent 18%), radial-gradient(circle at 83% 52%, rgba(43, 184, 255, 0.16), transparent 34%)",
          pointerEvents: "none",
        },
      }}
    >
      <Container maxWidth="xl">
        <Box sx={{ maxWidth: 860, textAlign: "left", position: "relative", zIndex: 1 }}>
          {/* Chama decorativa animada (assinatura visual, max 1.8s, respeita movimento reduzido) */}
          <Box
            aria-hidden="true"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 48,
              height: 48,
              borderRadius: "14px 14px 14px 4px",
              backgroundColor: "rgba(242, 85, 50, 0.14)",
              border: "1px solid rgba(255, 145, 112, 0.38)",
              mb: 2,
              pointerEvents: "none",
              userSelect: "none",
              ...(reducedMotion
                ? {}
                : {
                    animation: "telemetryFlamePulse 1.8s ease-in-out infinite alternate",
                    "@keyframes telemetryFlamePulse": {
                      "0%": {
                        transform: "scale(0.96)",
                        boxShadow: "0 0 10px rgba(242, 85, 50, 0.16)",
                      },
                      "100%": {
                        transform: "scale(1.06)",
                        boxShadow: "0 0 24px rgba(242, 85, 50, 0.34)",
                      },
                    },
                  }),
            }}
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2C11.5 5 9 7.5 9 11C9 12.66 9.67 14.16 10.76 15.24C10.28 14.47 10 13.52 10 12.5C10 10.5 11.5 9 12 7.5C12.5 9 14 10.5 14 12.5C14 13.52 13.72 14.47 13.24 15.24C14.33 14.16 15 12.66 15 11C15 7.5 12.5 5 12 2Z"
              fill="#FF8A65"
              />
              <path
                d="M17.66 11.2C16.89 9.9 15.58 9 14.07 8.5C14.67 9.8 15 11.1 15 12.5C15 15.8 12.3 18.5 9 18.5C8.3 18.5 7.6 18.3 7 18C7.5 19.8 9.1 21.2 11.1 21.4C14.4 21.8 17.3 19.3 17.7 16C17.9 14.3 17.5 12.6 16.6 11.2H17.66Z"
                fill="#EF4444"
                opacity="0.85"
              />
              <path
                d="M12 14.5C11.17 14.5 10.5 15.17 10.5 16C10.5 16.83 11.17 17.5 12 17.5C12.83 17.5 13.5 16.83 13.5 16C13.5 15.17 12.83 14.5 12 14.5Z"
                fill="#FDE68A"
              />
            </svg>
          </Box>

          {/* Badges contextuais de proveniência */}
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 1,
                justifyContent: "flex-start",
              mb: 2.5,
            }}
          >
            <Chip
              label="Observatório ambiental público"
              size="small"
              sx={{
                bgcolor: "rgba(255, 255, 255, 0.10)",
                color: "#FFFFFF",
                border: "1px solid rgba(255, 255, 255, 0.20)",
                fontWeight: 600,
                fontSize: "0.75rem",
              }}
            />
            <Chip
              label="INPE + MapBiomas + IBGE"
              size="small"
              sx={{
                bgcolor: "rgba(43, 184, 255, 0.12)",
                color: "#BCEBFF",
                border: "1px solid rgba(43, 184, 255, 0.30)",
                fontWeight: 600,
                fontSize: "0.75rem",
              }}
            />
          </Box>

          {/* Título H1 Único da Página (AC-001) */}
          <Typography
            component="h1"
            variant="h2"
            sx={{
              fontSize: { xs: "2rem", sm: "2.5rem", md: "3.25rem" },
              fontWeight: 800,
              lineHeight: 1.15,
              color: "#FFFFFF",
              letterSpacing: "-0.03em",
              mb: 2,
              textWrap: "balance",
            }}
          >
            Queimadas
            <Box
              component="span"
              sx={{
                color: "#FF7958",
                ml: 0.5,
              }}
            >
              R
            </Box>
          </Typography>

          {/* Subtítulo descritivo em alto contraste */}
          <Typography
            variant="subtitle1"
            component="p"
            sx={{
              fontSize: { xs: "1rem", sm: "1.125rem", md: "1.2rem" },
              lineHeight: 1.6,
              color: "rgba(232, 244, 255, 0.88)",
              maxWidth: 760,
              textWrap: "pretty",
            }}
          >
            Explore focos de calor, tendências ambientais e área queimada por estado e município,
            com períodos claros e fontes públicas identificadas.
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};
