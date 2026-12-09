import React from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Button,
  Container,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AgricultureOutlinedIcon from "@mui/icons-material/AgricultureOutlined";
import ContactMailOutlinedIcon from "@mui/icons-material/ContactMailOutlined";
import { HOME_APPROVED_CONTENT } from "../../features/home/home-content";
import { ScrollReveal } from "../common/ScrollReveal";
import { useI18n } from "../../i18n/useI18n";
import { ax, tint } from "../../theme";

/**
 * HomeFieldHighlightCard
 * Bloco de destaque de resultados em campo com revelação independente.
 */
export const HomeFieldHighlightCard: React.FC = () => {
  const { fieldHighlight } = HOME_APPROVED_CONTENT;
  const { messages } = useI18n();

  return (
    <ScrollReveal variant="fadeUp" threshold={0.1}>
      <Box component="article" aria-labelledby="field-highlight-title">
        <Paper
          elevation={0}
          sx={{
            p: { xs: 4, sm: 5, md: 6 },
            borderRadius: 4,
            bgcolor: ax.inverseBg, // Slate 900
            color: ax.inverseText,
            position: "relative",
            overflow: "hidden",
            border: "1px solid",
            borderColor: ax.inverseBorder,
            transition: "border-color 0.25s ease, transform 0.25s ease",
            "&:hover": {
              borderColor: tint(ax.inverseLime, 35),
            },
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={{ xs: 4, md: 6 }}
            alignItems={{ xs: "flex-start", md: "center" }}
            justifyContent="space-between"
          >
            <Stack spacing={2} sx={{ maxWidth: "680px" }}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <AgricultureOutlinedIcon
                  aria-hidden="true"
                  sx={{ color: ax.inverseLime, fontSize: 20 }}
                />
                <Typography
                  variant="caption"
                  component="span"
                  sx={{
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: ax.inverseLime, // Green 400
                  }}
                >
                {messages.home.fieldEyebrow}
                </Typography>
              </Stack>

              <Typography
                variant="h3"
                id="field-highlight-title"
                sx={{
                  fontSize: { xs: "1.5rem", sm: "1.875rem", md: "2.25rem" },
                  fontWeight: 700,
                  color: ax.inverseText,
                  lineHeight: 1.25,
                  textWrap: "balance",
                }}
              >
                {messages.home.fieldTitle}
              </Typography>

              <Typography
                variant="body1"
                sx={{
                  color: ax.inverseMuted, // Slate 400
                  fontSize: { xs: "1rem", sm: "1.1rem" },
                  lineHeight: 1.6,
                  textWrap: "pretty",
                }}
              >
                {messages.field.description}
              </Typography>
            </Stack>

            <Box sx={{ flexShrink: 0, width: { xs: "100%", md: "auto" } }}>
              <Button
                component={RouterLink}
                to={fieldHighlight.href}
                variant="contained"
                size="large"
                endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
                aria-label={messages.home.localized.fieldActionAria.replace("{action}", messages.home.fieldAction)}
                sx={{
                  minHeight: 48,
                  width: { xs: "100%", md: "auto" },
                  px: 3.5,
                  bgcolor: ax.inverseLime, // Green 500
                  color: ax.onLime,
                  fontWeight: 700,
                  borderRadius: 2,
                  "&:hover": {
                    bgcolor: ax.limeHover,
                  },
                  "&:focus-visible": {
                    outline: `3px solid ${ax.inverseText}`,
                    outlineOffset: 2,
                  },
                }}
              >
                {messages.home.fieldAction}
              </Button>
            </Box>
          </Stack>
        </Paper>
      </Box>
    </ScrollReveal>
  );
};

/**
 * HomeConnectionCard
 * Bloco de conexão institucional e contato com revelação independente.
 */
export const HomeConnectionCard: React.FC = () => {
  const { connection } = HOME_APPROVED_CONTENT;
  const { messages } = useI18n();

  return (
    <ScrollReveal variant="fadeUp" threshold={0.1}>
      <Box
        component="article"
        aria-labelledby="connection-title"
        sx={{
          p: { xs: 4, sm: 6 },
          borderRadius: 3,
          bgcolor: ax.bgAlt, // Slate 100
          border: "1px solid",
          borderColor: ax.border,
          textAlign: { xs: "left", sm: "center" },
        }}
      >
        <Stack
          spacing={2.5}
          alignItems={{ xs: "flex-start", sm: "center" }}
          sx={{ maxWidth: "720px", mx: "auto" }}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <ContactMailOutlinedIcon
              aria-hidden="true"
              sx={{ color: "primary.main", fontSize: 20 }}
            />
            <Typography
              variant="caption"
              component="span"
              sx={{
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "text.secondary",
              }}
            >
              {messages.home.connectionEyebrow}
            </Typography>
          </Stack>

          <Typography
            variant="h3"
            id="connection-title"
            sx={{
              fontSize: { xs: "1.5rem", sm: "2rem" },
              fontWeight: 700,
              color: "text.primary",
              lineHeight: 1.3,
              textWrap: "balance",
            }}
          >
            {messages.home.connectionTitle}
          </Typography>

          <Typography
            variant="body1"
            sx={{
              color: "text.secondary",
              fontSize: { xs: "1rem", sm: "1.1rem" },
              lineHeight: 1.6,
              textWrap: "pretty",
            }}
          >
            {messages.contact.description}
          </Typography>

          <Box sx={{ pt: 1, width: { xs: "100%", sm: "auto" } }}>
            <Button
              component={RouterLink}
              to={connection.action.href}
              variant="contained"
              size="large"
              endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
              aria-label={messages.home.localized.connectionActionAria.replace("{action}", messages.home.connectionAction)}
              sx={{
                minHeight: 48,
                width: { xs: "100%", sm: "auto" },
                px: 4,
                bgcolor: "primary.main",
                fontWeight: 600,
                borderRadius: 2,
                boxShadow: 2,
                "&:hover": {
                  bgcolor: "primary.dark",
                },
                "&:focus-visible": {
                  outline: `3px solid ${ax.focus}`,
                  outlineOffset: 2,
                },
              }}
            >
              {messages.home.connectionAction}
            </Button>
          </Box>
        </Stack>
      </Box>
    </ScrollReveal>
  );
};

/**
 * HomeDeepLinks
 * Encapsula os blocos da narrativa pós-credibilidade com ScrollReveal sob demanda.
 */
export const HomeDeepLinks: React.FC = () => {
  const { messages } = useI18n();
  return (
    <Box
      component="section"
      aria-labelledby="deep-links-heading"
      sx={{
        py: { xs: 8, md: 12 },
        bgcolor: ax.surface,
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={{ xs: 8, md: 10 }}>
          {/* Título visualmente sutil para landmark acessível */}
          <ScrollReveal variant="fadeUp">
            <Typography
              variant="h2"
              id="deep-links-heading"
              sx={{
                fontSize: { xs: "1.75rem", sm: "2.25rem" },
                fontWeight: 700,
                color: "text.primary",
                letterSpacing: "-0.01em",
                textWrap: "balance",
              }}
            >
              {messages.content["home.deepLinksTitle"]}
            </Typography>
          </ScrollReveal>

          {/* 1. Bloco: Campo em Destaque */}
          <HomeFieldHighlightCard />

          {/* 2. Bloco de Conexão Institucional */}
          <HomeConnectionCard />
        </Stack>
      </Container>
    </Box>
  );
};

export default HomeDeepLinks;
