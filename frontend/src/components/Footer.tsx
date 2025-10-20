import React from "react";
import {
  Box,
  Container,
  Grid,
  Typography,
  Link,
  IconButton,
  Divider,
  Stack,
} from "@mui/material";
import { LinkedIn, Instagram, Email } from "@mui/icons-material";
import logo from "../assets/logo.png"; // logo

const Footer: React.FC = () => {
  const year = new Date().getFullYear() - 4;

  return (
    <Box
      component="footer"
      sx={{
        bgcolor: "#fff",
        color: "text.primary",
        py: { xs: 5, md: 6 },
        mt: "auto",
        borderTop: (theme) => `1px solid ${theme.palette.divider}`,
        width: "100%",
      }}
    >
      <Container maxWidth="xl" disableGutters sx={{ px: { xs: 2, sm: 3, md: 6 }, width: "100%", mx: "auto" }}>
        <Grid container spacing={{ xs: 3, md: 8 }} alignItems="flex-start">
          <Grid item xs={12} md={4}>
            {/* Logo no lugar do texto */}
            <Box sx={{ display: "flex", alignItems: "center" }}>
              <Box component="img" src={logo} alt="ArqueaTec" sx={{ height: 110, display: "block" }} />
            </Box>
            <Typography variant="body2" sx={{ mt: 1.5, color: "text.secondary" }}>
              Soluções dedicadas em nano tecnologias para o Agronegócio e Meio Ambiente, impulsionando inovação e eficiência.
            </Typography>
          </Grid>

          <Grid
            item
            xs={12}
            md={4}
            sx={{
              borderLeft: { md: "1px solid" },
              borderColor: { md: "divider" },
              pl: { md: 5 },
            }}
          >
            <Typography variant="subtitle1" fontWeight={700}>
              Links Rápidos
            </Typography>
            <Stack spacing={0.5} sx={{ mt: 1 }}>
              <Link href="/home" color="inherit" underline="hover">
                Início
              </Link>
              <Link href="/sobre" color="inherit" underline="hover">
                Sobre Nós
              </Link>
              <Link href="/servicos" color="inherit" underline="hover">
                Serviços
              </Link>
              <Link href="/contato" color="inherit" underline="hover">
                Contato
              </Link>
            </Stack>
          </Grid>

          {/* Coluna 3 - Conecte-se */}
          <Grid
            item
            xs={12}
            md={4}
            sx={{
              borderLeft: { md: "1px solid" },
              borderColor: { md: "divider" },
              pl: { md: 5 },
            }}
          >
            <Typography variant="subtitle1" fontWeight={700}>
              Conecte-se Conosco
            </Typography>
            <Stack direction="row" spacing={1.5} sx={{ mt: 1 }}>
              <IconButton
                href="https://linkedin.com/"
                target="_blank"
                aria-label="LinkedIn"
                sx={{ color: "text.primary", "&:hover": { color: "primary.main" } }}
              >
                <LinkedIn />
              </IconButton>
              <IconButton
                href="https://instagram.com/"
                target="_blank"
                aria-label="Instagram"
                sx={{ color: "text.primary", "&:hover": { color: "primary.main" } }}
              >
                <Instagram />
              </IconButton>
              <IconButton
                href="mailto:contato@arqueatec.com"
                aria-label="Email"
                sx={{ color: "text.primary", "&:hover": { color: "primary.main" } }}
              >
                <Email />
              </IconButton>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              contato@arqueatec.com
            </Typography>
          </Grid>
        </Grid>
      </Container>

      <Divider sx={{ my: 3 }} />

      {/* Créditos em largura total */}
      <Container maxWidth="xl" disableGutters sx={{ px: { xs: 2, sm: 3, md: 6 }, width: "100%", mx: "auto" }}>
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
