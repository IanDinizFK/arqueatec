import { useId, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";
import ArchiveOutlined from "@mui/icons-material/ArchiveOutlined";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import PublicOutlined from "@mui/icons-material/PublicOutlined";
import SaveOutlined from "@mui/icons-material/SaveOutlined";
import { ax } from "../../../../theme";
import type { EstadoEditorial } from "../api";
import { DialogConfirmacao } from "./DialogConfirmacao";

export interface AcoesNoticiaProps {
  readonly estadoEditorial: EstadoEditorial;
  /** `true` quando a notícia já existe no servidor (habilita Excluir). */
  readonly existe: boolean;
  readonly sujo: boolean;
  readonly salvando: boolean;
  /** Quantidade de itens que impedem a publicação (lista do painel). */
  readonly pendenciasPublicar: number;
  readonly onSalvar: () => void;
  readonly onPublicar: () => void;
  readonly onArquivar: () => void;
  readonly onExcluir: () => void;
}

type Confirmacao = "salvar" | "publicar" | "arquivar" | "excluir" | null;

const botao = { minHeight: 44, minWidth: 44, fontWeight: 800 } as const;

function textoPendencias(quantidade: number): string {
  return quantidade === 1
    ? "Falta 1 pendência para publicar. Resolva-a na lista acima."
    : `Faltam ${quantidade} pendências para publicar. Resolva-as na lista acima.`;
}

/**
 * Salvar, publicar, arquivar e excluir (AC-027-010). Laranja só onde a ação muda o que está no ar:
 * "Publicar" e a confirmação de salvar uma notícia já publicada.
 */
export function AcoesNoticia({
  estadoEditorial,
  existe,
  sujo,
  salvando,
  pendenciasPublicar,
  onSalvar,
  onPublicar,
  onArquivar,
  onExcluir,
}: AcoesNoticiaProps) {
  const [confirmando, setConfirmando] = useState<Confirmacao>(null);
  const idStatus = useId();
  const idMotivo = useId();

  const publicada = estadoEditorial === "PUBLICADO";
  const podePublicar = estadoEditorial !== "PUBLICADO";
  const bloqueadaPorPendencias = pendenciasPublicar > 0;
  const nadaParaSalvar = existe && !sujo;

  const status = salvando ? "Salvando…" : sujo ? "Alterações não salvas" : existe ? "Tudo salvo" : "Notícia ainda não salva";

  const executar = (acao: Exclude<Confirmacao, null>) => {
    setConfirmando(null);
    if (acao === "salvar") onSalvar();
    else if (acao === "publicar") onPublicar();
    else if (acao === "arquivar") onArquivar();
    else onExcluir();
  };

  const spinner = <CircularProgress size={16} color="inherit" aria-hidden="true" />;

  return (
    <Box
      role="group"
      aria-label="Ações da notícia"
      aria-busy={salvando || undefined}
      sx={{ display: "grid", gap: 1.5 }}
    >
      <Typography
        id={idStatus}
        aria-live="polite"
        data-sujo={sujo ? "true" : "false"}
        sx={{ fontSize: "0.875rem", fontWeight: 700, color: sujo ? ax.text : ax.textMuted }}
      >
        {status}
      </Typography>

      <Box sx={{ display: "grid", gridTemplateColumns: podePublicar ? "1fr 1fr" : "1fr", gap: 1 }}>
        <Button
          variant="contained"
          disableElevation
          onClick={() => (publicada ? setConfirmando("salvar") : onSalvar())}
          disabled={salvando || nadaParaSalvar}
          aria-busy={salvando || undefined}
          aria-describedby={nadaParaSalvar ? idStatus : undefined}
          startIcon={salvando ? spinner : <SaveOutlined aria-hidden="true" />}
          sx={{ ...botao, bgcolor: ax.accentSolid, color: ax.onAccent, "&:hover": { bgcolor: ax.accentHover } }}
        >
          {publicada ? "Salvar alterações" : "Salvar rascunho"}
        </Button>

        {podePublicar && (
          <Button
            variant="contained"
            disableElevation
            onClick={() => setConfirmando("publicar")}
            disabled={salvando || bloqueadaPorPendencias}
            aria-busy={salvando || undefined}
            aria-describedby={bloqueadaPorPendencias ? idMotivo : undefined}
            startIcon={<PublicOutlined aria-hidden="true" />}
            sx={{ ...botao, bgcolor: ax.fireSolid, color: ax.onFire, "&:hover": { bgcolor: ax.fireHover } }}
          >
            Publicar
          </Button>
        )}
      </Box>

      {podePublicar && bloqueadaPorPendencias && (
        <Typography id={idMotivo} sx={{ fontSize: "0.875rem", color: ax.textMuted }}>
          {textoPendencias(pendenciasPublicar)}
        </Typography>
      )}

      {(publicada || existe) && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          {publicada && (
            <Button
              variant="outlined"
              onClick={() => setConfirmando("arquivar")}
              disabled={salvando}
              startIcon={<ArchiveOutlined aria-hidden="true" />}
              sx={{ ...botao, color: ax.text, borderColor: ax.borderStrong }}
            >
              Arquivar
            </Button>
          )}
          {existe && (
            <Button
              onClick={() => setConfirmando("excluir")}
              disabled={salvando}
              startIcon={<DeleteOutline aria-hidden="true" />}
              sx={{ ...botao, color: ax.danger }}
            >
              Excluir
            </Button>
          )}
        </Box>
      )}

      <DialogConfirmacao
        aberto={confirmando === "salvar"}
        titulo="Salvar alterações?"
        descricao="As alterações vão ao ar imediatamente. Salvar?"
        confirmar="Salvar alterações"
        laranja
        onConfirmar={() => executar("salvar")}
        onCancelar={() => setConfirmando(null)}
      />
      <DialogConfirmacao
        aberto={confirmando === "publicar"}
        titulo="Publicar notícia?"
        descricao="A notícia vai ao ar imediatamente, para todos que visitam o site."
        confirmar="Publicar"
        laranja
        onConfirmar={() => executar("publicar")}
        onCancelar={() => setConfirmando(null)}
      />
      <DialogConfirmacao
        aberto={confirmando === "arquivar"}
        titulo="Arquivar notícia?"
        descricao="A notícia sai do site e continua salva no painel."
        confirmar="Arquivar"
        onConfirmar={() => executar("arquivar")}
        onCancelar={() => setConfirmando(null)}
      />
      <DialogConfirmacao
        aberto={confirmando === "excluir"}
        titulo="Excluir notícia?"
        descricao={
          publicada
            ? "A notícia sai do site e é apagada para sempre. Esta ação não pode ser desfeita."
            : "A notícia é apagada para sempre. Esta ação não pode ser desfeita."
        }
        confirmar="Excluir"
        perigo
        onConfirmar={() => executar("excluir")}
        onCancelar={() => setConfirmando(null)}
      />
    </Box>
  );
}
