import { useId, type ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { ax } from "../../../../theme";

export interface DialogConfirmacaoProps {
  readonly aberto: boolean;
  readonly titulo: string;
  readonly descricao: ReactNode;
  /** Texto do botão de confirmação: o mesmo verbo da ação que o abriu. */
  readonly confirmar: string;
  /** Ação destrutiva: botão vermelho e foco inicial em "Cancelar". */
  readonly perigo?: boolean;
  /** Ação que altera o site na hora: aviso e botão em laranja (o laranja é só do que vai ao ar). */
  readonly laranja?: boolean;
  /** Ação em andamento: bloqueia os botões e marca o diálogo como ocupado. */
  readonly carregando?: boolean;
  /** Falha da ação, mostrada dentro do diálogo para a pessoa tentar de novo. */
  readonly erro?: string;
  readonly onConfirmar: () => void;
  readonly onCancelar: () => void;
}

/** Confirmação reutilizável (publicar, salvar publicada, arquivar, excluir). Usa o `Dialog` do MUI: foco preso e devolvido. */
export function DialogConfirmacao({
  aberto,
  titulo,
  descricao,
  confirmar,
  perigo = false,
  laranja = false,
  carregando = false,
  erro,
  onConfirmar,
  onCancelar,
}: DialogConfirmacaoProps) {
  const idTitulo = useId();
  const idDescricao = useId();

  const estiloConfirmar = perigo
    ? { bgcolor: ax.danger, color: ax.surface, "&:hover": { bgcolor: ax.danger, opacity: 0.9 } }
    : laranja
      ? { bgcolor: ax.fireSolid, color: ax.onFire, "&:hover": { bgcolor: ax.fireHover } }
      : { bgcolor: ax.accentSolid, color: ax.onAccent, "&:hover": { bgcolor: ax.accentHover } };

  return (
    <Dialog
      open={aberto}
      onClose={carregando ? undefined : onCancelar}
      aria-labelledby={idTitulo}
      aria-describedby={idDescricao}
      slotProps={{ paper: { "aria-busy": carregando || undefined } }}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle id={idTitulo} sx={{ fontWeight: 800, fontSize: "1.25rem" }}>
        {titulo}
      </DialogTitle>
      <DialogContent>
        <Box
          id={idDescricao}
          sx={
            laranja
              ? { p: 1.5, bgcolor: ax.fireTint, borderLeft: `4px solid ${ax.fireSolid}`, borderRadius: "0 4px 4px 0", color: ax.text }
              : { color: ax.textMuted }
          }
        >
          {descricao}
        </Box>
        {erro && (
          <Alert severity="error" role="alert" sx={{ mt: 2 }}>
            {erro}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button
          onClick={onCancelar}
          disabled={carregando}
          autoFocus={perigo}
          sx={{ minHeight: 44, minWidth: 44, color: ax.text, fontWeight: 700 }}
        >
          Cancelar
        </Button>
        <Button
          variant="contained"
          disableElevation
          onClick={onConfirmar}
          disabled={carregando}
          aria-busy={carregando || undefined}
          startIcon={carregando ? <CircularProgress size={16} color="inherit" aria-hidden="true" /> : undefined}
          sx={{ minHeight: 44, minWidth: 44, fontWeight: 800, ...estiloConfirmar }}
        >
          {confirmar}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
