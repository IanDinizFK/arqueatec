import { useCallback, useState, type MouseEvent, type ReactNode } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import ArticleOutlined from "@mui/icons-material/ArticleOutlined";
import HomeOutlined from "@mui/icons-material/HomeOutlined";
import LogoutOutlined from "@mui/icons-material/LogoutOutlined";
import MailOutline from "@mui/icons-material/MailOutline";
import MenuIcon from "@mui/icons-material/Menu";
import { ax, FONTS } from "../../theme";
import { DialogInatividade } from "./auth/DialogInatividade";
import { useAuth } from "./auth/useAuth";
import { useInatividade } from "./auth/useInatividade";
import { DefinirContatosNovosContext, rotuloContatos } from "./contadores";
import { useNoIndex } from "./useNoIndex";

const LARGURA_MENU = 248;
const CONSULTA_DESKTOP = "(min-width:1024px)";

interface ItemMenu {
  readonly rotulo: string;
  readonly destino: string;
  readonly icone: ReactNode;
  readonly fim?: boolean;
  readonly contador?: boolean;
}

const ITENS: readonly ItemMenu[] = [
  { rotulo: "Início", destino: "/admin", icone: <HomeOutlined aria-hidden />, fim: true },
  { rotulo: "Notícias", destino: "/admin/noticias", icone: <ArticleOutlined aria-hidden /> },
  { rotulo: "Contatos", destino: "/admin/contatos", icone: <MailOutline aria-hidden />, contador: true },
];

function tituloDaRota(pathname: string): string {
  const item = ITENS.find((i) => (i.fim ? pathname === i.destino : pathname.startsWith(i.destino)));
  return item?.rotulo ?? "Painel";
}

interface AdminLayoutProps {
  /** Contatos novos exibidos no menu. Também pode ser definido por páginas via `useDefinirContatosNovos`. */
  readonly contadorContatos?: number;
}

