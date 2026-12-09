import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddPhotoAlternateOutlined from "@mui/icons-material/AddPhotoAlternateOutlined";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import SwapHoriz from "@mui/icons-material/SwapHoriz";
import { ax } from "../../../../theme";
import { IDIOMA_CONTEUDO } from "../../../noticias/components/estilos-artigo";
import { resolverUrlImagem } from "../../../noticias/noticia-view";
import { enviarImagem } from "../api";
import { LIMITES } from "../validacao";
import type { CapaEditor } from "./editorReducer";
import { mensagemErroUpload } from "./erroUpload";

export interface CapaEditavelProps {
  readonly capa: CapaEditor | null;
  readonly onDefinir: (capa: CapaEditor | null) => void;
  readonly onAltChange: (alt: string) => void;
  readonly erroAlt?: string;
  /** Modo publicar: o texto alternativo é obrigatório. */
  readonly exigirAlt: boolean;
}

/** Id do campo de texto alternativo da capa (usado pelos links de pendência do painel). */
export const ID_ALT_CAPA = "noticia-capa-alt";

const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"] as const;
const ACCEPT = TIPOS_ACEITOS.join(",");

/** Mesma moldura da capa pública (`NoticiaArtigoView`): altura, raio e sombra. */
const molduraCapa = {
  position: "relative",
  display: "block",
  width: "100%",
  height: { xs: 320, sm: 460, md: 640 },
  borderRadius: "4px 4px 24px 4px",
} as const;

/**
 * Capa da notícia editável no lugar da imagem real (AC-027-007).
 * Sem capa: área com o mesmo formato da pública, botão e arrastar-e-soltar.
 * Com capa: a imagem como o público vê; "Trocar" e "Remover" aparecem em hover/foco.
 */
