import React from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Container,
  Typography,
  Link,
  IconButton,
  Divider,
  Stack,
} from "@mui/material";
import Grid from "@mui/material/GridLegacy";
import { LinkedIn, Instagram, Email } from "@mui/icons-material";
import { BrandLogo } from "./common/BrandLogo";
import { MAIN_NAVIGATION_ITEMS, CONTACT_INFO } from "../config/navigation";
import { getLocalizedPath } from "../i18n/locales";
import { useI18n } from "../i18n/useI18n";
import { ax } from "../theme";

const Footer: React.FC = () => {
  const year = new Date().getFullYear();
  const { locale, t } = useI18n();

  return (
    <Box
      component="footer"
      sx={{
        bgcolor: ax.bgAlt,
        color: ax.text,
        py: { xs: 5, md: 6 },
        mt: "auto",
        borderTop: "1px solid",
        borderColor: ax.border,
        width: "100%",
      }}
    >
      <Container
        maxWidth="xl"
        disableGutters
        sx={{ px: { xs: 2, sm: 3, md: 6 }, width: "100%", mx: "auto" }}
      >
        <Grid container spacing={{ xs: 4, md: 8 }} alignItems="stretch">
          {/* Apresentação institucional */}
          <Grid item xs={12} md={4} sx={{ display: "flex", flexDirection: "column" }}>
            <Box sx={{ display: "flex", alignItems: "center" }}>
              <Box
                component={RouterLink}
                to={getLocalizedPath("/home", locale)}
                aria-label={`${t("common.logoAlt")} - ${t("common.home")}`}
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  "&:focus-visible": {
                    outline: `2px solid ${ax.focus}`,
                    outlineOffset: 4,
                    borderRadius: 1,
                  },
                }}
              >
                <BrandLogo alt={t("common.logoAlt")} width={142} height={80} loading="lazy" sx={{ height: { xs: 64, md: 80 } }} />
              </Box>
            </Box>
            <Typography variant="body2" sx={{ mt: 2, color: "text.secondary", lineHeight: 1.6, textWrap: "pretty" }}>
              {t("footer.tagline")}
            </Typography>
          </Grid>

          {/* Links Rápidos conectados à configuração centralizada */}
          <Grid item xs={12} md={4} sx={{ display: "flex", flexDirection: "column" }}>
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-start",
                pl: { md: 4 },
                pt: { xs: 1, md: 0 },
                height: "100%",
              }}
            >
              <Box
                sx={{
                  display: "block",
                  borderLeft: { md: "1px solid" },
                  borderColor: { md: "divider" },
                  pl: { md: 4 },
                  height: "100%",
                }}
              >
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  component="h2"
                  sx={{ textWrap: "balance" }}
                >
                  {t("footer.quickLinks")}
                </Typography>
                <Box component="nav" aria-label={t("footer.quickLinksLabel")}>
                  <Stack spacing={1} sx={{ mt: 1.5 }}>
                    {MAIN_NAVIGATION_ITEMS.map((item) => (
                      <Link
                        key={item.path}
                        component={RouterLink}
                        to={getLocalizedPath(item.path, locale)}
                        color="inherit"
                        underline="hover"
                        sx={{
                          fontSize: "0.9375rem",
                          color: "text.secondary",
                          py: 0.5,
                          display: "inline-block",
                          "&:hover": { color: ax.accentText },
                          "&:focus-visible": {
                            outline: `2px solid ${ax.focus}`,
                            outlineOffset: 2,
                            borderRadius: 0.5,
                          },
                        }}
                      >
                        {t(`nav.${item.translationKey}` as "nav.home" | "nav.about" | "nav.technology" | "nav.field" | "nav.fires" | "nav.contact")}
                      </Link>
                    ))}
                  </Stack>
                </Box>
              </Box>
            </Box>
          </Grid>

          {/* Redes sociais e canais de contato com rel="noreferrer" e touch target >= 44x44 */}
          <Grid item xs={12} md={4} sx={{ display: "flex", flexDirection: "column" }}>
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-start",
                pl: { md: 4 },
                pt: { xs: 1, md: 0 },
                height: "100%",
              }}
            >
              <Box
                sx={{
                  display: "block",
                  borderLeft: { md: "1px solid" },
                  borderColor: { md: "divider" },
                  pl: { md: 4 },
                  height: "100%",
                }}
              >
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  component="h2"
                  sx={{ textWrap: "balance" }}
                >
                  {t("footer.connect")}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                  <IconButton
                    component="a"
                    href={CONTACT_INFO.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={t("footer.linkedin")}
                    sx={{
                      minWidth: 44,
                      minHeight: 44,
                      color: "text.primary",
                      "&:hover": { color: ax.accentText },
                      "&:focus-visible": {
                        outline: `2px solid ${ax.focus}`,
                        outlineOffset: 2,
                      },
                    }}
                  >
                    <LinkedIn aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    component="a"
                    href={CONTACT_INFO.instagram}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={t("footer.instagram")}
                    sx={{
                      minWidth: 44,
                      minHeight: 44,
                      color: "text.primary",
                      "&:hover": { color: ax.accentText },
                      "&:focus-visible": {
                        outline: `2px solid ${ax.focus}`,
                        outlineOffset: 2,
                      },
                    }}
                  >
                    <Instagram aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    component="a"
                    href={`mailto:${CONTACT_INFO.email}`}
                    aria-label={t("footer.email", { email: CONTACT_INFO.email })}
                    sx={{
                      minWidth: 44,
                      minHeight: 44,
                      color: "text.primary",
                      "&:hover": { color: ax.accentText },
                      "&:focus-visible": {
                        outline: `2px solid ${ax.focus}`,
                        outlineOffset: 2,
                      },
                    }}
                  >
                    <Email aria-hidden="true" />
                  </IconButton>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                  <Link
                    href={`mailto:${CONTACT_INFO.email}`}
                    color="inherit"
                    underline="hover"
                    sx={{
                      "&:hover": { color: ax.accentText },
                      "&:focus-visible": {
                        outline: `2px solid ${ax.focus}`,
                        outlineOffset: 2,
                      },
                    }}
                  >
                    {CONTACT_INFO.email}
                  </Link>
                </Typography>
              </Box>
            </Box>
          </Grid>
        </Grid>
      </Container>

      <Divider sx={{ my: 4 }} />

      <Container
        maxWidth="xl"
        disableGutters
        sx={{ px: { xs: 2, sm: 3, md: 6 }, width: "100%", mx: "auto" }}
      >
        <Box sx={{ textAlign: "center" }}>
          <Typography variant="body2" color="text.secondary">
            {t("footer.rights", { year })}
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;
