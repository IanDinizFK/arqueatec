import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import Toolbar from "@mui/material/Toolbar";
import Button from "@mui/material/Button";
import useScrollTrigger from "@mui/material/useScrollTrigger";
import logo from "../assets/logo.png";
import { MAIN_NAVIGATION_ITEMS } from "../config/navigation";

const DRAWER_WIDTH = 280;

interface HeaderProps {
  window?: () => Window;
}

export default function Header(props: HeaderProps) {
  const { window } = props;
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const location = useLocation();
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 8 });

  const handleDrawerToggle = () => setMobileOpen((prev) => !prev);
  const handleDrawerClose = () => setMobileOpen(false);

  const isRouteActive = (itemPath: string): boolean => {
    if (itemPath === "/home") {
      return location.pathname === "/home" || location.pathname === "/";
    }
    return location.pathname === itemPath;
  };

  const drawer = (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        textAlign: "left",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 2,
          py: 1.5,
          borderBottom: "1px solid rgba(0,0,0,0.08)",
        }}
      >
        <Box
          component={Link}
          to="/home"
          onClick={handleDrawerClose}
          aria-label="Arqueatec - Ir para início"
          sx={{
            display: "inline-flex",
            alignItems: "center",
            textDecoration: "none",
          }}
        >
          <Box
            component="img"
            src={logo}
            alt="ArqueaTec"
            width={78}
            height={44}
            sx={{ height: 44, width: "auto", aspectRatio: "666 / 375" }}
          />
        </Box>
        <IconButton
          aria-label="Fechar menu de navegação"
          onClick={handleDrawerClose}
          edge="end"
          sx={{
            minWidth: 44,
            minHeight: 44,
            color: "text.primary",
            "&:focus-visible": {
              outline: "2px solid #1976d2",
              outlineOffset: 2,
            },
          }}
        >
          <CloseIcon aria-hidden="true" />
        </IconButton>
      </Box>

      <Box component="nav" aria-label="Navegação móvel" sx={{ flexGrow: 1, py: 1 }}>
        <List disablePadding>
          {MAIN_NAVIGATION_ITEMS.map((item) => {
            const active = isRouteActive(item.path);
            return (
              <ListItem key={item.path} disablePadding>
                <ListItemButton
                  component={Link}
                  to={item.path}
                  onClick={handleDrawerClose}
                  aria-current={active ? "page" : undefined}
                  sx={{
                    minHeight: 48,
                    px: 2.5,
                    py: 1.25,
                    color: active ? "primary.main" : "text.primary",
                    fontWeight: active ? 700 : 500,
                    bgcolor: active ? "rgba(25, 118, 210, 0.08)" : "transparent",
                    borderLeft: active ? "4px solid" : "4px solid transparent",
                    borderColor: active ? "primary.main" : "transparent",
                    "&:hover": {
                      bgcolor: active
                        ? "rgba(25, 118, 210, 0.12)"
                        : "rgba(0, 0, 0, 0.04)",
                    },
                    "&:focus-visible": {
                      outline: "2px solid #1976d2",
                      outlineOffset: -2,
                    },
                  }}
                >
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontSize: "0.9375rem",
                      fontWeight: active ? 700 : 500,
                    }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>
    </Box>
  );

  const container = window !== undefined ? () => window().document.body : undefined;
  const bg = scrolled ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.78)";

  return (
    <Box sx={{ display: "flex" }}>
      <AppBar
        component="header"
        position="fixed"
        elevation={scrolled ? 4 : 0}
        sx={{
          bgcolor: bg,
          backgroundImage: "none",
          color: "text.primary",
          backdropFilter: "saturate(160%) blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(0,0,0,0.08)",
          transition: "background-color .2s ease, box-shadow .2s ease",
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 64, sm: 72 } }}>
          <Box
            sx={{
              width: "100%",
              maxWidth: 1440,
              mx: "auto",
              px: { xs: 1, sm: 2, md: 4 },
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            {/* Botão do menu móvel com área de toque mínima 44x44px (AC-005) */}
            <IconButton
              aria-label="Abrir menu de navegação"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{
                mr: 1,
                minWidth: 44,
                minHeight: 44,
                display: { md: "none" },
                color: "text.primary",
                "&:focus-visible": {
                  outline: "2px solid #1976d2",
                  outlineOffset: 2,
                },
              }}
            >
              <MenuIcon aria-hidden="true" />
            </IconButton>

            {/* Logo da Arqueatec */}
            <Box
              component={Link}
              to="/home"
              aria-label="Arqueatec - Ir para início"
              sx={{
                display: "flex",
                alignItems: "center",
                textDecoration: "none",
                mr: { xs: 1, md: 4 },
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
                width={96}
                height={54}
                fetchPriority="high"
                sx={{
                  height: { xs: 36, sm: 48, md: 54 },
                  width: "auto",
                  aspectRatio: "666 / 375",
                  display: "block",
                }}
              />
            </Box>

            {/* Menu desktop compartilhado com a configuração tipada */}
            <Box
              component="nav"
              aria-label="Menu principal"
              sx={{
                display: { xs: "none", md: "flex" },
                alignItems: "center",
                gap: { md: 1, lg: 1.5 },
              }}
            >
              {MAIN_NAVIGATION_ITEMS.map((item) => {
                const active = isRouteActive(item.path);
                return (
                  <Button
                    key={item.path}
                    component={Link}
                    to={item.path}
                    aria-current={active ? "page" : undefined}
                    sx={{
                      minHeight: 44,
                      px: { md: 1.5, lg: 2 },
                      color: active ? "primary.main" : "text.primary",
                      fontWeight: active ? 700 : 500,
                      fontSize: { md: "0.875rem", lg: "0.9375rem" },
                      position: "relative",
                      "&::after": active
                        ? {
                            content: '""',
                            position: "absolute",
                            bottom: 4,
                            left: 12,
                            right: 12,
                            height: 2,
                            bgcolor: "primary.main",
                            borderRadius: 1,
                          }
                        : undefined,
                      "&:hover": {
                        color: "primary.main",
                        bgcolor: "rgba(25, 118, 210, 0.04)",
                      },
                      "&:focus-visible": {
                        outline: "2px solid #1976d2",
                        outlineOffset: 2,
                      },
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </Box>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Drawer móvel */}
      <Drawer
        id="mobile-navigation-drawer"
        container={container}
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            boxSizing: "border-box",
            width: DRAWER_WIDTH,
            bgcolor: "rgba(255,255,255,0.96)",
            color: "text.primary",
            backdropFilter: "blur(12px)",
            borderRight: "1px solid rgba(0,0,0,0.08)",
          },
        }}
      >
        {drawer}
      </Drawer>
    </Box>
  );
}
