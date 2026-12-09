import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import { useColorScheme } from "@mui/material/styles";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import { ax, tint } from "../theme";

/** Alterna entre modo claro e escuro. Sem escolha salva, segue a preferência do sistema. */
export default function ThemeModeToggle() {
  const { mode, systemMode, setMode } = useColorScheme();
  const resolved = mode === "system" ? systemMode : mode;
  const isDark = resolved === "dark";
  const label = isDark ? "Ativar modo claro" : "Ativar modo escuro";

  return (
    <Tooltip title={label}>
      <IconButton
        onClick={() => setMode(isDark ? "light" : "dark")}
        aria-label={label}
        aria-pressed={isDark}
        sx={{
          minWidth: 44,
          minHeight: 44,
          color: ax.text,
          border: "1px solid",
          borderColor: ax.border,
          transition: "background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease",
          "&:hover": { bgcolor: tint(ax.accentSolid, 14), borderColor: ax.accentText, color: ax.accentText },
        }}
      >
        {isDark ? <LightModeOutlinedIcon aria-hidden="true" /> : <DarkModeOutlinedIcon aria-hidden="true" />}
      </IconButton>
    </Tooltip>
  );
}
