import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Typography from "@mui/material/Typography";
import { ax } from "../../../theme";
import { classificarErroContato, exportarContatosCsv, lerLimiteExportacao } from "./api";
import { baixarBlob, nomeArquivoCsv } from "./download";
import { AVISO_LGPD_CSV, resumirFiltros } from "./resumoFiltros";
import type { FiltrosListaContatos } from "./tipos";

interface Props {
  readonly open: boolean;
  readonly filtros: FiltrosListaContatos;
  readonly aoFechar: () => void;
  readonly aoBaixar: () => void;
}

/** Aviso LGPD com confirmação obrigatória antes de baixar o CSV (AC-028-008 e AC-028-009). */
export function ExportarCsvDialog({ open, filtros, aoFechar, aoBaixar }: Props) {
  const [entendi, setEntendi] = useState(false);
  const [tentouSemMarcar, setTentouSemMarcar] = useState(false);

  const exportacao = useMutation({
    mutationFn: () => exportarContatosCsv(filtros),
    onSuccess: (blob) => {
      baixarBlob(blob, nomeArquivoCsv());
      aoBaixar();
      aoFechar();
    },
  });

  const resumo = resumirFiltros(filtros);
  const limite = exportacao.isError && classificarErroContato(exportacao.error) === "limite-exportacao"
    ? lerLimiteExportacao(exportacao.error)
    : null;

  const baixar = () => {
    if (!entendi) {
      setTentouSemMarcar(true);
      return;
    }
    exportacao.mutate();
  };

  const reiniciar = () => {
    setEntendi(false);
    setTentouSemMarcar(false);
    exportacao.reset();
  };

  const mensagemErro = (() => {
    if (!exportacao.isError) return null;
    const tipo = classificarErroContato(exportacao.error);
    if (tipo === "limite-exportacao") {
      return limite
        ? `Este filtro tem ${limite.encontrados} contatos e o limite por arquivo é ${limite.limite}. Reduza o período e tente de novo.`
        : "Este filtro tem contatos demais para um só arquivo. Reduza o período e tente de novo.";
    }
    if (tipo === "validacao") {
      return "Os filtros não são válidos. Confira o período e tente de novo.";
    }
    return "Não foi possível gerar o arquivo. Tente de novo.";
  })();

  const pendente = exportacao.isPending;
  const mostrarErroCheckbox = tentouSemMarcar && !entendi;

  return (
    <Dialog
      open={open}
      onClose={pendente ? undefined : aoFechar}
      fullWidth
      maxWidth="sm"
      aria-labelledby="exportar-titulo"
      slotProps={{ transition: { onExited: reiniciar } }}
    >
      <DialogTitle id="exportar-titulo" sx={{ fontWeight: 800 }}>
        Exportar contatos em CSV
      </DialogTitle>
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2 }}>
          {AVISO_LGPD_CSV}
        </Alert>

        <Typography component="h3" sx={{ fontWeight: 800, fontSize: "1rem", mb: 0.5 }}>
          O arquivo terá
        </Typography>
        {resumo.length === 0 ? (
          <Typography sx={{ color: ax.textMuted, mb: 2 }}>
            Todos os contatos, sem filtros. Contatos anonimizados não entram.
          </Typography>
        ) : (
          <Box component="ul" aria-label="Filtros aplicados" sx={{ m: 0, mb: 2, pl: 3, color: ax.text }}>
            {resumo.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </Box>
        )}

        <FormControlLabel
          control={
            <Checkbox
              checked={entendi}
              onChange={(e) => setEntendi(e.target.checked)}
              required
              slotProps={{
                input: {
                  "aria-describedby": mostrarErroCheckbox ? "exportar-entendi-erro" : undefined,
                },
              }}
              sx={{ p: 1.5 }}
            />
          }
          label="Entendi"
          sx={{ m: 0 }}
        />
        {mostrarErroCheckbox && (
          <FormHelperText id="exportar-entendi-erro" error>
            Marque “Entendi” para baixar o arquivo.
          </FormHelperText>
        )}

        {mensagemErro && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {mensagemErro}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button onClick={aoFechar} disabled={pendente} sx={{ minHeight: 44, color: ax.text }}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={baixar}
          disabled={pendente}
          aria-busy={pendente}
          startIcon={pendente ? <CircularProgress size={18} color="inherit" aria-hidden="true" /> : undefined}
          sx={{ minHeight: 44, bgcolor: ax.accentSolid, color: ax.onAccent, "&:hover": { bgcolor: ax.accentHover } }}
        >
          {pendente ? "Gerando arquivo" : "Baixar CSV"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
