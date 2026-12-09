import { mergeAttributes, Node, ReactNodeViewRenderer } from "@tiptap/react";
import { FiguraNode } from "./FiguraNode";

export interface AtributosFigura {
  readonly imagemPublicId: string;
  readonly alt: string;
  readonly legenda: string;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    figura: {
      /** Insere uma imagem do corpo (já enviada pela spec 016) na posição do cursor. */
      inserirFigura: (attrs: Pick<AtributosFigura, "imagemPublicId">) => ReturnType;
    };
  }
}

/**
 * Nó `figura` do documento editorial v1 (spec 026): imagem do corpo com texto alternativo
 * obrigatório e legenda opcional. É atômico: o conteúdo é editado pelos campos do NodeView.
 *
 * Só reconhece `<figure data-figura>` na colagem, que é o HTML que o próprio editor copia;
 * `<img>` de fontes externas é descartado (o backend valida a existência da imagem).
 */
export const FiguraExtension = Node.create({
  name: "figura",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      imagemPublicId: { default: "", parseHTML: (el) => el.getAttribute("data-figura") ?? "" },
      alt: { default: "", parseHTML: (el) => el.getAttribute("data-alt") ?? "" },
      legenda: { default: "", parseHTML: (el) => el.getAttribute("data-legenda") ?? "" },
    };
  },

  parseHTML() {
    return [{ tag: "figure[data-figura]" }];
  },

  renderHTML({ HTMLAttributes }) {
    const { imagemPublicId, alt, legenda, ...resto } = HTMLAttributes as Record<string, string>;
    return [
      "figure",
      mergeAttributes(resto, { "data-figura": imagemPublicId, "data-alt": alt, "data-legenda": legenda }),
    ];
  },

  addCommands() {
    return {
      inserirFigura:
        ({ imagemPublicId }) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { imagemPublicId, alt: "", legenda: "" } }),
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(FiguraNode);
  },
});
