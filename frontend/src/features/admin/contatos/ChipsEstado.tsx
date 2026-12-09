import Box from "@mui/material/Box";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import { ax } from "../../../theme";
import {
  ROTULO_STATUS_ATENDIMENTO,
  ROTULO_STATUS_EMAIL,
  type StatusAtendimento,
  type StatusEmail,
} from "./tipos";

const COR_ATENDIMENTO: Readonly<Record<StatusAtendimento, string>> = {
  RECEBIDA: ax.limeSolid,
  EM_ATENDIMENTO: ax.accentSolid,
  CONCLUIDA: ax.success,
  CANCELADA: ax.textSubtle,
};

const baseChip = {
  display: "inline-flex",
  alignItems: "center",
  gap: 0.75,
  px: 1,
  minHeight: 24,
  borderRadius: 999,
  border: `1px solid ${ax.border}`,
  fontSize: "0.8125rem",
  fontWeight: 700,
  lineHeight: 1.2,
  color: ax.text,
  whiteSpace: "nowrap",
} as const;

/** Estado de atendimento: ponto colorido + texto (a cor nunca é o único sinal). */
export function ChipAtendimento({ status }: { readonly status: StatusAtendimento }) {
  return (
    <Box component="span" sx={baseChip}>
      <Box
        component="span"
        aria-hidden="true"
        sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: COR_ATENDIMENTO[status], flexShrink: 0 }}
      />
      {ROTULO_STATUS_ATENDIMENTO[status]}
    </Box>
  );
}

/** Estado do e-mail: `FALHA` ganha cor de erro e ícone; os demais ficam discretos. */
export function ChipEmail({ status }: { readonly status: StatusEmail }) {
  if (status === "FALHA") {
    return (
      <Box
        component="span"
        sx={{ ...baseChip, bgcolor: ax.dangerTint, borderColor: ax.danger, color: ax.danger }}
      >
        <ErrorOutlineIcon aria-hidden="true" sx={{ fontSize: 16 }} />
        {ROTULO_STATUS_EMAIL[status]}
      </Box>
    );
  }
  return (
    <Box component="span" sx={{ ...baseChip, borderColor: "transparent", px: 0, color: ax.textMuted, fontWeight: 600 }}>
      {ROTULO_STATUS_EMAIL[status]}
    </Box>
  );
}

/** Selo "Novo" (verde elétrico): só para `RECEBIDA`, ainda não atendida. */
export function ChipNovo() {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        px: 1,
        minHeight: 22,
        borderRadius: 999,
        bgcolor: ax.limeSolid,
        color: ax.onLime,
        fontSize: "0.75rem",
        fontWeight: 800,
        lineHeight: 1.2,
      }}
    >
      Novo
    </Box>
  );
}