/** Estrutura do painel: menu lateral (permanente ≥ 1024 px, gaveta abaixo), landmarks e logout. */
export function AdminLayout({ contadorContatos }: AdminLayoutProps) {
  useNoIndex();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const desktop = useMediaQuery(CONSULTA_DESKTOP);
  const [menuAberto, setMenuAberto] = useState(false);
  const [contatosNovos, setContatosNovos] = useState<number | undefined>(undefined);
  const contador = contadorContatos ?? contatosNovos;

  const sair = useCallback(async () => {
    setMenuAberto(false);
    await logout();
    navigate("/admin/login", { replace: true });
  }, [logout, navigate]);

  const { aviso, continuar } = useInatividade({ aoExpirar: () => void logout() });

  function irParaConteudo(evento: MouseEvent<HTMLAnchorElement>) {
    evento.preventDefault();
    document.getElementById("admin-main")?.focus();
  }

  const menu = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: ax.surface,
        color: ax.text,
      }}
    >
      <Box sx={{ px: 3, pt: 4, pb: 4 }}>
        <Typography component="p" sx={{ fontFamily: FONTS.heading, fontWeight: 800, fontSize: "1.3rem", color: ax.text, letterSpacing: "-0.03em" }}>
          Arqueatec
        </Typography>
        <Typography component="p" sx={{ color: ax.textMuted, fontSize: "0.8125rem", mt: 0.5 }}>
          Painel de gestão
        </Typography>
      </Box>

      <Box component="nav" aria-label="Menu do painel" sx={{ flexGrow: 1 }}>
        <Typography component="p" sx={{ px: 3, mb: 1.5, color: ax.textSubtle, fontSize: "0.7rem", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase" }}>Navegação</Typography>
        <List disablePadding sx={{ px: 1.5 }}>
          {ITENS.map((item) => {
            const quantidade = item.contador ? contador : undefined;
            const rotulo = item.contador ? rotuloContatos(quantidade) : item.rotulo;
            return (
              <li key={item.destino}>
                <ListItemButton
                  component={NavLink}
                  to={item.destino}
                  end={item.fim}
                  aria-label={rotulo}
                  onClick={() => setMenuAberto(false)}
                  sx={{
                    minHeight: 48,
                    borderRadius: 2,
                    mb: 0.5,
                    color: ax.textMuted,
                    borderLeft: "3px solid transparent",
                    "&:hover": { bgcolor: ax.surfaceRaised, color: ax.text },
                    "&.active": {
                      bgcolor: ax.accentTint,
                      color: ax.accentText,
                      borderLeftColor: ax.accentText,
                      fontWeight: 800,
                    },
                    "&:focus-visible": { outline: `2px solid ${ax.focus}`, outlineOffset: -2 },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40, color: "inherit" }}>{item.icone}</ListItemIcon>
                  <ListItemText primary={item.rotulo} slotProps={{ primary: { sx: { fontWeight: "inherit" } } }} />
                  {quantidade && quantidade > 0 ? (
                    <Box
                      component="span"
                      aria-hidden
                      sx={{
                        minWidth: 24,
                        px: 0.75,
                        py: 0.25,
                        borderRadius: 3,
                        textAlign: "center",
                        fontWeight: 800,
                        fontSize: "0.8125rem",
                        fontVariantNumeric: "tabular-nums",
                        bgcolor: ax.limeSolid,
                        color: ax.onLime,
                      }}
                    >
                      {quantidade}
                    </Box>
                  ) : null}
                </ListItemButton>
              </li>
            );
          })}
        </List>
      </Box>

      <Box sx={{ p: 1.5, borderTop: `1px solid ${ax.border}` }}>
        <ListItemButton
          onClick={() => void sair()}
          sx={{
            minHeight: 48,
            borderRadius: 1,
            color: ax.textMuted,
            "&:hover": { bgcolor: ax.surfaceRaised, color: ax.text },
            "&:focus-visible": { outline: `2px solid ${ax.focus}`, outlineOffset: -2 },
          }}
        >
          <ListItemIcon sx={{ minWidth: 40, color: "inherit" }}>
            <LogoutOutlined aria-hidden />
          </ListItemIcon>
          <ListItemText primary="Sair" />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <DefinirContatosNovosContext.Provider value={setContatosNovos}>
      <Box
        component="a"
        href="#admin-main"
        onClick={irParaConteudo}
        sx={{
          position: "fixed",
          top: 8,
          left: 8,
          zIndex: (tema) => tema.zIndex.tooltip + 1,
          px: 2,
          py: 1.25,
          borderRadius: 1,
          bgcolor: ax.accentSolid,
          color: ax.onAccent,
          fontWeight: 800,
          transform: "translateY(-200%)",
          "&:focus": { transform: "translateY(0)" },
        }}
      >
        Ir para o conteúdo
      </Box>

      {desktop ? (
        <Drawer
          variant="permanent"
          sx={{
            width: LARGURA_MENU,
            flexShrink: 0,
            "& .MuiDrawer-paper": {
              width: LARGURA_MENU,
              boxSizing: "border-box",
              bgcolor: ax.surface,
              borderRight: `1px solid ${ax.border}`,
            },
          }}
        >
          {menu}
        </Drawer>
      ) : (
        <>
          <AppBar
            position="fixed"
            elevation={0}
            sx={{ bgcolor: ax.surface, color: ax.text, borderBottom: `1px solid ${ax.border}` }}
          >
            <Toolbar sx={{ minHeight: 56, gap: 1 }}>
              <IconButton
                edge="start"
                color="inherit"
                aria-label="Abrir menu"
                aria-expanded={menuAberto}
                aria-controls="admin-menu"
                onClick={() => setMenuAberto(true)}
                sx={{ minWidth: 44, minHeight: 44 }}
              >
                <MenuIcon aria-hidden />
              </IconButton>
              <Typography component="span" sx={{ fontWeight: 800, fontSize: "1.125rem" }}>
                {tituloDaRota(pathname)}
              </Typography>
            </Toolbar>
          </AppBar>
          <Drawer
            id="admin-menu"
            variant="temporary"
            open={menuAberto}
            onClose={() => setMenuAberto(false)}
            sx={{ "& .MuiDrawer-paper": { width: LARGURA_MENU, maxWidth: "85vw", bgcolor: ax.surface } }}
          >
            {menu}
          </Drawer>
        </>
      )}

      <Box
        component="main"
        id="admin-main"
        tabIndex={-1}
        sx={{
          ml: desktop ? `${LARGURA_MENU}px` : 0,
          mt: desktop ? 0 : "56px",
          minHeight: desktop ? "100dvh" : "calc(100dvh - 56px)",
          bgcolor: ax.bgAlt,
          color: ax.text,
          fontFamily: FONTS.body,
          px: { xs: 2, sm: 3, md: 5 },
          py: { xs: 3, md: 5 },
          outline: "none",
        }}
      >
        <Box sx={{ maxWidth: 1200, mx: "auto" }}>
          <Outlet />
        </Box>
      </Box>

      <DialogInatividade aberto={aviso} aoContinuar={continuar} aoSair={() => void sair()} />
    </DefinirContatosNovosContext.Provider>
  );
}

export default AdminLayout;
