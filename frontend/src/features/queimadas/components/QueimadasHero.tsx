import React from "react";
import { Box, Chip, Stack, Typography } from "@mui/material";
import { InstitutionalPageHero } from "../../../components/common/InstitutionalPageHero";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useQueimadasI18n } from "../queimadas-i18n";
import { ax, tint } from "../../../theme";

const FlameMark: React.FC = () => (
  <svg width="62" height="62" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M12 2C11.5 5 9 7.5 9 11C9 12.66 9.67 14.16 10.76 15.24C10.28 14.47 10 13.52 10 12.5C10 10.5 11.5 9 12 7.5C12.5 9 14 10.5 14 12.5C14 13.52 13.72 14.47 13.24 15.24C14.33 14.16 15 12.66 15 11C15 7.5 12.5 5 12 2Z" style={{ fill: ax.inverseFire }} />
    <path d="M17.66 11.2C16.89 9.9 15.58 9 14.07 8.5C14.67 9.8 15 11.1 15 12.5C15 15.8 12.3 18.5 9 18.5C8.3 18.5 7.6 18.3 7 18C7.5 19.8 9.1 21.2 11.1 21.4C14.4 21.8 17.3 19.3 17.7 16C17.9 14.3 17.5 12.6 16.6 11.2H17.66Z" style={{ fill: ax.inverseFire }} opacity="0.85" />
    <path d="M12 14.5C11.17 14.5 10.5 15.17 10.5 16C10.5 16.83 11.17 17.5 12 17.5C12.83 17.5 13.5 16.83 13.5 16C13.5 15.17 12.83 14.5 12 14.5Z" style={{ fill: ax.inverseFire }} />
  </svg>
);

export const QueimadasHero: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const { messages, t } = useQueimadasI18n();
  const localizedFires = messages.fires.localized;
  const pillars = localizedFires.heroPillars;

  return (
    <InstitutionalPageHero
      headingId="queimadas-heading"
      eyebrow={localizedFires.heroEyebrow}
      title={messages.fires.title}
      description={localizedFires.heroDescription}
      pillars={pillars}
      visual={
        <Box
          sx={{
            position: "relative",
            minHeight: { xs: 350, sm: 430, lg: 500 },
            display: "grid",
            placeItems: "center",
            isolation: "isolate",
            "@keyframes telemetryFlameEnter": {
              from: { opacity: 0, transform: "translateY(14px) scale(.9)" },
              to: { opacity: 1, transform: "translateY(0) scale(1)" },
            },
          }}
        >
          {["94%", "70%", "46%"].map((size, index) => (
            <Box
              key={size}
              aria-hidden="true"
              sx={{
                position: "absolute",
                width: size,
                aspectRatio: "1",
                maxWidth: 480,
                borderRadius: "50%",
                border: `1px solid ${tint(ax.inverseAccent, 13 + index * 8)}`,
                boxShadow: index === 0 ? `inset 0 0 90px ${tint(ax.inverseAccent, 5)}` : "none",
              }}
            />
          ))}

          <Box
            aria-hidden="true"
            sx={{
              position: "absolute",
              width: { xs: 190, sm: 240 },
              height: { xs: 190, sm: 240 },
              borderRadius: "50%",
              background: `radial-gradient(circle, ${tint(ax.inverseFire, 22)}, transparent 68%)`,
              filter: "blur(8px)",
            }}
          />

          <Box
            sx={{
              position: "relative",
              zIndex: 1,
              width: { xs: 132, sm: 154 },
              height: { xs: 132, sm: 154 },
              display: "grid",
              placeItems: "center",
              borderRadius: "48% 8px 48% 8px",
              bgcolor: tint(ax.inverseBg, 88),
              border: `1px solid ${tint(ax.inverseFire, 38)}`,
              boxShadow: `0 28px 65px ${ax.shadow}`,
              pointerEvents: "none",
              ...(reducedMotion ? {} : { animation: "telemetryFlameEnter 1.4s cubic-bezier(.16,1,.3,1) both" }),
            }}
          >
            <FlameMark />
          </Box>

          <Stack
            spacing={1.25}
            sx={{
              position: "absolute",
              zIndex: 2,
              right: { xs: 0, sm: 8, lg: -8 },
              bottom: { xs: 10, sm: 20, lg: 28 },
              maxWidth: "calc(100% - 16px)",
            }}
          >
            <Chip
              label={t("fires.localized.heroBadge")}
              sx={{
                bgcolor: ax.inverseBg,
                color: ax.inverseText,
                border: `1px solid ${tint(ax.inverseAccent, 30)}`,
                borderRadius: "4px 14px 4px 4px",
                boxShadow: `0 12px 30px ${ax.shadow}`,
                fontWeight: 800,
              }}
            />
            <Typography variant="caption" sx={{ color: ax.inverseMuted, textAlign: "right", fontWeight: 650 }}>
              {t("fires.localized.publicSources")}
            </Typography>
          </Stack>
        </Box>
      }
    />
  );
};

export default QueimadasHero;
