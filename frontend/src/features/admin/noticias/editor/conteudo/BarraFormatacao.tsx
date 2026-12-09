import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Tooltip from "@mui/material/Tooltip";
import AddPhotoAlternateOutlined from "@mui/icons-material/AddPhotoAlternateOutlined";
import FormatBold from "@mui/icons-material/FormatBold";
import FormatItalic from "@mui/icons-material/FormatItalic";
import FormatListBulleted from "@mui/icons-material/FormatListBulleted";
import FormatListNumbered from "@mui/icons-material/FormatListNumbered";
import FormatQuote from "@mui/icons-material/FormatQuote";
import LinkOutlined from "@mui/icons-material/LinkOutlined";
import { ax } from "../../../../../theme";
import { LIMITES } from "../../validacao";
import { DialogLink } from "./DialogLink";

export interface BarraFormatacaoProps {
  readonly editor: Editor | null;
  readonly onInserirImagem: (arquivo: File) => void;
  /** Figuras já no corpo: com 10, o botão de imagem avisa o limite. */
  readonly totalFiguras: number;
}

interface EstadoBarra {
  readonly paragrafo: boolean;
  readonly h2: boolean;
  readonly h3: boolean;
  readonly negrito: boolean;
  readonly italico: boolean;
  readonly lista: boolean;
  readonly listaNumerada: boolean;
  readonly citacao: boolean;
  readonly link: boolean;
  readonly selecaoVazia: boolean;
}

const ESTADO_VAZIO: EstadoBarra = {
  paragrafo: false,
  h2: false,
  h3: false,
  negrito: false,
  italico: false,
  lista: false,
  listaNumerada: false,
  citacao: false,
  link: false,
  selecaoVazia: true,
};

interface ItemBarra {
  readonly id: string;
  readonly rotulo: string;
  readonly dica: string;
  readonly conteudo: ReactNode;
  readonly pressionado?: boolean;
  /** Item de ação (não alterna): sem `aria-pressed`. */
  readonly acao?: boolean;
  readonly indisponivel?: boolean;
  readonly aoAtivar: () => void;
}

/** Separa visualmente: textos de bloco | estilos | listas e citação | link | imagem. */
const INICIO_DE_GRUPO: ReadonlySet<number> = new Set([3, 5, 8, 9]);

const DICA_ATALHOS =
  "Atalhos, com Cmd no lugar de Ctrl no Mac: Ctrl+B negrito, Ctrl+I itálico, Ctrl+K link, " +
  "Ctrl+Alt+2 subtítulo, Ctrl+Alt+3 seção, Ctrl+Shift+8 lista, Ctrl+Shift+7 lista numerada, Ctrl+Shift+B citação. " +
  "Use as setas para percorrer os botões.";

const estiloBotao = (pressionado: boolean, indisponivel: boolean) => ({
  minWidth: 44,
  minHeight: 44,
  px: 1.25,
  borderRadius: 1,
  border: "1px solid",
  borderColor: pressionado ? ax.accentSolid : "transparent",
  bgcolor: pressionado ? ax.accentTint : "transparent",
  color: indisponivel ? ax.textSubtle : ax.text,
  fontSize: "0.9375rem",
  fontWeight: 700,
  gap: 0.75,
  opacity: indisponivel ? 0.7 : 1,
  cursor: indisponivel ? "not-allowed" : "pointer",
  "&:hover": { bgcolor: indisponivel ? "transparent" : pressionado ? ax.accentTint : ax.surfaceSunken },
}) as const;

/**
 * Barra de formatação do corpo (AC-027-005, AC-027-017): `role="toolbar"` com um único item
 * na ordem de tabulação (setas percorrem), `aria-pressed` nos que alternam e atalhos descritos
 * para leitores de tela. Só oferece recursos do documento editorial v1.
 */
