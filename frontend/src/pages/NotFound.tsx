import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Button, Container, Typography, Stack } from "@mui/material";
import HomeIcon from "@mui/icons-material/Home";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { getLocalizedPath } from "../i18n/locales";
import { useI18n } from "../i18n/useI18n";
import { ax } from "../theme";

const NotFound: React.FC = () => {
  const { locale, t } = useI18n();
  return (
    <Container
      maxWidth="md"
      sx={{
        py: { xs: 8, md: 12 },
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "50vh",
      }}
    >
      <Typography
        variant="overline"
        sx={{
          color: "primary.main",
          fontWeight: 700,
          letterSpacing: 2,
          fontSize: { xs: "0.875rem", md: "1rem" },
        }}
      >
        404 · {t("common.notFound")}
      </Typography>

      <Typography
        component="h1"
        variant="h3"
        sx={{
          fontWeight: 800,
          color: "text.primary",
          mt: 1,
          mb: 2,
          fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.75rem" },
          textWrap: "balance",
        }}
      >
        {t("notFound.title")}
      </Typography>

      <Typography
        variant="body1"
        sx={{
          color: "text.secondary",
          maxWidth: 540,
          mb: 4,
          lineHeight: 1.6,
          textWrap: "pretty",
        }}
      >
        {t("notFound.description")}
      </Typography>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Button
          component={RouterLink}
          to={getLocalizedPath("/home", locale)}
          variant="contained"
          startIcon={<HomeIcon aria-hidden="true" />}
          sx={{
            py: 1.25,
            px: 3,
            fontWeight: 600,
            borderRadius: 2,
            minHeight: 48,
            "&:focus-visible": {
              outline: `3px solid ${ax.focus}`,
              outlineOffset: 2,
            },
          }}
        >
          {t("notFound.backHome")}
        </Button>
        <Button
          onClick={() => window.history.back()}
          variant="outlined"
          startIcon={<ArrowBackIcon aria-hidden="true" />}
          sx={{
            py: 1.25,
            px: 3,
            fontWeight: 600,
            borderRadius: 2,
            minHeight: 48,
            "&:focus-visible": {
              outline: `3px solid ${ax.focus}`,
              outlineOffset: 2,
            },
          }}
        >
          {t("notFound.previous")}
        </Button>
      </Stack>
    </Container>
  );
};

export default NotFound;
