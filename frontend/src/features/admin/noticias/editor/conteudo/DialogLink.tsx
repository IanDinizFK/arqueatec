import { useState, type FormEvent } from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import { ax } from "../../../../../theme";
import { hrefPermitido } from "../../../../noticias/documento-editorial";

export interface DialogLinkProps {
  readonly aberto: boolean;
  /** Endereço do link sob o cursor; presente quando o trecho já é um link. */
  readonly hrefAtual?: string;
  readonly onAplicar: (href: string) => void;
  readonly onRemover: () => void;
  readonly onCancelar: () => void;
}

const MENSAGEM_ERRO = "Use um endereço do site, começando com /, ou um link que comece com https://.";

/** Cria, altera ou remove o link do trecho selecionado. Só `/...` e `https://...` são aceitos (spec 026). */
export function DialogLink(props: DialogLinkProps) {
  // O conteúdo remonta a cada abertura, então o valor inicial sempre vem do link atual.
  return (
    <Dialog open={props.aberto} onClose={props.onCancelar} maxWidth="xs" fullWidth aria-labelledby="dialog-link-titulo">
      {props.aberto && <ConteudoDialogLink {...props} />}
    </Dialog>
  );
}

function ConteudoDialogLink({ hrefAtual, onAplicar, onRemover, onCancelar }: DialogLinkProps) {
  const [valor, setValor] = useState(hrefAtual ?? "");
  const [erro, setErro] = useState<string | null>(null);

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    const href = valor.trim();
    if (!hrefPermitido(href)) {
      setErro(MENSAGEM_ERRO);
      return;
    }
    onAplicar(href);
  };

  return (
    <form onSubmit={enviar} noValidate>
      <DialogTitle id="dialog-link-titulo" sx={{ fontWeight: 800, fontSize: "1.25rem" }}>
        {hrefAtual ? "Alterar link" : "Adicionar link"}
      </DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          margin="dense"
          label="Endereço do link"
          type="text"
          inputMode="url"
          value={valor}
          onChange={(evento) => {
            setValor(evento.target.value);
            setErro(null);
          }}
          error={erro !== null}
          helperText={erro ?? "Exemplos: /contato ou https://www.exemplo.com.br"}
          slotProps={{ htmlInput: { maxLength: 2048, autoComplete: "off", spellCheck: false } }}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1, flexWrap: "wrap" }}>
        {hrefAtual && (
          <Button onClick={onRemover} sx={{ minHeight: 44, mr: "auto", color: ax.danger, fontWeight: 700 }}>
            Remover link
          </Button>
        )}
        <Button onClick={onCancelar} sx={{ minHeight: 44, color: ax.text, fontWeight: 700 }}>
          Cancelar
        </Button>
        <Button
          type="submit"
          variant="contained"
          disableElevation
          sx={{ minHeight: 44, fontWeight: 800, bgcolor: ax.accentSolid, color: ax.onAccent, "&:hover": { bgcolor: ax.accentHover } }}
        >
          Aplicar link
        </Button>
      </DialogActions>
    </form>
  );
}
