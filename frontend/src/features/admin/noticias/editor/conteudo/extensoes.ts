import type { Extensions } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Blockquote from "@tiptap/extension-blockquote";
import { ListItem } from "@tiptap/extension-list";
import { hrefPermitido } from "../../../../noticias/documento-editorial";
import { FiguraExtension } from "./figuraExtension";

/**
 * Extensões do corpo restritas ao documento editorial v1 (spec 026, AC-027-005).
 * Tudo o que o esquema não conhece (código, tachado, sublinhado, régua, imagens externas)
 * fica desligado: a colagem de outras fontes perde essa formatação automaticamente (AC-027-006).
 */
export function criarExtensoes(placeholder: string): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3] },
      // Substituídos abaixo por versões com conteúdo restrito ao esquema 026.
      blockquote: false,
      listItem: false,
      code: false,
      codeBlock: false,
      strike: false,
      underline: false,
      horizontalRule: false,
      link: {
        openOnClick: false,
        autolink: false,
        linkOnPaste: false,
        protocols: [],
        defaultProtocol: "https",
        HTMLAttributes: { rel: "noopener noreferrer", target: null },
        isAllowedUri: (url) => hrefPermitido(url),
        shouldAutoLink: () => false,
      },
    }),
    // Citação só com parágrafos e item de lista só com parágrafo + sublistas (sem figuras ou
    // citações aninhadas): o editor não consegue produzir formas que o backend recusaria.
    Blockquote.extend({ content: "paragraph+" }),
    ListItem.extend({ content: "paragraph (bulletList | orderedList)*" }),
    Placeholder.configure({
      placeholder: ({ node }) => (node.type.name === "paragraph" ? placeholder : ""),
      showOnlyCurrent: true,
    }),
    FiguraExtension,
  ];
}
