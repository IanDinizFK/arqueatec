import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import PublicRoundedIcon from "@mui/icons-material/PublicRounded";
import { ApiClientError } from "../../../lib/api";
import { QUEIMADAS_TOKENS, queimadasStyles } from "../queimadas.styles";

export interface QueimadasErrorStateProps {
  readonly error?: Error | null;
  readonly onRetry?: () => void;
  readonly onReset?: () => void;
}

export const QueimadasErrorState: React.FC<QueimadasErrorStateProps> = ({
  error,
  onRetry,
  onReset,
}) => {
  let title = "Indisponibilidade temporária de dados";
  let description =
    "Não foi possível carregar as informações consolidadas de queimadas. O serviço governamental ou de integração pode estar temporariamente fora do ar.";

  if (error instanceof ApiClientError) {
    if (error.status === 404) {
      title = "Território não localizado";
      description =
        "O recorte geográfico informado não possui dados registrados na base governamental para este período.";
    } else if (error.status === 413) {
      title = "Volume de dados excedido";
      description =
        "A área selecionada possui um volume de focos superior ao suportado em visualização individual direta. Experimente aproximar o zoom no mapa.";
    } else if (error.status === 429) {
      title = "Limite de consultas temporário";
      description =
        "Foram realizadas muitas requisições em curto período. Por favor, aguarde alguns segundos antes de tentar novamente.";
    }
  }

  return (
    <Box
      role="alert"
      aria-live="polite"
      sx={{
        ...queimadasStyles.card,
        py: { xs: 5, sm: 6 },
        px: 3,
        textAlign: "center",
        maxWidth: 640,
        mx: "auto",
        my: 4,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <Box
        sx={{
          width: 64,
          height: 64,
          borderRadius: "50%",
          backgroundColor: "rgba(239, 68, 68, 0.12)",
          border: "1px solid rgba(239, 68, 68, 0.3)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          mb: 2.5,
        }}
      >
        <ErrorOutlineRoundedIcon sx={{ fontSize: 32, color: "#EF4444" }} />
      </Box>

      <Typography
        variant="h5"
        component="h2"
        sx={{
          fontWeight: 700,
          color: QUEIMADAS_TOKENS.colors.textPrimary,
          mb: 1.5,
        }}
      >
        {title}
      </Typography>

      <Typography
        variant="body2"
        sx={{
          color: QUEIMADAS_TOKENS.colors.textSecondary,
          lineHeight: 1.6,
          mb: 3.5,
          maxWidth: 480,
        }}
      >
        {description}
      </Typography>

      <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", justifyContent: "center" }}>
        {onRetry && (
          <Button
            variant="contained"
            startIcon={<RefreshRoundedIcon />}
            onClick={onRetry}
            sx={{
              minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
              px: 3,
              backgroundColor: QUEIMADAS_TOKENS.colors.accentAmber,
              color: QUEIMADAS_TOKENS.colors.textInverse,
              fontWeight: 600,
              textTransform: "none",
              "&:hover": {
                backgroundColor: QUEIMADAS_TOKENS.colors.accentAmberHover,
              },
              "&:focus-visible": {
                outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
              },
            }}
          >
            Tentar novamente
          </Button>
        )}

        {onReset && (
          <Button
            variant="outlined"
            startIcon={<PublicRoundedIcon />}
            onClick={onReset}
            sx={{
              minHeight: QUEIMADAS_TOKENS.a11y.minTouchTarget,
              px: 2.5,
              borderColor: QUEIMADAS_TOKENS.colors.borderSubtle,
              color: QUEIMADAS_TOKENS.colors.textPrimary,
              fontWeight: 500,
              textTransform: "none",
              "&:hover": {
                borderColor: QUEIMADAS_TOKENS.colors.borderActive,
                backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated,
              },
              "&:focus-visible": {
                outline: QUEIMADAS_TOKENS.a11y.focusOutline,
                outlineOffset: QUEIMADAS_TOKENS.a11y.focusOutlineOffset,
              },
            }}
          >
            Voltar para Visão Brasil
          </Button>
        )}
      </Box>
    </Box>
  );
};
