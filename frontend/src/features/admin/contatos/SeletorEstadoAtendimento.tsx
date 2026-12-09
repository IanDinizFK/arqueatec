import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import Snackbar from "@mui/material/Snackbar";
import TextField from "@mui/material/TextField";
import { ax } from "../../../theme";
import { alterarStatusContato, chavesContatosAdmin, classificarErroContato } from "./api";
import { ROTULO_STATUS_ATENDIMENTO, STATUS_ATENDIMENTO, type AdminContatoDto, type StatusAtendimento } from "./tipos";

export const MENSAGEM_CONFLITO = "Outra pessoa alterou este contato. Os dados foram atualizados.";

interface Props {
  readonly protocolo: string;
  readonly status: StatusAtendimento;
  readonly versao: number;
  /** Chamado em `409`: a página mostra o aviso e refaz a consulta. */
  readonly aoConflito: () => void;
}

/** Troca o estado de atendimento com controle otimista de versão (AC-028-004). */
export function SeletorEstadoAtendimento({ protocolo, status, versao, aoConflito }: Props) {
  const queryClient = useQueryClient();
  const [aviso, setAviso] = useState<string | null>(null);

  const mutacao = useMutation({
    mutationFn: (novo: StatusAtendimento) => alterarStatusContato(protocolo, novo, versao),
    onSuccess: (atualizado) => {
      queryClient.setQueryData<AdminContatoDto>(chavesContatosAdmin.detalhe(protocolo), atualizado);
      void queryClient.invalidateQueries({ queryKey: chavesContatosAdmin.listas });
      void queryClient.invalidateQueries({ queryKey: chavesContatosAdmin.contador });
      setAviso(`Estado alterado para ${ROTULO_STATUS_ATENDIMENTO[atualizado.statusAtendimento]}`);
    },
    onError: (erro) => {
      if (classificarErroContato(erro) === "conflito-versao") {
        aoConflito();
      }
    },
  });

  const erroGenerico = mutacao.isError && classificarErroContato(mutacao.error) !== "conflito-versao";

  return (
    <Box>
      <TextField
        select
        id="estado-atendimento"
        label="Estado do atendimento"
        value={status}
        disabled={mutacao.isPending}
        onChange={(e) => {
          const novo = STATUS_ATENDIMENTO.find((s) => s === e.target.value);
          if (novo && novo !== status) mutacao.mutate(novo);
        }}
        fullWidth
        size="small"
        aria-busy={mutacao.isPending}
        sx={{ "& .MuiInputBase-root": { minHeight: 44, bgcolor: ax.surface } }}
      >
        {STATUS_ATENDIMENTO.map((s) => (
          <MenuItem key={s} value={s} sx={{ minHeight: 44 }}>
            {ROTULO_STATUS_ATENDIMENTO[s]}
          </MenuItem>
        ))}
      </TextField>
      {erroGenerico && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          Não foi possível alterar o estado. Tente de novo.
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
