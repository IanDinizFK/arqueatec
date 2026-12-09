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
import { MAIN_NAVIGATION_ITEMS } from "../config/navigation";
import { getLocalizedPath } from "../i18n/locales";
import { useI18n } from "../i18n/useI18n";
import LanguageSelector from "./LanguageSelector";
import ThemeModeToggle from "./ThemeModeToggle";
import { BrandLogo } from "./common/BrandLogo";
import { ax, tint } from "../theme";

const DRAWER_WIDTH = 280;

interface HeaderProps {
  window?: () => Window;
}

export default function Header(props: HeaderProps) {
  const { window } = props;
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const location = useLocation();
  const { locale, t } = useI18n();
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 8 });

  const handleDrawerToggle = () => setMobileOpen((prev) => !prev);
  const handleDrawerClose = () => setMobileOpen(false);

  const isRouteActive = (itemPath: string): boolean => {
    const normalizedPath = location.pathname.replace(/^\/(en|es)(?=\/|$)/, "") || "/";
    if (itemPath === "/home") {
      return normalizedPath === "/home" || normalizedPath === "/";
    }
    return normalizedPath === itemPath;
  };

  const localized = (path: string) => getLocalizedPath(path, locale);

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
          borderBottom: "1px solid",
          borderColor: ax.border,
        }}
      >
        <Box
          component={Link}
          to={localized("/home")}
          onClick={handleDrawerClose}
          aria-label={`${t("common.logoAlt")} - ${t("common.home")}`}
          sx={{
            display: "inline-flex",
            alignItems: "center",
            textDecoration: "none",
          }}
        >
          <BrandLogo alt={t("common.logoAlt")} width={78} height={44} sx={{ height: 44 }} />
        </Box>
        <IconButton
          aria-label={t("common.closeMenu")}
          onClick={handleDrawerClose}
          edge="end"
          sx={{
            minWidth: 44,
            minHeight: 44,
            color: ax.text,
          }}
        >
          <CloseIcon aria-hidden="true" />
        </IconButton>
      </Box>

      <Box component="nav" aria-label={t("nav.mobileLabel")} sx={{ flexGrow: 1, py: 1 }}>
        <List disablePadding>
          {MAIN_NAVIGATION_ITEMS.map((item) => {
            const active = isRouteActive(item.path);
            return (
              <ListItem key={item.path} disablePadding>
                <ListItemButton
                  component={Link}
                  to={localized(item.path)}
                  onClick={handleDrawerClose}
                  aria-current={active ? "page" : undefined}
                  sx={{
                    minHeight: 48,
                    px: 2.5,
                    py: 1.25,
                    color: active ? ax.accentText : ax.text,
                    fontWeight: active ? 700 : 500,
                    bgcolor: active ? ax.accentTint : "transparent",
                    borderLeft: "4px solid",
                    borderColor: active ? ax.accentSolid : "transparent",
                    "&:hover": {
                      bgcolor: active ? tint(ax.accentSolid, 20) : tint(ax.text, 5),
                    },
                    "&:focus-visible": {
                      outline: `2px solid ${ax.focus}`,
                      outlineOffset: -2,
                    },
                  }}
                >
                  <ListItemText
                    primary={t(`nav.${item.translationKey}` as "nav.home" | "nav.about" | "nav.technology" | "nav.field" | "nav.fires" | "nav.contact")}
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

  return (
    <Box sx={{ display: "flex" }}>
      <AppBar
        component="header"
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: ax.headerBg,
          backgroundImage: "none",
          color: ax.text,
          backdropFilter: "saturate(160%) blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderBottom: "1px solid",
          borderColor: ax.border,
          boxShadow: scrolled ? `0 4px 18px ${ax.shadow}` : "none",
          transition: "background-color .2s ease, box-shadow .2s ease",
        }}
      >
        <Toolbar disableGutters sx={{ minHeight: { xs: 64, sm: 72 } }}>
          <Box
            sx={{
              width: "100%",
              px: { xs: 1, sm: 2, md: 3 },
              display: "flex",
              alignItems: "center",
            }}
          >
            {/* Botão do menu móvel com área de toque mínima 44x44px (AC-005) */}
            <IconButton
              aria-label={t("common.openMenu")}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{
                mr: 1,
                minWidth: 44,
                minHeight: 44,
                display: { lg: "none" },
                color: ax.text,
              }}
            >
              <MenuIcon aria-hidden="true" />
            </IconButton>

            {/* Logo da Arqueatec */}
            <Box
              component={Link}
              to={localized("/home")}
              aria-label={`${t("common.logoAlt")} - ${t("common.home")}`}
              sx={{
                display: "flex",
                alignItems: "center",
                textDecoration: "none",
                mr: { xs: 1, md: 4 },
                flexShrink: 0,
                "&:focus-visible": {
                  outline: `2px solid ${ax.focus}`,
                  outlineOffset: 4,
                  borderRadius: 1,
                },
              }}
            >
              <BrandLogo
                alt={t("common.logoAlt")}
                width={96}
                height={54}
                fetchPriority="high"
                sx={{ height: { xs: 36, sm: 48, md: 54 } }}
              />
            </Box>

            {/* Menu desktop compartilhado com a configuração tipada */}
            <Box
              component="nav"
              aria-label={t("nav.menuLabel")}
              sx={{
                display: { xs: "none", lg: "flex" },
                alignItems: "center",
                justifyContent: "center",
                flex: 1,
                minWidth: 0,
                gap: { lg: 0.5, xl: 1.5 },
              }}
            >
              {MAIN_NAVIGATION_ITEMS.map((item) => {
                const active = isRouteActive(item.path);
                return (
                  <Button
                    key={item.path}
                    component={Link}
                    to={localized(item.path)}
                    aria-current={active ? "page" : undefined}
                    sx={{
                      minHeight: 44,
                      minWidth: 0,
                      px: { lg: 1, xl: 2 },
                      color: active ? ax.accentText : ax.text,
                      fontWeight: active ? 700 : 500,
                      fontSize: { lg: "0.8125rem", xl: "0.9375rem" },
                      whiteSpace: "nowrap",
                      position: "relative",
                      "&::after": active
                        ? {
                            content: '""',
                            position: "absolute",
                            bottom: 4,
                            left: 12,
                            right: 12,
                            height: 2,
                            bgcolor: ax.accentSolid,
                            borderRadius: 1,
                          }
                        : undefined,
                      "&:hover": {
                        color: ax.accentText,
                        bgcolor: ax.accentTint,
                      },
                    }}
                  >
                    {t(`nav.${item.translationKey}` as "nav.home" | "nav.about" | "nav.technology" | "nav.field" | "nav.fires" | "nav.contact")}
                  </Button>
                );
              })}
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, ml: "auto", pl: { lg: 1, xl: 2 }, flexShrink: 0 }}>
              <Box sx={{ display: { xs: "none", lg: "block" } }}>
                <LanguageSelector />
              </Box>
              <ThemeModeToggle />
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
          display: { xs: "block", lg: "none" },
          "& .MuiDrawer-paper": {
            boxSizing: "border-box",
            width: DRAWER_WIDTH,
            bgcolor: ax.surface,
            color: ax.text,
            backgroundImage: "none",
            borderRight: "1px solid",
            borderColor: ax.border,
          },
        }}
      >
        <Box sx={{ display: "flex", justifyContent: "flex-end", px: 2, pt: 1 }}>
          <LanguageSelector />
        </Box>
        {drawer}
      </Drawer>
    </Box>
  );
}
