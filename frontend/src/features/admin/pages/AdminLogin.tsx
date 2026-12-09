import { useRef, useState, type FormEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { ApiClientError } from "../../../lib/api";
import { ax, FONTS } from "../../../theme";
import { useAuth } from "../auth/useAuth";
import { destinoSeguro } from "../auth/destino";
import { useNoIndex } from "../useNoIndex";

const MENSAGEM_CREDENCIAIS = "E-mail ou senha incorretos.";
const MENSAGEM_LIMITE = "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
const MENSAGEM_DADOS = "Informe um e-mail e uma senha válidos.";
const MENSAGEM_FALHA = "Não foi possível entrar agora. Verifique sua conexão e tente de novo.";

function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ApiClientError) {
    if (erro.status === 401) return MENSAGEM_CREDENCIAIS;
    if (erro.status === 429) return MENSAGEM_LIMITE;
    if (erro.status === 400) return MENSAGEM_DADOS;
  }
  return MENSAGEM_FALHA;
}

/** Página de entrada do painel (AC-025-002). O e-mail digitado nunca é logado nem persistido. */
export default function AdminLogin() {
  useNoIndex();
  const { sessao, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const destino = destinoSeguro(searchParams.get("destino"));

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEmail, setErroEmail] = useState<string | null>(null);
  const [erroSenha, setErroSenha] = useState<string | null>(null);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const campoEmail = useRef<HTMLInputElement>(null);
  const campoSenha = useRef<HTMLInputElement>(null);

  if (sessao.status === "autenticado" && !enviando) {
    return <Navigate to={destino} replace />;
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;

    const emailInvalido = email.trim() === "" ? "Informe o e-mail." : null;
    const senhaInvalida = senha === "" ? "Informe a senha." : null;
    setErroEmail(emailInvalido);
    setErroSenha(senhaInvalida);
    setErroGeral(null);
    if (emailInvalido) {
      campoEmail.current?.focus();
      return;
    }
    if (senhaInvalida) {
      campoSenha.current?.focus();
      return;
    }

    setEnviando(true);
    try {
      await login(email.trim(), senha);
      navigate(destino, { replace: true });
    } catch (erro) {
      setErroGeral(mensagemDeErro(erro));
      setSenha("");
      setEnviando(false);
      campoSenha.current?.focus();
    }
  }

  return (
    <Box
      component="main"
      sx={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        px: 2,
        py: 4,
        bgcolor: ax.bgAlt,
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 420,
          bgcolor: ax.surface,
          color: ax.text,
          border: `1px solid ${ax.border}`,
          borderRadius: 3,
          boxShadow: `0 16px 48px ${ax.shadow}`,
          p: { xs: 3, sm: 5 },
        }}
      >
        <Typography component="p" sx={{ fontFamily: FONTS.heading, fontWeight: 800, color: ax.accentText, mb: 3 }}>
          Arqueatec
        </Typography>
        <Typography
          component="h1"
          sx={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: "1.75rem", lineHeight: 1.25, mb: 1 }}
        >
          Entrar no painel
        </Typography>
        <Typography sx={{ color: ax.textMuted, mb: 3 }}>Acesso restrito à equipe da Arqueatec.</Typography>

        <Box component="form" noValidate onSubmit={enviar} aria-busy={enviando}>
          {erroGeral ? (
            <Box
              role="alert"
              id="login-erro"
              sx={{
                mb: 2,
                px: 1.5,
                py: 1.25,
                borderRadius: 1,
                bgcolor: ax.dangerTint,
                color: ax.danger,
                border: `1px solid ${ax.danger}`,
                fontWeight: 700,
              }}
            >
              {erroGeral}
            </Box>
          ) : null}

          <TextField
            id="login-email"
            label="E-mail"
            type="email"
            name="email"
            autoComplete="username"
            required
            fullWidth
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={Boolean(erroEmail)}
            helperText={erroEmail ?? " "}
            inputRef={campoEmail}
            slotProps={{
              htmlInput: { autoCapitalize: "none", spellCheck: false },
            }}
            sx={{ mb: 0.5 }}
          />
          <TextField
            id="login-senha"
            label="Senha"
            type={mostrarSenha ? "text" : "password"}
            name="senha"
            autoComplete="current-password"
            required
            fullWidth
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            error={Boolean(erroSenha)}
            helperText={erroSenha ?? " "}
            inputRef={campoSenha}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      edge="end"
                      onClick={() => setMostrarSenha((valor) => !valor)}
                      aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                      aria-pressed={mostrarSenha}
                      sx={{ minWidth: 44, minHeight: 44 }}
                    >
                      {mostrarSenha ? <VisibilityOff aria-hidden /> : <Visibility aria-hidden />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
            sx={{ mb: 0.5 }}
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            aria-busy={enviando}
            onClick={(e) => {
              if (enviando) e.preventDefault();
            }}
            sx={{
              mt: 1,
              minHeight: 48,
              bgcolor: ax.accentSolid,
              color: ax.onAccent,
              "&:hover": { bgcolor: ax.accentHover },
            }}
          >
            {enviando ? (
              <>
                <CircularProgress size={20} color="inherit" aria-hidden sx={{ mr: 1.5 }} />
                Entrando...
              </>
            ) : (
              "Entrar"
            )}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
