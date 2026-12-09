import { useId } from "react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { ax } from "../../../../../theme";
import { estiloFigura } from "../../../../noticias/components/estilos-artigo";
import { resolverUrlImagem } from "../../../../noticias/noticia-view";
import { LIMITES } from "../../validacao";
import { useFiguras } from "./contextoFiguras";

/**
 * Edição de uma figura do corpo dentro do canvas: a imagem aparece como no site
 * e os campos de texto alternativo e legenda ficam logo abaixo (AC-027-007, AC-027-017).
 */
export function FiguraNode({ node, updateAttributes, deleteNode, editor, getPos, selected }: ReactNodeViewProps) {
  const { urls, erros, exigirAlt } = useFiguras();
  const idBase = useId();
  const imagemPublicId = String(node.attrs.imagemPublicId ?? "");
  const alt = String(node.attrs.alt ?? "");
  const legenda = String(node.attrs.legenda ?? "");
  const url = resolverUrlImagem(urls[imagemPublicId]);

  const posicao = typeof getPos === "function" ? getPos() : undefined;
  const indiceBloco = posicao === undefined ? -1 : editor.state.doc.resolve(posicao).index(0);
  const erroServidor = indiceBloco >= 0 ? erros[`conteudo.content[${indiceBloco}].attrs.alt`] : undefined;
  const altPendente = exigirAlt && alt.trim() === "";
  const mensagemAlt = erroServidor ?? (altPendente ? "Descreva esta imagem para quem usa leitor de tela." : undefined);

  const mover = (direcao: -1 | 1) => {
    if (posicao === undefined) return;
    const { state, view } = editor;
    const $pos = state.doc.resolve(posicao);
    const indice = $pos.index();
    const vizinho = direcao === -1 ? $pos.parent.maybeChild(indice - 1) : $pos.parent.maybeChild(indice + 1);
    if (!vizinho) return;
    const tr = state.tr.delete(posicao, posicao + node.nodeSize);
    const destino = direcao === -1 ? posicao - vizinho.nodeSize : posicao + vizinho.nodeSize;
    view.dispatch(tr.insert(destino, node));
  };

  return (
    <NodeViewWrapper
      as="figure"
      data-figura={imagemPublicId}
      contentEditable={false}
      role="group"
      aria-label="Imagem do corpo da notícia"
    >
      <Box sx={estiloFigura}>
      <Box
        sx={{
          position: "relative",
          outline: selected ? `2px solid ${ax.accentSolid}` : "2px solid transparent",
          outlineOffset: 4,
          borderRadius: "4px",
        }}
      >
        {url ? (
          <img src={url} alt={alt} loading="lazy" decoding="async" />
        ) : (
          <Box sx={{ aspectRatio: "16 / 9", bgcolor: ax.surfaceSunken, borderRadius: "4px 4px 24px 4px" }} />
        )}
        {legenda.trim() !== "" && <figcaption>{legenda}</figcaption>}
        <Stack
          direction="row"
          spacing={0.5}
          sx={{ position: "absolute", top: 8, right: 8, bgcolor: ax.surfaceRaised, borderRadius: 1, boxShadow: 1 }}
        >
          <Tooltip title="Mover para cima">
            <span>
              <IconButton sx={{ width: 44, height: 44 }} aria-label="Mover imagem para cima" onClick={() => mover(-1)} disabled={indiceBloco <= 0}>
                <ArrowUpwardIcon fontSize="small" aria-hidden />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Mover para baixo">
            <IconButton sx={{ width: 44, height: 44 }} aria-label="Mover imagem para baixo" onClick={() => mover(1)}>
              <ArrowDownwardIcon fontSize="small" aria-hidden />
            </IconButton>
          </Tooltip>
          <Tooltip title="Remover imagem">
            <IconButton sx={{ width: 44, height: 44 }} aria-label="Remover imagem do corpo" onClick={() => deleteNode()}>
              <DeleteOutlineIcon fontSize="small" aria-hidden />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
      </Box>
      <Stack spacing={1.5} sx={{ mt: -2.5, mb: 4 }}>
        <TextField
          id={`${idBase}-alt`}
          label="Descrição da imagem (texto alternativo)"
          value={alt}
          required
          size="small"
          onChange={(evento) => updateAttributes({ alt: evento.target.value.slice(0, LIMITES.alt) })}
          error={Boolean(mensagemAlt)}
          helperText={mensagemAlt ?? `${alt.length}/${LIMITES.alt}`}
          slotProps={{ htmlInput: { maxLength: LIMITES.alt } }}
        />
        <TextField
          id={`${idBase}-legenda`}
          label="Legenda (opcional)"
          value={legenda}
          size="small"
          onChange={(evento) => updateAttributes({ legenda: evento.target.value.slice(0, LIMITES.legenda) })}
          helperText={`${legenda.length}/${LIMITES.legenda}`}
          slotProps={{ htmlInput: { maxLength: LIMITES.legenda } }}
        />
      </Stack>
    </NodeViewWrapper>
  );
}