export function CapaEditavel({ capa, onDefinir, onAltChange, erroAlt, exigirAlt }: CapaEditavelProps) {
  const entradaArquivo = useRef<HTMLInputElement>(null);
  const botaoEscolher = useRef<HTMLButtonElement>(null);
  const campoAlt = useRef<HTMLInputElement>(null);
  const foco = useRef<"alt" | "escolher" | null>(null);
  const requisicao = useRef<AbortController | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const idErroEnvio = useId();

  useEffect(() => () => requisicao.current?.abort(), []);

  // Após enviar: foco na descrição. Após remover: foco no botão de escolher.
  useEffect(() => {
    if (foco.current === "alt" && capa) {
      campoAlt.current?.focus();
      foco.current = null;
    } else if (foco.current === "escolher" && !capa) {
      botaoEscolher.current?.focus();
      foco.current = null;
    }
  }, [capa]);

  const enviar = async (arquivo: File) => {
    if (!TIPOS_ACEITOS.includes(arquivo.type as (typeof TIPOS_ACEITOS)[number])) {
      setErroEnvio("Este arquivo não é uma imagem aceita. Use JPEG, PNG ou WebP.");
      return;
    }
    requisicao.current?.abort();
    const controle = new AbortController();
    requisicao.current = controle;
    setErroEnvio(null);
    setEnviando(true);
    try {
      const imagem = await enviarImagem(arquivo, controle.signal);
      if (controle.signal.aborted) return;
      foco.current = "alt";
      onDefinir({ imagemPublicId: imagem.publicId, url: imagem.url, alt: "" });
    } catch (erro) {
      if (!controle.signal.aborted) setErroEnvio(mensagemErroUpload(erro));
    } finally {
      if (requisicao.current === controle) {
        requisicao.current = null;
        setEnviando(false);
      }
    }
  };

  const aoEscolher = (evento: ChangeEvent<HTMLInputElement>) => {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (arquivo) void enviar(arquivo);
  };

  const aoSoltar = (evento: DragEvent) => {
    evento.preventDefault();
    setArrastando(false);
    const arquivo = evento.dataTransfer.files[0];
    if (arquivo && !enviando) void enviar(arquivo);
  };

  const aoArrastar = (evento: DragEvent) => {
    if (!Array.from(evento.dataTransfer.types).includes("Files")) return;
    evento.preventDefault();
    if (!enviando) setArrastando(true);
  };

  const abrirSeletor = () => entradaArquivo.current?.click();
  const urlCapa = resolverUrlImagem(capa?.url);
  const altPendente = exigirAlt && capa !== null && capa.alt.trim() === "";
  const mensagemAlt = erroAlt ?? (altPendente ? "Descreva a imagem de capa para quem usa leitor de tela." : undefined);

  return (
    <Box sx={{ position: "relative" }}>
      <input
        ref={entradaArquivo}
        type="file"
        accept={ACCEPT}
        hidden
        tabIndex={-1}
        aria-hidden="true"
        data-testid="entrada-capa"
        onChange={aoEscolher}
      />

      <Box
        onDragOver={aoArrastar}
        onDragEnter={aoArrastar}
        onDragLeave={() => setArrastando(false)}
        onDrop={aoSoltar}
        aria-busy={enviando || undefined}
        sx={{
          ...molduraCapa,
          outline: arrastando ? `2px dashed ${ax.accentSolid}` : "2px dashed transparent",
          outlineOffset: 6,
          transition: "outline-color 120ms ease",
          "&:hover, &:focus-within": { outlineColor: ax.accentSolid },
          "&:hover .capa-acoes, &:focus-within .capa-acoes": { opacity: 1 },
        }}
      >
        {capa && urlCapa ? (
          <Box
            component="img"
            src={urlCapa}
            alt={capa.alt}
            lang={IDIOMA_CONTEUDO}
            sx={{
              display: "block",
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center top",
              borderRadius: "inherit",
              boxShadow: `0 28px 70px ${ax.shadow}`,
              opacity: enviando ? 0.5 : 1,
            }}
          />
        ) : (
          <Box
            sx={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 1.5,
              p: 3,
              textAlign: "center",
              borderRadius: "inherit",
              bgcolor: arrastando ? ax.accentTint : ax.inverseSurface,
              color: ax.inverseText,
              boxShadow: `0 28px 70px ${ax.shadow}`,
            }}
          >
            <Button
              ref={botaoEscolher}
              variant="contained"
              disableElevation
              onClick={abrirSeletor}
              disabled={enviando}
              startIcon={<AddPhotoAlternateOutlined aria-hidden="true" />}
              aria-describedby={erroEnvio ? idErroEnvio : undefined}
              sx={{ minHeight: 44, fontWeight: 800, bgcolor: ax.accentSolid, color: ax.onAccent, "&:hover": { bgcolor: ax.accentHover } }}
            >
              Escolher imagem de capa
            </Button>
            <Typography sx={{ fontSize: "0.875rem", color: ax.inverseMuted }}>
              ou arraste um arquivo JPEG, PNG ou WebP até aqui
            </Typography>
          </Box>
        )}

        {capa && (
          <Box
            className="capa-acoes"
            sx={{
              position: "absolute",
              top: 12,
              right: 12,
              display: "flex",
              gap: 1,
              opacity: 0,
              transition: "opacity 120ms ease",
              "@media (hover: none)": { opacity: 1 },
            }}
          >
            <Button
              variant="contained"
              disableElevation
              size="small"
              onClick={abrirSeletor}
              disabled={enviando}
              aria-label="Trocar imagem de capa"
              startIcon={<SwapHoriz aria-hidden="true" />}
              sx={{ minHeight: 44, fontWeight: 800, bgcolor: ax.surface, color: ax.text, "&:hover": { bgcolor: ax.surfaceRaised } }}
            >
              Trocar
            </Button>
            <Button
              variant="contained"
              disableElevation
              size="small"
              onClick={() => {
                foco.current = "escolher";
                setErroEnvio(null);
                onDefinir(null);
              }}
              disabled={enviando}
              aria-label="Remover imagem de capa"
              startIcon={<DeleteOutline aria-hidden="true" />}
              sx={{ minHeight: 44, fontWeight: 800, bgcolor: ax.surface, color: ax.danger, "&:hover": { bgcolor: ax.surfaceRaised } }}
            >
              Remover
            </Button>
          </Box>
        )}

        {enviando && (
          <Box sx={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
            <LinearProgress aria-label="Enviando imagem de capa" />
          </Box>
        )}
      </Box>

      <Typography role="status" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)" }}>
        {enviando ? "Enviando imagem de capa…" : ""}
      </Typography>

      {erroEnvio && (
        <Typography
          id={idErroEnvio}
          role="alert"
          sx={{ mt: 2, px: 1.5, py: 1, borderRadius: "4px", bgcolor: ax.surface, color: ax.danger, fontSize: "0.875rem", fontWeight: 700, textAlign: "left" }}
        >
          {erroEnvio}
        </Typography>
      )}

      {capa && (
        <Box sx={{ position: "relative", mt: 3, p: 1.5, borderRadius: 1, bgcolor: ax.surface, color: ax.text, textAlign: "left" }}>
          <TextField
            id={ID_ALT_CAPA}
            inputRef={campoAlt}
            label="Descrição da imagem de capa"
            value={capa.alt}
            onChange={(evento) => onAltChange(evento.target.value.slice(0, LIMITES.alt))}
            required={exigirAlt}
            fullWidth
            size="small"
            error={Boolean(mensagemAlt)}
            helperText={mensagemAlt ?? `Descreva a imagem para quem usa leitor de tela. ${capa.alt.length}/${LIMITES.alt}`}
            slotProps={{ htmlInput: { maxLength: LIMITES.alt } }}
          />
        </Box>
      )}
    </Box>
  );
}
