import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { ax } from "../../../theme";
import {
  MOTIVOS,
  PERFIS,
  ROTULO_MOTIVO,
  ROTULO_PERFIL,
  ROTULO_STATUS_ATENDIMENTO,
  ROTULO_STATUS_EMAIL,
  STATUS_ATENDIMENTO,
  STATUS_EMAIL,
  periodoInvertido,
  temFiltroAtivo,
  type FiltrosListaContatos,
} from "./tipos";

interface Props {
  readonly valores: FiltrosListaContatos;
  readonly aoAlterar: (alteracao: Partial<FiltrosListaContatos>) => void;
  readonly aoLimpar: () => void;
}

const campoSx = {
  "& .MuiInputBase-root": { minHeight: 44, bgcolor: ax.surface },
} as const;

interface OpcaoSelect {
  readonly valor: string;
  readonly rotulo: string;
}

function CampoSelect({
  id,
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: {
  readonly id: string;
  readonly rotulo: string;
  readonly valor: string;
  readonly opcoes: readonly OpcaoSelect[];
  readonly aoMudar: (valor: string) => void;
}) {
  return (
    <TextField
      select
      id={id}
      label={rotulo}
      value={valor}
      size="small"
      onChange={(e) => aoMudar(e.target.value)}
      sx={campoSx}
      slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
    >
      <MenuItem value="" sx={{ minHeight: 44 }}>
        Todos
      </MenuItem>
      {opcoes.map((o) => (
        <MenuItem key={o.valor} value={o.valor} sx={{ minHeight: 44 }}>
          {o.rotulo}
        </MenuItem>
      ))}
    </TextField>
  );
}

/** Filtros da lista de contatos (AC-028-002). Os valores vivem na URL; este componente só edita. */
export function FiltrosContato({ valores, aoAlterar, aoLimpar }: Props) {
  const invertido = periodoInvertido(valores);

  return (
    <Box
      component="form"
      role="search"
      aria-label="Filtros de contatos"
      onSubmit={(e) => e.preventDefault()}
      sx={{
        display: "grid",
        gap: 2,
        gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" },
        alignItems: "start",
        mb: 3,
      }}
    >
      <CampoSelect
        id="filtro-status"
        rotulo="Estado do atendimento"
        valor={valores.status ?? ""}
        opcoes={STATUS_ATENDIMENTO.map((s) => ({ valor: s, rotulo: ROTULO_STATUS_ATENDIMENTO[s] }))}
        aoMudar={(v) => aoAlterar({ status: STATUS_ATENDIMENTO.find((s) => s === v) })}
      />
      <CampoSelect
        id="filtro-email"
        rotulo="Estado do e-mail"
        valor={valores.emailStatus ?? ""}
        opcoes={STATUS_EMAIL.map((s) => ({ valor: s, rotulo: ROTULO_STATUS_EMAIL[s] }))}
        aoMudar={(v) => aoAlterar({ emailStatus: STATUS_EMAIL.find((s) => s === v) })}
      />
      <CampoSelect
        id="filtro-motivo"
        rotulo="Motivo"
        valor={valores.motivo ?? ""}
        opcoes={MOTIVOS.map((m) => ({ valor: m, rotulo: ROTULO_MOTIVO[m] }))}
        aoMudar={(v) => aoAlterar({ motivo: MOTIVOS.find((m) => m === v) })}
      />
      <CampoSelect
        id="filtro-perfil"
        rotulo="Perfil"
        valor={valores.perfil ?? ""}
        opcoes={PERFIS.map((p) => ({ valor: p, rotulo: ROTULO_PERFIL[p] }))}
        aoMudar={(v) => aoAlterar({ perfil: PERFIS.find((p) => p === v) })}
      />
      <TextField
        id="filtro-de"
        type="date"
        label="Recebidos a partir de"
        value={valores.de ?? ""}
        size="small"
        onChange={(e) => aoAlterar({ de: e.target.value || undefined })}
        sx={campoSx}
        slotProps={{ inputLabel: { shrink: true } }}
      />
      <TextField
        id="filtro-ate"
        type="date"
        label="Recebidos até"
        value={valores.ate ?? ""}
        size="small"
        error={invertido}
        helperText={invertido ? "A data final deve ser igual ou posterior à data inicial." : undefined}
        onChange={(e) => aoAlterar({ ate: e.target.value || undefined })}
        sx={campoSx}
        slotProps={{ inputLabel: { shrink: true } }}
      />
      {temFiltroAtivo(valores) && (
        <Box sx={{ gridColumn: "1 / -1" }}>
          <Button onClick={aoLimpar} sx={{ minHeight: 44, color: ax.accentText, fontWeight: 800 }}>
            Limpar filtros
          </Button>
        </Box>
      )}
    </Box>
  );
}
