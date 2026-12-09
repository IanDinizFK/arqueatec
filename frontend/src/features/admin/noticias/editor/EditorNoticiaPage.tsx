import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { Editor } from "@tiptap/react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import { CONTEXTO_PUBLICACAO_PADRAO } from "../../../noticias/noticia-view";
import TuneIcon from "@mui/icons-material/Tune";
import { ax } from "../../../../theme";
import { NoticiaArtigoView } from "../../../noticias/components/NoticiaArtigoView";
import { enviarImagem } from "../api";
import { LIMITES } from "../validacao";
import { useNoIndex } from "../../useNoIndex";
import { AcoesNoticia } from "./AcoesNoticia";
import { BarraPreVisualizacao } from "./BarraPreVisualizacao";
import { CampoTextoInPlace } from "./CampoTextoInPlace";
import { CanvasPreVisualizacao } from "./CanvasPreVisualizacao";
import { CapaEditavel } from "./CapaEditavel";
import { DialogConflito } from "./DialogConflito";
import { PainelMetadados } from "./PainelMetadados";
import { PreviaCard } from "./PreviaCard";
import { BarraFormatacao } from "./conteudo/BarraFormatacao";
import { EditorConteudo } from "./conteudo/EditorConteudo";
import { listarFiguras } from "./conteudo/normalizarDocumento";
import { paraNoticiaView } from "./paraNoticiaView";
import { useEditorNoticia } from "./useEditorNoticia";
import { useProtecaoSaida } from "./useProtecaoSaida";

const MENSAGENS_SUCESSO = {
  salvar: "Alterações salvas",
  publicar: "Notícia publicada",
  arquivar: "Notícia arquivada",
} as const;

/**
 * Editor "página viva" (spec 027): a notícia é editada sobre o mesmo layout do site público,
 * com metadados e ações num painel lateral. O servidor só é chamado em ações explícitas.
 */