export function BarraFormatacao({ editor, onInserirImagem, totalFiguras }: BarraFormatacaoProps) {
  const idDica = useId();
  const entradaImagem = useRef<HTMLInputElement>(null);
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);
  const [ativo, setAtivo] = useState(0);
  const [dialogLink, setDialogLink] = useState(false);
  const [hrefAtual, setHrefAtual] = useState<string | undefined>(undefined);

  const estado =
    useEditorState({
      editor,
      selector: ({ editor: instancia }): EstadoBarra => {
        if (!instancia) return ESTADO_VAZIO;
        const emLista = instancia.isActive("bulletList") || instancia.isActive("orderedList");
        const emCitacao = instancia.isActive("blockquote");
        return {
          paragrafo: instancia.isActive("paragraph") && !emLista && !emCitacao,
          h2: instancia.isActive("heading", { level: 2 }),
          h3: instancia.isActive("heading", { level: 3 }),
          negrito: instancia.isActive("bold"),
          italico: instancia.isActive("italic"),
          lista: instancia.isActive("bulletList"),
          listaNumerada: instancia.isActive("orderedList"),
          citacao: emCitacao,
          link: instancia.isActive("link"),
          selecaoVazia: instancia.state.selection.empty,
        };
      },
    }) ?? ESTADO_VAZIO;

  const limiteDeImagens = totalFiguras >= LIMITES.figuras;
  const semEditor = editor === null;
  const linkIndisponivel = semEditor || (estado.selecaoVazia && !estado.link);

  const abrirLink = useCallback(() => {
    if (!editor || editor.isDestroyed) return;
    if (editor.state.selection.empty && !editor.isActive("link")) return;
    const href = editor.getAttributes("link").href;
    setHrefAtual(typeof href === "string" ? href : undefined);
    setDialogLink(true);
  }, [editor]);

  // Ctrl/Cmd+K abre o diálogo de link com o foco no corpo.
  useEffect(() => {
    if (!editor || editor.isDestroyed) return undefined;
    let dom: HTMLElement | null = null;
    try {
      dom = editor.view.dom;
    } catch {
      return undefined;
    }
    const aoTeclar = (evento: globalThis.KeyboardEvent) => {
      if ((evento.ctrlKey || evento.metaKey) && !evento.altKey && !evento.shiftKey && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        abrirLink();
      }
    };
    dom.addEventListener("keydown", aoTeclar);
    return () => dom.removeEventListener("keydown", aoTeclar);
  }, [editor, abrirLink]);

  const comando = (executar: (cadeia: ReturnType<Editor["chain"]>) => ReturnType<Editor["chain"]>) => () => {
    if (editor) executar(editor.chain().focus()).run();
  };

  const itens: readonly ItemBarra[] = [
    {
      id: "paragrafo",
      rotulo: "Parágrafo",
      dica: "Parágrafo (Ctrl+Alt+0)",
      conteudo: "Parágrafo",
      pressionado: estado.paragrafo,
      indisponivel: semEditor,
      aoAtivar: comando((c) => c.setParagraph()),
    },
    {
      id: "subtitulo",
      rotulo: "Subtítulo",
      dica: "Subtítulo (Ctrl+Alt+2)",
      conteudo: "Subtítulo",
      pressionado: estado.h2,
      indisponivel: semEditor,
      aoAtivar: comando((c) => c.toggleHeading({ level: 2 })),
    },
    {
      id: "secao",
      rotulo: "Seção",
      dica: "Seção (Ctrl+Alt+3)",
      conteudo: "Seção",
      pressionado: estado.h3,
      indisponivel: semEditor,
      aoAtivar: comando((c) => c.toggleHeading({ level: 3 })),
    },
    {
      id: "negrito",
      rotulo: "Negrito",
      dica: "Negrito (Ctrl+B)",
      conteudo: <FormatBold aria-hidden="true" />,
      pressionado: estado.negrito,
      indisponivel: semEditor,
      aoAtivar: comando((c) => c.toggleBold()),
    },
    {
      id: "italico",
      rotulo: "Itálico",
      dica: "Itálico (Ctrl+I)",
      conteudo: <FormatItalic aria-hidden="true" />,
      pressionado: estado.italico,
      indisponivel: semEditor,
      aoAtivar: comando((c) => c.toggleItalic()),
    },
    {
      id: "lista",
      rotulo: "Lista",
      dica: "Lista (Ctrl+Shift+8)",
      conteudo: <FormatListBulleted aria-hidden="true" />,
      pressionado: estado.lista,
      indisponivel: semEditor,
      aoAtivar: comando((c) => c.toggleBulletList()),
    },
    {
      id: "lista-numerada",
      rotulo: "Lista numerada",
      dica: "Lista numerada (Ctrl+Shift+7)",
      conteudo: <FormatListNumbered aria-hidden="true" />,
      pressionado: estado.listaNumerada,
      indisponivel: semEditor,
      aoAtivar: comando((c) => c.toggleOrderedList()),
    },
    {
      id: "citacao",
      rotulo: "Citação",
      dica: "Citação (Ctrl+Shift+B)",
      conteudo: <FormatQuote aria-hidden="true" />,
      pressionado: estado.citacao,
      indisponivel: semEditor,
      aoAtivar: comando((c) => c.toggleBlockquote()),
    },
    {
      id: "link",
      rotulo: "Link",
      dica: linkIndisponivel && !semEditor ? "Selecione um trecho do texto para criar o link" : "Link (Ctrl+K)",
      conteudo: <LinkOutlined aria-hidden="true" />,
      pressionado: estado.link,
      indisponivel: linkIndisponivel,
      aoAtivar: abrirLink,
    },
    {
      id: "imagem",
      rotulo: "Inserir imagem",
      dica: limiteDeImagens ? "Limite de 10 imagens no texto" : "Inserir imagem no texto",
      conteudo: (
        <>
          <AddPhotoAlternateOutlined aria-hidden="true" />
          <span>Imagem</span>
        </>
      ),
      acao: true,
      indisponivel: semEditor || limiteDeImagens,
      aoAtivar: () => entradaImagem.current?.click(),
    },
  ];

  const mover = (para: number) => {
    const total = itens.length;
    const destino = ((para % total) + total) % total;
    setAtivo(destino);
    botoes.current[destino]?.focus();
  };

  const aoTeclar = (evento: KeyboardEvent, indice: number) => {
    switch (evento.key) {
      case "ArrowRight":
        evento.preventDefault();
        mover(indice + 1);
        break;
      case "ArrowLeft":
        evento.preventDefault();
        mover(indice - 1);
        break;
      case "Home":
        evento.preventDefault();
        mover(0);
        break;
      case "End":
        evento.preventDefault();
        mover(itens.length - 1);
        break;
      default:
    }
  };

  return (
    <Box
      role="toolbar"
      aria-label="Formatação do texto"
      aria-orientation="horizontal"
      aria-describedby={idDica}
      sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.5 }}
    >
      <Box id={idDica} component="span" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
        {DICA_ATALHOS}
      </Box>

      {itens.map((item, indice) => (
        <Tooltip key={item.id} title={item.dica} describeChild enterDelay={500}>
          <ButtonBase
            ref={(no: HTMLButtonElement | null) => {
              botoes.current[indice] = no;
            }}
            type="button"
            tabIndex={indice === ativo ? 0 : -1}
            aria-label={item.rotulo}
            aria-pressed={item.acao ? undefined : Boolean(item.pressionado)}
            aria-disabled={item.indisponivel || undefined}
            data-barra-item={item.id}
            onFocus={() => setAtivo(indice)}
            onKeyDown={(evento) => aoTeclar(evento, indice)}
            onClick={() => {
              if (!item.indisponivel) item.aoAtivar();
            }}
            sx={{
              ...estiloBotao(Boolean(item.pressionado), Boolean(item.indisponivel)),
              ...(INICIO_DE_GRUPO.has(indice) ? { ml: { sm: 1 } } : {}),
            }}
          >
            {item.conteudo}
          </ButtonBase>
        </Tooltip>
      ))}

      <input
        ref={entradaImagem}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        tabIndex={-1}
        aria-hidden="true"
        data-testid="entrada-imagem-corpo"
        onChange={(evento) => {
          const arquivo = evento.target.files?.[0];
          evento.target.value = "";
          if (arquivo && !limiteDeImagens) onInserirImagem(arquivo);
        }}
      />

      <DialogLink
        aberto={dialogLink}
        hrefAtual={hrefAtual}
        onCancelar={() => {
          setDialogLink(false);
          editor?.commands.focus();
        }}
        onAplicar={(href) => {
          setDialogLink(false);
          editor?.chain().focus().extendMarkRange("link").setLink({ href }).run();
        }}
        onRemover={() => {
          setDialogLink(false);
          editor?.chain().focus().extendMarkRange("link").unsetLink().run();
        }}
      />
    </Box>
  );
}
