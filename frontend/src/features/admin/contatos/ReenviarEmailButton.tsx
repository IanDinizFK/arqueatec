import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Snackbar from "@mui/material/Snackbar";
import ReplayIcon from "@mui/icons-material/Replay";
import { ax } from "../../../theme";
import { chavesContatosAdmin, reprocessarEmailContato } from "./api";
import type { StatusEmail } from "./tipos";

/** O reprocessamento é assíncrono (spec 019): o estado novo só aparece depois deste intervalo. */
export const ATRASO_REFETCH_MS = 3000;

interface Props {
  readonly protocolo: string;
  readonly statusEmail: StatusEmail;
  readonly atrasoMs?: number;
}

/** "Reenviar e-mail" aparece só quando a notificação falhou (AC-028-005). */
export function ReenviarEmailButton({ protocolo, statusEmail, atrasoMs = ATRASO_REFETCH_MS }: Props) {
  const queryClient = useQueryClient();
  const [aviso, setAviso] = useState<string | null>(null);
  const [aguardando, setAguardando] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const mutacao = useMutation({
    mutationFn: () => reprocessarEmailContato(protocolo),
    onSuccess: () => {
      setAviso("Reenvio solicitado. Vamos conferir o estado do e-mail em instantes.");
      setAguardando(true);
      timer.current = setTimeout(() => {
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: chavesContatosAdmin.detalhe(protocolo) }),
          queryClient.invalidateQueries({ queryKey: chavesContatosAdmin.listas }),
        ]).finally(() => setAguardando(false));
      }, atrasoMs);
    },
  });

  if (statusEmail !== "FALHA") return null;

  const ocupado = mutacao.isPending || aguardando;

  return (
    <Box>
      <Button
        variant="outlined"
        onClick={() => mutacao.mutate()}
        disabled={ocupado}
        aria-busy={ocupado}
        startIcon={
          ocupado ? (
            <CircularProgress size={18} color="inherit" aria-hidden="true" />
          ) : (
            <ReplayIcon aria-hidden="true" />
          )
        }
        sx={{ minHeight: 44, fontWeight: 800, color: ax.text, borderColor: ax.borderStrong }}
      >
        {ocupado ? "Reenviando e-mail" : "Reenviar e-mail"}
      </Button>
      {mutacao.isError && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          Não foi possível pedir o reenvio. Tente de novo.
        </Alert>
      )}
      <Snackbar
        open={aviso !== null}
        autoHideDuration={4000}
        onClose={() => setAviso(null)}
        message={aviso}
        slotProps={{ content: { role: "status", "aria-live": "polite" } }}
      />
    </Box>
  );
}
