import React from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Skeleton from "@mui/material/Skeleton";
import { QUEIMADAS_TOKENS, queimadasStyles } from "../queimadas.styles";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useQueimadasI18n } from "../queimadas-i18n";
import { ax, tint } from "../../../theme";

export const QueimadasSkeleton: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const { qt } = useQueimadasI18n();
  const animation = reducedMotion ? false : "wave";

  return (
    <Box
      role="status"
      aria-label={qt("loadingSkeleton", "fires.localized.loadingSkeleton")}
      sx={{ display: "flex", flexDirection: "column", gap: 3, mb: 4 }}
    >
      {/* 4 Cards de métricas com altura reservada */}
      <Grid container spacing={2.5}>
        {[1, 2, 3, 4].map((idx) => (
          <Grid size={{ xs: 12, sm: 6, md: 3 }} key={idx}>
            <Box
              sx={{
                ...queimadasStyles.card,
                minHeight: QUEIMADAS_TOKENS.layout.metricCardMinHeight,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <Skeleton
                animation={animation}
                variant="text"
                width="60%"
                height={24}
                sx={{ bgcolor: QUEIMADAS_TOKENS.colors.surfaceElevated }}
              />
              <Skeleton
                animation={animation}
                variant="rectangular"
                width="80%"
                height={40}
                sx={{ bgcolor: tint(ax.accentSolid, 14), borderRadius: 1 }}
              />
              <Skeleton
                animation={animation}
                variant="text"
                width="40%"
                height={18}
                sx={{ bgcolor: tint(ax.accentSolid, 10) }}
              />
            </Box>
          </Grid>
        ))}
      </Grid>

      {/* Visualizador de mapa com altura reservada para prevenir CLS */}
      <Box
        sx={{
          width: "100%",
          height: QUEIMADAS_TOKENS.layout.mapHeight,
          borderRadius: 2,
          border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
          backgroundColor: QUEIMADAS_TOKENS.colors.surfaceCard,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Skeleton
          animation={animation}
          variant="rectangular"
          width="100%"
          height="100%"
          sx={{ bgcolor: tint(ax.accentSolid, 8) }}
        />
      </Box>

      {/* Seção de gráficos e ranking com altura reservada */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Box
            sx={{
              ...queimadasStyles.card,
              height: QUEIMADAS_TOKENS.layout.chartHeight,
            }}
          >
            <Skeleton
              animation={animation}
              variant="text"
              width="30%"
              height={28}
              sx={{ bgcolor: tint(ax.accentSolid, 12), mb: 2 }}
            />
            <Skeleton
              animation={animation}
              variant="rectangular"
              width="100%"
              height="75%"
              sx={{ bgcolor: tint(ax.accentSolid, 8), borderRadius: 1 }}
            />
          </Box>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Box
            sx={{
              ...queimadasStyles.card,
              height: QUEIMADAS_TOKENS.layout.chartHeight,
            }}
          >
            <Skeleton
              animation={animation}
              variant="text"
              width="45%"
              height={28}
              sx={{ bgcolor: tint(ax.accentSolid, 12), mb: 2 }}
            />
            <Skeleton
              animation={animation}
              variant="rectangular"
              width="100%"
              height="75%"
              sx={{ bgcolor: tint(ax.accentSolid, 8), borderRadius: 1 }}
            />
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};
