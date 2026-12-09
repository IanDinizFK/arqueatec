import { useId } from "react";
import { Link as RouterLink } from "react-router-dom";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArticleOutlined from "@mui/icons-material/ArticleOutlined";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import DesktopWindowsOutlined from "@mui/icons-material/DesktopWindowsOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import SmartphoneOutlined from "@mui/icons-material/SmartphoneOutlined";
import ViewAgendaOutlined from "@mui/icons-material/ViewAgendaOutlined";
import type { ReactNode } from "react";
import { ax } from "../../../../theme";

export type LarguraPrevia = "celular" | "desktop";
export type TemaPrevia = "claro" | "escuro";
export type ModoPrevia = "artigo" | "card";

export interface BarraPreVisualizacaoProps {
  readonly largura: LarguraPrevia;
  readonly tema: TemaPrevia;
  readonly modo: ModoPrevia;
  readonly onLargura: (valor: LarguraPrevia) => void;
  readonly onTema: (valor: TemaPrevia) => void;
  readonly onModo: (valor: ModoPrevia) => void;
}

const estiloBotao = {
  minHeight: 44,
  px: 1.5,
  gap: 0.75,
  textTransform: "none",
  fontWeight: 700,
  color: ax.text,
  borderColor: ax.borderStrong,
  "&.Mui-selected": { bgcolor: ax.accentTint, color: ax.text, boxShadow: `inset 0 0 0 1px ${ax.accentSolid}` },
  "&.Mui-selected:hover": { bgcolor: ax.accentTint },
} as const;

interface GrupoProps<T extends string> {
  readonly rotulo: string;
  readonly valor: T;
  readonly opcoes: readonly { readonly valor: T; readonly texto: string; readonly icone: ReactNode }[];
  readonly onChange: (valor: T) => void;
}

function Grupo<T extends string>({ rotulo, valor, opcoes, onChange }: GrupoProps<T>) {
  const id = useId();
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <Typography id={id} sx={{ fontSize: "0.875rem", fontWeight: 700, color: ax.textMuted }}>
        {rotulo}
      </Typography>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={valor}
        aria-labelledby={id}
        onChange={(_evento, novo: T | null) => {
          if (novo !== null) onChange(novo);
        }}
      >
        {opcoes.map((opcao) => (
          <ToggleButton key={opcao.valor} value={opcao.valor} sx={estiloBotao}>
            {opcao.icone}
            {opcao.texto}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}

/** Barra acima da página: voltar à lista e escolher largura, tema e o que visualizar (AC-027-015/016). */
export function BarraPreVisualizacao({ largura, tema, modo, onLargura, onTema, onModo }: BarraPreVisualizacaoProps) {
  return (
    <Box
      role="group"
      aria-label="Opções de visualização"
      sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: { xs: 1, md: 3 }, px: { xs: 1, sm: 2 }, py: 1 }}
    >
      <Link
        component={RouterLink}
        to="/admin/noticias"
        aria-label="Voltar para Notícias"
        underline="hover"
        sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, minHeight: 44, pr: 1, color: ax.text, fontWeight: 700 }}
      >
        <ArrowBackRounded aria-hidden="true" fontSize="small" />
        Notícias
      </Link>

      <Grupo<LarguraPrevia>
        rotulo="Largura"
        valor={largura}
        onChange={onLargura}
        opcoes={[
          { valor: "celular", texto: "Celular", icone: <SmartphoneOutlined aria-hidden="true" fontSize="small" /> },
          { valor: "desktop", texto: "Desktop", icone: <DesktopWindowsOutlined aria-hidden="true" fontSize="small" /> },
        ]}
      />
      <Grupo<TemaPrevia>
        rotulo="Tema"
        valor={tema}
        onChange={onTema}
        opcoes={[
          { valor: "claro", texto: "Claro", icone: <LightModeOutlined aria-hidden="true" fontSize="small" /> },
          { valor: "escuro", texto: "Escuro", icone: <DarkModeOutlined aria-hidden="true" fontSize="small" /> },
        ]}
      />
      <Grupo<ModoPrevia>
        rotulo="Mostrar"
        valor={modo}
        onChange={onModo}
        opcoes={[
          { valor: "artigo", texto: "Artigo", icone: <ArticleOutlined aria-hidden="true" fontSize="small" /> },
          { valor: "card", texto: "Card", icone: <ViewAgendaOutlined aria-hidden="true" fontSize="small" /> },
        ]}
      />
    </Box>
  );
}
