import { useEffect, useMemo, useRef } from "react";
import { EditorContent, useEditor, type Editor, type JSONContent } from "@tiptap/react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { SystemStyleObject } from "@mui/system";
import type { Theme } from "@mui/material/styles";
import { ax } from "../../../../../theme";
import type { DocumentoEditorial } from "../../../../noticias/documento-editorial";
import {
  estiloCitacao,
  estiloLinkEditorial,
  estiloLista,
  estiloParagrafo,
  estiloParagrafoAninhado,
  estiloTitulo,
} from "../../../../noticias/components/estilos-artigo";
import { criarExtensoes } from "./extensoes";
import { normalizarDocumento } from "./normalizarDocumento";
import { FigurasContext, type ContextoFiguras } from "./contextoFiguras";

export interface EditorConteudoProps {
  /** Documento inicial. Para trocar o conteúdo por completo (restaurar/recarregar), mude a `key`. */
  readonly conteudoInicial: DocumentoEditorial;
  readonly onChange: (documento: DocumentoEditorial) => void;
  readonly figuras: ContextoFiguras;
  /** Mensagem de erro geral do corpo (ex.: "Escreva o corpo da notícia."). */
  readonly erro?: string;
  /** Avisos não bloqueantes (ex.: imagem colada descartada). */
  readonly onAviso?: (mensagem: string) => void;
  /** Recebe a instância do editor para a barra de formatação. */
  readonly onEditorPronto?: (editor: Editor | null) => void;
  readonly idDescricao?: string;
}

const s = (estilo: unknown) => estilo as SystemStyleObject<Theme>;

/**
 * Corpo da notícia editável no próprio lugar onde aparece na página (AC-027-002/005).
 * Os estilos são os mesmos do artigo público (`estilos-artigo.ts`), então o que se vê
 * aqui é o que vai ao ar (AC-027-001). Digitar não chama o servidor (AC-027-004).
 */
export function EditorConteudo({
  conteudoInicial,
  onChange,
  figuras,
  erro,
  onAviso,
  onEditorPronto,
  idDescricao,
}: EditorConteudoProps) {
  const extensoes = useMemo(() => criarExtensoes("Escreva o texto da notícia…"), []);
  const callbacks = useRef({ onChange, onAviso });
  useEffect(() => {
    callbacks.current = { onChange, onAviso };
  });

  const editor = useEditor({
    extensions: extensoes,
    // Tipos readonly do documento são compatíveis em runtime com o JSONContent do Tiptap.
    content: conteudoInicial as unknown as JSONContent,
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        "aria-label": "Corpo da notícia",
        "aria-multiline": "true",
        role: "textbox",
        ...(idDescricao ? { "aria-describedby": idDescricao } : {}),
        ...(erro ? { "aria-invalid": "true" } : {}),
      },
      handlePaste: (_view, evento) => {
        const html = evento.clipboardData?.getData("text/html") ?? "";
        const temArquivo = Array.from(evento.clipboardData?.files ?? []).some((f) => f.type.startsWith("image/"));
        if (temArquivo || /<img[\s>]/i.test(html)) {
          callbacks.current.onAviso?.("Imagens coladas não entram no texto. Use o botão Inserir imagem.");
        }
        return false;
      },
      handleDrop: (_view, evento) => {
        const temArquivo = Array.from(evento.dataTransfer?.files ?? []).length > 0;
        if (temArquivo) {
          callbacks.current.onAviso?.("Para incluir uma foto no texto, use o botão Inserir imagem.");
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: instancia }) => {
      callbacks.current.onChange(normalizarDocumento(instancia.getJSON()));
    },
  });

  useEffect(() => {
    onEditorPronto?.(editor);
    return () => onEditorPronto?.(null);
  }, [editor, onEditorPronto]);

  useEffect(() => {
    editor?.setOptions({
      editorProps: {
        ...editor.options.editorProps,
        attributes: {
          "aria-label": "Corpo da notícia",
          "aria-multiline": "true",
          role: "textbox",
          ...(idDescricao ? { "aria-describedby": idDescricao } : {}),
          ...(erro ? { "aria-invalid": "true" } : {}),
        },
      },
    });
  }, [editor, erro, idDescricao]);

  return (
    <FigurasContext.Provider value={figuras}>
      <Box
        sx={{
          position: "relative",
          borderRadius: "4px",
          outline: erro ? `2px solid ${ax.danger}` : "2px dashed transparent",
          outlineOffset: 8,
          transition: "outline-color 120ms ease",
          "&:hover": { outlineColor: erro ? ax.danger : ax.accentSolid },
          "&:focus-within": { outline: `2px solid ${erro ? ax.danger : ax.accentSolid}` },
          "& .ProseMirror": { outline: "none", minHeight: "12rem" },
          "& .ProseMirror > p": s(estiloParagrafo(false)),
          "& .ProseMirror > p:first-of-type": s(estiloParagrafo(true)),
          "& .ProseMirror h2": s(estiloTitulo(2)),
          "& .ProseMirror h3": s(estiloTitulo(3)),
          "& .ProseMirror ul, & .ProseMirror ol": s(estiloLista),
          "& .ProseMirror li > p, & .ProseMirror blockquote > p": s(estiloParagrafoAninhado),
          "& .ProseMirror blockquote": s(estiloCitacao),
          "& .ProseMirror a": s(estiloLinkEditorial),
          "& .ProseMirror p.is-editor-empty:first-of-type::before": {
            content: "attr(data-placeholder)",
            float: "left",
            height: 0,
            pointerEvents: "none",
            color: ax.textSubtle,
          },
        }}
      >
        <EditorContent editor={editor} />
      </Box>
      {erro && (
        <Typography role="alert" variant="body2" sx={{ mt: 1.5, color: ax.danger }}>
          {erro}
        </Typography>
      )}
    </FigurasContext.Provider>
  );
}
