import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { ax, FONTS } from "../../../theme";

interface DialogInatividadeProps {
  readonly aberto: boolean;
  readonly aoContinuar: () => void;
  readonly aoSair: () => void;
}

/**
 * Aviso de expiração por inatividade (AC-025-011). Usa `alertdialog` para que o leitor de tela
 * anuncie o texto ao abrir; o foco inicial vai para "Continuar conectado".
 */
export function DialogInatividade({ aberto, aoContinuar, aoSair }: DialogInatividadeProps) {
  return (
    <Dialog
      open={aberto}
      onClose={(_evento, motivo) => {
        if (motivo === "escapeKeyDown") aoContinuar();
      }}
      aria-labelledby="inatividade-titulo"
      aria-describedby="inatividade-descricao"
      slotProps={{
        paper: { role: "alertdialog", sx: { bgcolor: ax.surfaceRaised, color: ax.text, maxWidth: 440 } },
      }}
    >
      <DialogTitle id="inatividade-titulo" sx={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: "1.25rem" }}>
        Você ainda está aí?
      </DialogTitle>
      <DialogContent>
        <DialogContentText id="inatividade-descricao" sx={{ color: ax.textMuted }}>
          Sua sessão vai expirar em 1 minuto por inatividade.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button onClick={aoSair} sx={{ minHeight: 44, color: ax.text }}>
          Sair
        </Button>
        <Button
          autoFocus
          variant="contained"
          onClick={aoContinuar}
          sx={{ minHeight: 44, bgcolor: ax.accentSolid, color: ax.onAccent, "&:hover": { bgcolor: ax.accentHover } }}
        >
          Continuar conectado
        </Button>
      </DialogActions>
    </Dialog>
  );
}
