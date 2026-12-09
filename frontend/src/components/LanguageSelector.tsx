import { useId, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Button,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from "@mui/material";
import LanguageRoundedIcon from "@mui/icons-material/LanguageRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import {
  getLocalizedPath,
  LOCALE_NAMES,
  SUPPORTED_LOCALES,
  type Locale,
} from "../i18n/locales";
import { useI18n } from "../i18n/useI18n";
import { ax } from "../theme";

export default function LanguageSelector() {
  const { locale, t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const menuId = useId();
  const menuOpen = Boolean(anchorEl);

  const selectLocale = (nextLocale: Locale) => {
    const path = getLocalizedPath(location.pathname, nextLocale);
    navigate(`${path}${location.search}${location.hash}`);
    setAnchorEl(null);
  };

  return (
    <>
      <Button
        id={`${menuId}-button`}
        aria-controls={menuOpen ? menuId : undefined}
        aria-haspopup="menu"
        aria-expanded={menuOpen ? "true" : undefined}
        aria-label={t("common.currentLanguage", { language: LOCALE_NAMES[locale] })}
        onClick={(event) => setAnchorEl(event.currentTarget)}
        startIcon={<LanguageRoundedIcon aria-hidden="true" />}
        sx={{
          minHeight: 44,
          minWidth: { xs: 44, sm: 150 },
          px: { xs: 1, sm: 1.5 },
          justifyContent: "flex-start",
          color: "text.primary",
          textTransform: "none",
          fontWeight: 700,
          "&:focus-visible": {
            outline: `2px solid ${ax.focus}`,
            outlineOffset: 2,
          },
        }}
      >
        <Typography
          component="span"
          sx={{ display: { xs: "none", sm: "inline" }, fontSize: "0.875rem" }}
        >
          {LOCALE_NAMES[locale]}
        </Typography>
      </Button>
      <Menu
        id={menuId}
        anchorEl={anchorEl}
        open={menuOpen}
        onClose={() => setAnchorEl(null)}
        MenuListProps={{ "aria-labelledby": `${menuId}-button`, role: "menu" }}
        slotProps={{
          paper: {
            sx: {
              mt: 0.5,
              minWidth: 210,
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none !important",
              },
            },
          },
        }}
      >
        {SUPPORTED_LOCALES.map((option) => (
          <MenuItem
            key={option}
            selected={option === locale}
            onClick={() => selectLocale(option)}
            role="menuitem"
            sx={{ minHeight: 48, gap: 1 }}
          >
            <ListItemIcon sx={{ minWidth: 24 }}>
              {option === locale ? <CheckRoundedIcon fontSize="small" aria-hidden="true" /> : null}
            </ListItemIcon>
            <ListItemText primary={LOCALE_NAMES[option]} />
          </MenuItem>
        ))}
      </Menu>
      <Typography
        component="span"
        role="status"
        aria-live="polite"
        sx={{
          position: "absolute",
          width: 1,
          height: 1,
          p: 0,
          m: -1,
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
          whiteSpace: "nowrap",
          border: 0,
        }}
      >
        {t("common.languageChanged", { language: LOCALE_NAMES[locale] })}
      </Typography>
    </>
  );
}