export default function EditorNoticiaPage() {
  useNoIndex();
  const { publicId: parametro } = useParams<{ publicId: string }>();
  const publicId = parametro ?? null;
  const navigate = useNavigate();
  const editorNoticia = useEditorNoticia(publicId);
  const { estado, despachar } = editorNoticia;
  const idDicaCorpo = useId();

  const [editorTiptap, setEditorTiptap] = useState<Editor | null>(null);
  // No celular o painel é modal: começa fechado para não cobrir a notícia.
  const [painelAberto, setPainelAberto] = useState(
    () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(min-width: 1200px)").matches,
  );
  const [largura, setLargura] = useState<"celular" | "desktop">("desktop");
  const [tema, setTema] = useState<"claro" | "escuro">("claro");
  const [modo, setModo] = useState<"artigo" | "card">("artigo");
  const [aviso, setAviso] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [exigirAlt, setExigirAlt] = useState(false);
  const [enviandoImagem, setEnviandoImagem] = useState(false);
  // Chave do editor do corpo: muda quando o conteúdo é substituído por inteiro (carregar/restaurar/conflito).
  const [geracaoConteudo, setGeracaoConteudo] = useState(0);

  // Após excluir, a saída não deve ser bloqueada pelo aviso de alterações não salvas.
  const [saindo, setSaindo] = useState(false);
  const blocker = useProtecaoSaida(estado.sujo && !saindo, editorNoticia.descarregarBackup);

  useEffect(() => {
    if (saindo) navigate("/admin/noticias", { replace: true });
  }, [saindo, navigate]);

  const { pendencias } = editorNoticia;
  const pendenciasPublicar = useMemo(() => pendencias("publicar"), [pendencias]);
  const totalFiguras = listarFiguras(estado.campos.conteudo).length;
  const noticiaView = useMemo(() => paraNoticiaView(estado.campos, estado.publicId), [estado.campos, estado.publicId]);

  const focarCampo = useCallback(
    (campo: string) => {
      const corpo = /^conteudo\.content\[(\d+)\]/.exec(campo);
      if (corpo && editorTiptap) {
        const indice = Number(corpo[1]);
        let posicao = 0;
        editorTiptap.state.doc.forEach((_no, deslocamento, i) => {
          if (i === indice) posicao = deslocamento;
        });
        editorTiptap.commands.setNodeSelection(posicao);
        const dom = editorTiptap.view.nodeDOM(posicao);
        if (dom instanceof HTMLElement) {
          dom.scrollIntoView({ block: "center" });
          dom.querySelector<HTMLInputElement>("input")?.focus();
        }
        return;
      }
      const ids: Record<string, string> = {
        titulo: "noticia-titulo",
        resumo: "noticia-resumo",
        conteudo: "noticia-corpo",
        "capa.alt": "noticia-capa-alt",
      };
      const alvo = document.getElementById(ids[campo] ?? `noticia-${campo}`);
      if (campo === "conteudo") {
        editorTiptap?.commands.focus();
      } else {
        alvo?.focus();
      }
      alvo?.scrollIntoView({ block: "center" });
    },
    [editorTiptap],
  );

  const concluir = useCallback((tipo: keyof typeof MENSAGENS_SUCESSO) => {
    setSucesso(MENSAGENS_SUCESSO[tipo]);
  }, []);

  // Depois de criar, troca a rota para a notícia salva. Roda após o commit do estado "salvo",
  // para que a proteção de saída já veja `sujo = false` (review B-027-2).
  useEffect(() => {
    if (!publicId && estado.publicId && !estado.sujo) {
      navigate(`/admin/noticias/${estado.publicId}`, { replace: true });
    }
  }, [publicId, estado.publicId, estado.sujo, navigate]);

  const salvar = useCallback(async () => {
    const resultado = await editorNoticia.salvar();
    if (resultado.ok) concluir("salvar");
    else if (resultado.motivo === "pendencias") setPainelAberto(true);
  }, [editorNoticia, concluir]);

  const publicar = useCallback(async () => {
    setExigirAlt(true);
    const resultado = await editorNoticia.salvar("PUBLICADO");
    if (resultado.ok) concluir("publicar");
    else if (resultado.motivo === "pendencias") setPainelAberto(true);
  }, [editorNoticia, concluir]);

  const arquivar = useCallback(async () => {
    const resultado = await editorNoticia.arquivar();
    if (resultado.ok) concluir("arquivar");
  }, [editorNoticia, concluir]);

  const excluir = useCallback(async () => {
    const resultado = await editorNoticia.excluir();
    if (resultado.ok) {
      setSaindo(true);
    }
  }, [editorNoticia]);

  const inserirImagem = useCallback(
    async (arquivo: File) => {
      if (!editorTiptap) return;
      if (totalFiguras >= LIMITES.figuras) {
        setAviso("O texto aceita no máximo 10 imagens.");
        return;
      }
      setEnviandoImagem(true);
      try {
        const imagem = await enviarImagem(arquivo);
        despachar({ tipo: "registrarFigura", publicId: imagem.publicId, url: imagem.url });
        editorTiptap.chain().focus().inserirFigura({ imagemPublicId: imagem.publicId }).run();
        setAviso("Imagem inserida. Descreva-a no campo abaixo da foto.");
      } catch {
        setAviso("Não foi possível enviar a imagem. Use JPEG, PNG ou WebP de até 5 MB.");
      } finally {
        setEnviandoImagem(false);
      }
    },
    [editorTiptap, totalFiguras, despachar],
  );

  if (editorNoticia.carregando) {
    return (
      <Box role="status" aria-label="Carregando notícia" sx={{ minHeight: "60vh", display: "grid", placeItems: "center" }}>
        <CircularProgress />
      </Box>
    );
  }

  if (editorNoticia.erroCarregamento) {
    return (
      <Box sx={{ p: 3, maxWidth: 640 }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => void editorNoticia.recarregar()}>
              Tentar de novo
            </Button>
          }
        >
          Não foi possível abrir esta notícia.
        </Alert>
      </Box>
    );
  }

  const erros = estado.errosCampo;
  const acoes = (
    <AcoesNoticia
      estadoEditorial={estado.estadoEditorial}
      existe={estado.publicId !== null}
      sujo={estado.sujo}
      salvando={editorNoticia.salvando || enviandoImagem}
      pendenciasPublicar={pendenciasPublicar.length}
      onSalvar={() => void salvar()}
      onPublicar={() => void publicar()}
      onArquivar={() => void arquivar()}
      onExcluir={() => void excluir()}
    />
  );

  const artigo = (
    <NoticiaArtigoView
      noticia={noticiaView}
      slots={{
        contextoPublicacao: (
          <TextField
            id="noticia-contextoPublicacao"
            label="Sobre esta publicação"
            value={estado.campos.contextoPublicacao ?? CONTEXTO_PUBLICACAO_PADRAO}
            onChange={(evento) => despachar({ tipo: "alterar", campo: "contextoPublicacao", valor: evento.target.value })}
            multiline fullWidth size="small"
            helperText={`${(estado.campos.contextoPublicacao ?? CONTEXTO_PUBLICACAO_PADRAO).length}/600 · Deixe vazio para ocultar`}
            slotProps={{ htmlInput: { maxLength: 600 } }}
          />
        ),
        titulo: (
          <CampoTextoInPlace
            id="noticia-titulo"
            rotulo="Título"
            variante="titulo"
            valor={estado.campos.titulo}
            limite={LIMITES.titulo}
            placeholder="Clique para escrever o título"
            erro={erros.titulo}
            onChange={(valor) => despachar({ tipo: "alterar", campo: "titulo", valor })}
          />
        ),
        resumo: (
          <CampoTextoInPlace
            id="noticia-resumo"
            rotulo="Resumo"
            variante="resumo"
            valor={estado.campos.resumo}
            limite={LIMITES.resumo}
            placeholder="Escreva um resumo de uma ou duas frases"
            erro={erros.resumo}
            onChange={(valor) => despachar({ tipo: "alterar", campo: "resumo", valor })}
          />
        ),
        capa: (
          <CapaEditavel
            capa={estado.campos.capa}
            onDefinir={(capa) => despachar({ tipo: "definirCapa", capa })}
            onAltChange={(alt) => despachar({ tipo: "alterarAltCapa", alt })}
            erroAlt={erros["capa.alt"]}
            exigirAlt={exigirAlt}
          />
        ),
        corpo: (
          <Box id="noticia-corpo">
            <Typography id={idDicaCorpo} sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)" }}>
              Use a barra de formatação acima do texto. Atalhos: Ctrl+B negrito, Ctrl+I itálico, Ctrl+K link,
              Ctrl+Alt+2 subtítulo, Ctrl+Alt+3 seção.
            </Typography>
            <EditorConteudo
              key={geracaoConteudo}
              conteudoInicial={estado.campos.conteudo}
              onChange={(conteudo) => despachar({ tipo: "alterarConteudo", conteudo })}
              figuras={{ urls: estado.campos.urlsFiguras, erros, exigirAlt }}
              erro={erros.conteudo}
              onAviso={setAviso}
              onEditorPronto={setEditorTiptap}
              idDescricao={idDicaCorpo}
            />
          </Box>
        ),
      }}
    />
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100%", bgcolor: ax.bgAlt }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="h1" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)" }}>
          {estado.publicId ? "Editar notícia" : "Nova notícia"}
        </Typography>
        <Box sx={{ position: "sticky", top: 0, zIndex: 2, bgcolor: ax.surface, borderBottom: `1px solid ${ax.border}` }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, pr: 2 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <BarraPreVisualizacao
                largura={largura}
                tema={tema}
                modo={modo}
                onLargura={setLargura}
                onTema={setTema}
                onModo={setModo}
              />
            </Box>
            <Button
              variant={painelAberto ? "outlined" : "contained"}
              startIcon={<TuneIcon aria-hidden />}
              onClick={() => setPainelAberto((aberto) => !aberto)}
              aria-expanded={painelAberto}
              aria-controls="painel-metadados"
              sx={{ minHeight: 44, flexShrink: 0 }}
            >
              Detalhes
              {pendenciasPublicar.length > 0 ? ` (${pendenciasPublicar.length})` : ""}
            </Button>
          </Box>
          {modo === "artigo" && (
            <Box sx={{ px: 2, pb: 1 }}>
              <BarraFormatacao
                editor={editorTiptap}
                onInserirImagem={(arquivo) => void inserirImagem(arquivo)}
                totalFiguras={totalFiguras}
              />
            </Box>
          )}
        </Box>

        <Box sx={{ px: { xs: 1, sm: 2 }, pt: 2 }}>
          {editorNoticia.backupRecuperavel && (
            <Alert
              severity="info"
              sx={{ mb: 2 }}
              action={
                <>
                  <Button
                    color="inherit"
                    onClick={() => {
                      editorNoticia.restaurarBackup();
                      setGeracaoConteudo((g) => g + 1);
                    }}
                  >
                    Restaurar
                  </Button>
                  <Button color="inherit" onClick={editorNoticia.descartarBackup}>
                    Descartar
                  </Button>
                </>
              }
            >
              Encontramos alterações não salvas de{" "}
              {new Date(editorNoticia.backupRecuperavel.salvoEm).toLocaleString("pt-BR", {
                dateStyle: "short",
                timeStyle: "short",
              })}
              .
            </Alert>
          )}
          {!editorNoticia.backupDisponivel && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Este navegador não permite guardar uma cópia local. Salve com frequência.
            </Alert>
          )}
          {editorNoticia.mensagemErro && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={editorNoticia.limparMensagemErro}>
              {editorNoticia.mensagemErro}
            </Alert>
          )}
        </Box>

        <CanvasPreVisualizacao largura={largura} tema={tema}>
          {modo === "artigo" ? artigo : <PreviaCard campos={estado.campos} />}
        </CanvasPreVisualizacao>
      </Box>

      <PainelMetadados
        estado={estado}
        despachar={despachar}
        pendencias={pendenciasPublicar}
        onFocarCampo={focarCampo}
        aberto={painelAberto}
        onAlternar={() => setPainelAberto((aberto) => !aberto)}
        acoes={acoes}
      />

      <DialogConflito
        aberto={editorNoticia.conflito !== null}
        local={estado.campos}
        servidor={editorNoticia.conflito?.servidor ?? null}
        onManterMeuTexto={editorNoticia.manterTextoLocal}
        onUsarVersaoServidor={() => {
          editorNoticia.usarVersaoServidor();
          setGeracaoConteudo((g) => g + 1);
        }}
      />

      <Dialog open={blocker.state === "blocked"} onClose={() => blocker.reset?.()} aria-labelledby="sair-titulo">
        <DialogTitle id="sair-titulo">Sair sem salvar?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Há alterações não salvas nesta notícia. Uma cópia fica guardada neste navegador por 7 dias.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => blocker.proceed?.()} color="inherit" sx={{ minHeight: 44 }}>
            Sair mesmo assim
          </Button>
          <Button onClick={() => blocker.reset?.()} variant="contained" autoFocus sx={{ minHeight: 44 }}>
            Continuar editando
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={sucesso !== null}
        autoHideDuration={4000}
        onClose={() => setSucesso(null)}
        message={sucesso}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      />
      <Snackbar
        open={aviso !== null}
        autoHideDuration={6000}
        onClose={() => setAviso(null)}
        message={aviso}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      />
    </Box>
  );
}
