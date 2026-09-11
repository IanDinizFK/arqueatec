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
import logo from "../assets/logo.png";
import { MAIN_NAVIGATION_ITEMS, CONTACT_INFO } from "../config/navigation";

const Footer: React.FC = () => {
  const year = new Date().getFullYear();

  return (
    <Box
      component="footer"
      sx={{
        bgcolor: "#ffffff",
        color: "text.primary",
        py: { xs: 5, md: 6 },
        mt: "auto",
        borderTop: (theme) => `1px solid ${theme.palette.divider}`,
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
                to="/home"
                aria-label="Arqueatec - Ir para início"
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  "&:focus-visible": {
                    outline: "2px solid #1976d2",
                    outlineOffset: 4,
                    borderRadius: 1,
                  },
                }}
              >
                <Box
                  component="img"
                  src={logo}
                  alt="ArqueaTec"
                  width={142}
                  height={80}
                  loading="lazy"
                  sx={{
                    height: { xs: 64, md: 80 },
                    width: "auto",
                    aspectRatio: "666 / 375",
                    display: "block",
                  }}
                />
              </Box>
            </Box>
            <Typography variant="body2" sx={{ mt: 2, color: "text.secondary", lineHeight: 1.6, textWrap: "pretty" }}>
              Soluções dedicadas em nanotecnologia para o Agronegócio e Meio Ambiente, impulsionando inovação, sustentabilidade e proteção no campo.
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
                  Links Rápidos
                </Typography>
                <Box component="nav" aria-label="Links rápidos do rodapé">
                  <Stack spacing={1} sx={{ mt: 1.5 }}>
                    {MAIN_NAVIGATION_ITEMS.map((item) => (
                      <Link
                        key={item.path}
                        component={RouterLink}
                        to={item.path}
                        color="inherit"
                        underline="hover"
                        sx={{
                          fontSize: "0.9375rem",
                          color: "text.secondary",
                          py: 0.5,
                          display: "inline-block",
                          "&:hover": { color: "primary.main" },
                          "&:focus-visible": {
                            outline: "2px solid #1976d2",
                            outlineOffset: 2,
                            borderRadius: 0.5,
                          },
                        }}
                      >
                        {item.label}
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
                  Conecte-se Conosco
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                  <IconButton
                    component="a"
                    href={CONTACT_INFO.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Perfil da Arqueatec no LinkedIn (abre em nova aba)"
                    sx={{
                      minWidth: 44,
                      minHeight: 44,
                      color: "text.primary",
                      "&:hover": { color: "primary.main" },
                      "&:focus-visible": {
                        outline: "2px solid #1976d2",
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
                    aria-label="Perfil da Arqueatec no Instagram (abre em nova aba)"
                    sx={{
                      minWidth: 44,
                      minHeight: 44,
                      color: "text.primary",
                      "&:hover": { color: "primary.main" },
                      "&:focus-visible": {
                        outline: "2px solid #1976d2",
                        outlineOffset: 2,
                      },
                    }}
                  >
                    <Instagram aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    component="a"
                    href={`mailto:${CONTACT_INFO.email}`}
                    aria-label={`Enviar e-mail para ${CONTACT_INFO.email}`}
                    sx={{
                      minWidth: 44,
                      minHeight: 44,
                      color: "text.primary",
                      "&:hover": { color: "primary.main" },
                      "&:focus-visible": {
                        outline: "2px solid #1976d2",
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
                      "&:hover": { color: "primary.main" },
                      "&:focus-visible": {
                        outline: "2px solid #1976d2",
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
            © {year} ArqueaTec. Todos os direitos reservados.
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;
