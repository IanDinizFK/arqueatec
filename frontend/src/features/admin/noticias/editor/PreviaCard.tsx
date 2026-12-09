import { useMemo } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CardNoticiaV2 from "../../../../components/CardNoticiaV2";
import { useI18n } from "../../../../i18n/useI18n";
import { ax } from "../../../../theme";
import { formatarDataNoticia } from "../../../noticias/noticia-content";
import { resolverUrlImagem } from "../../../noticias/noticia-view";
import type { CamposEditor } from "./editorReducer";

export interface PreviaCardProps {
  readonly campos: CamposEditor;
}

/**
 * Card da notícia como aparece na página inicial e na lista (AC-027-016): o mesmo
 * `CardNoticiaV2` com os dados em edição. Sem `slug` nem `href`, o card não navega.
 */
export function PreviaCard({ campos }: PreviaCardProps) {
  const { formatDate } = useI18n();
  const capa = campos.capa;
  // Sem data definida, o servidor usa o momento da publicação; a prévia mostra hoje.
  const hoje = useMemo(() => new Date().toISOString(), []);
  const data = formatarDataNoticia({ dataPublicacao: campos.dataPublicacao ?? hoje }, formatDate);

  return (
    <Box sx={{ bgcolor: ax.bg, color: ax.text, px: 2, py: { xs: 5, sm: 8 }, display: "grid", justifyItems: "center", gap: 3 }}>
      <CardNoticiaV2
        titulo={campos.titulo.trim() || "Título da notícia"}
        descricao={campos.resumo.trim() || "O resumo aparece aqui."}
        tag={campos.tag.trim() || undefined}
        data={data}
        imagem={resolverUrlImagem(capa?.url)}
        alt={capa?.alt.trim() || undefined}
      />
      <Typography sx={{ maxWidth: 345, fontSize: "0.875rem", color: ax.textMuted, textAlign: "center" }}>
        É assim que a notícia aparece na página inicial e na lista de notícias.
      </Typography>
    </Box>
  );
}
