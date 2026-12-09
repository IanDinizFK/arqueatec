import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { ax } from "../../../../theme";
import type { AdminNoticiaDto } from "../api";
import type { CamposEditor } from "./editorReducer";
import { diferencas } from "./diferencas";

export interface DialogConflitoProps {
  readonly aberto: boolean;
  readonly local: CamposEditor;
  readonly servidor: AdminNoticiaDto | null;
  readonly onManterMeuTexto: () => void;
  readonly onUsarVersaoServidor: () => void;
}

/**
 * Conflito de versão (409, AC-027-011). O texto local nunca é descartado sem escolha explícita;
 * fechar o diálogo equivale a manter o texto local.
 */
export function DialogConflito({ aberto, local, servidor, onManterMeuTexto, onUsarVersaoServidor }: DialogConflitoProps) {
  const lista = servidor ? diferencas(local, servidor) : [];
  return (
    <Dialog open={aberto && servidor !== null} onClose={onManterMeuTexto} maxWidth="md" fullWidth aria-labelledby="conflito-titulo">
      <DialogTitle id="conflito-titulo">Outra pessoa salvou esta notícia enquanto você editava</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>
          Suas alterações continuam aqui. Escolha qual versão seguir. Ao manter o seu texto, ele substitui a versão
          salva quando você salvar de novo.
        </DialogContentText>
        {lista.length > 0 ? (
          <Table size="small" aria-label="Diferenças entre as versões">
            <TableHead>
              <TableRow>
                <TableCell component="th" scope="col">Campo</TableCell>
                <TableCell component="th" scope="col">Sua versão</TableCell>
                <TableCell component="th" scope="col">Versão salva</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {lista.map((item) => (
                <TableRow key={item.rotulo}>
                  <TableCell component="th" scope="row" sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                    {item.rotulo}
                  </TableCell>
                  <TableCell sx={{ color: ax.text }}>{item.local || "—"}</TableCell>
                  <TableCell sx={{ color: ax.textMuted }}>{item.servidor || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <DialogContentText>Os textos são iguais; mudaram apenas detalhes como estado ou data.</DialogContentText>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onUsarVersaoServidor} color="inherit" sx={{ minHeight: 44 }}>
          Usar a versão salva
        </Button>
        <Button onClick={onManterMeuTexto} variant="contained" autoFocus sx={{ minHeight: 44 }}>
          Manter meu texto
        </Button>
      </DialogActions>
    </Dialog>
  );
}
