import { useEffect, useRef, useState } from "react";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Pagination from "@mui/material/Pagination";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddRounded from "@mui/icons-material/AddRounded";
import { FONTS, ax } from "../../../../theme";
import CardNoticiaV2 from "../../../../components/CardNoticiaV2";
import { resolverUrlImagem } from "../../../noticias/noticia-view";
import {
  alterarEstadoNoticia,
  chavesNoticiasAdmin,
  excluirNoticia,
  listarNoticiasAdmin,
  type AdminNoticiaDto,
  type EstadoEditorial,
} from "../api";
import { ChipEstadoNoticia } from "../ChipEstadoNoticia";
import { DialogConfirmacao } from "../editor/DialogConfirmacao";
import { formatarDataHora } from "../formatacao";
import { limparBackupsExpirados } from "../editor/useBackupLocal";

const ROTA = "/admin/noticias";
const TAMANHO_PAGINA = 20;
const ATRASO_BUSCA_MS = 300;

const ESTADOS: readonly EstadoEditorial[] = ["RASCUNHO", "PUBLICADO", "ARQUIVADO"];
const OPCOES_ESTADO: readonly { readonly valor: "" | EstadoEditorial; readonly texto: string }[] = [
  { valor: "", texto: "Todas" },
  { valor: "RASCUNHO", texto: "Rascunho" },
  { valor: "PUBLICADO", texto: "Publicada" },
  { valor: "ARQUIVADO", texto: "Arquivada" },
];

function lerEstado(params: URLSearchParams): EstadoEditorial | undefined {
  const bruto = params.get("estado");
  return ESTADOS.find((estado) => estado === bruto);
}

function lerPagina(params: URLSearchParams): number {
  const numero = Number.parseInt(params.get("pagina") ?? "1", 10);
  return Number.isFinite(numero) && numero >= 1 ? numero : 1;
}

function escreverParams(q: string, estado: EstadoEditorial | undefined, pagina: number): URLSearchParams {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (estado) params.set("estado", estado);
  if (pagina > 1) params.set("pagina", String(pagina));
  return params;
}

function rotuloPaginacao(
  tipo: "page" | "first" | "last" | "next" | "previous" | "start-ellipsis" | "end-ellipsis",
  pagina: number | null,
  selecionada: boolean,
): string {
  switch (tipo) {
    case "page":
      return selecionada ? `Página ${pagina}, atual` : `Ir para a página ${pagina}`;
    case "first":
      return "Primeira página";
    case "last":
      return "Última página";
    case "next":
      return "Próxima página";
    case "previous":
      return "Página anterior";
    default:
      return "Mais páginas";
  }
}

type AcaoLinha = { readonly tipo: "arquivar" | "excluir"; readonly noticia: AdminNoticiaDto };

interface AcoesProps {
  readonly noticia: AdminNoticiaDto;
  readonly onAcao: (acao: AcaoLinha) => void;
}

function AcoesLinha({ noticia, onAcao }: AcoesProps) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.5 }}>
      <Button
        component={RouterLink}
        to={`${ROTA}/${encodeURIComponent(noticia.publicId)}`}
        aria-label={`Editar notícia: ${noticia.titulo}`}
        sx={{ minHeight: 44, minWidth: 44, fontWeight: 800, color: ax.accentText }}
      >
        Editar
      </Button>
      {noticia.estado === "PUBLICADO" && (
        <Button
          onClick={() => onAcao({ tipo: "arquivar", noticia })}
          aria-label={`Arquivar notícia: ${noticia.titulo}`}
          sx={{ minHeight: 44, minWidth: 44, fontWeight: 700, color: ax.text }}
        >
          Arquivar
        </Button>
      )}
      <Button
        onClick={() => onAcao({ tipo: "excluir", noticia })}
        aria-label={`Excluir notícia: ${noticia.titulo}`}
        sx={{ minHeight: 44, minWidth: 44, fontWeight: 700, color: ax.danger }}
      >
        Apagar
      </Button>
    </Box>
  );
}

function CartoesNoticias({ noticias, onAcao }: { readonly noticias: readonly AdminNoticiaDto[]; readonly onAcao: (a: AcaoLinha) => void }) {
  return (
    <Box component="ul" aria-label="Notícias" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 345px))", justifyContent: "center", gap: 3 }}>
      {noticias.map((noticia) => (
        <Box component="li" key={noticia.publicId} sx={{ minWidth: 0 }}>
          <CardNoticiaV2
            titulo={noticia.titulo || "Sem título"}
            descricao={noticia.resumo}
            tag={noticia.tag}
            data={noticia.dataPublicacao ? formatarDataHora(noticia.dataPublicacao) : undefined}
            imagem={resolverUrlImagem(noticia.imagemUrl)}
            alt={noticia.imagemAlt ?? undefined}
            acoes={<><ChipEstadoNoticia estado={noticia.estado} /><AcoesLinha noticia={noticia} onAcao={onAcao} /></>}
          />
        </Box>
      ))}
    </Box>
  );
}

function CarregandoLista() {
  return (
    <Box role="status" aria-label="Carregando notícias" sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 345px))", justifyContent: "center", gap: 3 }}>
      {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} variant="rounded" height={420} />)}
    </Box>
  );
}

/** Lista de notícias do painel: busca, filtro de estado e paginação na URL, com abrir, arquivar e excluir (AC-027-018). */
export function ListaNoticiasPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();

  const qUrl = params.get("q") ?? "";
  const estado = lerEstado(params);
  const pagina = lerPagina(params);

  const [texto, setTexto] = useState(qUrl);
  const ultimoEnviado = useRef(qUrl);
  const [acao, setAcao] = useState<AcaoLinha | null>(null);
  // Mantém o último alvo para o texto do diálogo não esvaziar durante a animação de saída.
  const [alvoDialogo, setAlvoDialogo] = useState<AcaoLinha | null>(null);
  const abrirAcao = (alvo: AcaoLinha) => {
    setAlvoDialogo(alvo);
    setAcao(alvo);
  };
  const [erroAcao, setErroAcao] = useState<string | undefined>(undefined);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    limparBackupsExpirados();
  }, []);

  // Busca com atraso de 300 ms: só então a URL (e a consulta) muda.
  useEffect(() => {
    const termo = texto.trim();
    if (termo === ultimoEnviado.current) return undefined;
    const temporizador = window.setTimeout(() => {
      ultimoEnviado.current = termo;
      setParams(escreverParams(termo, estado, 1), { replace: true });
    }, ATRASO_BUSCA_MS);
    return () => window.clearTimeout(temporizador);
  }, [texto, estado, setParams]);

  // Voltar/avançar no navegador muda `q` na URL: o campo acompanha.
  useEffect(() => {
    if (qUrl !== ultimoEnviado.current) {
      ultimoEnviado.current = qUrl;
      setTexto(qUrl);
    }
  }, [qUrl]);

  const filtros = { q: qUrl || undefined, estado, page: pagina - 1, size: TAMANHO_PAGINA } as const;
  const consulta = useQuery({
    queryKey: chavesNoticiasAdmin.lista(filtros),
    queryFn: ({ signal }) => listarNoticiasAdmin(filtros, signal),
    placeholderData: keepPreviousData,
  });

  const dados = consulta.data;
  const ativos = qUrl !== "" || estado !== undefined;

  // Excluir o último item de uma página volta para a anterior em vez de mostrar uma lista vazia.
  useEffect(() => {
    if (dados && dados.content.length === 0 && pagina > 1 && dados.totalPages > 0) {
      setParams(escreverParams(qUrl, estado, Math.min(pagina - 1, dados.totalPages)), { replace: true });
    }
  }, [dados, pagina, qUrl, estado, setParams]);

  const concluir = useMutation({
    mutationFn: async (alvo: AcaoLinha) => {
      if (alvo.tipo === "arquivar") {
        await alterarEstadoNoticia(alvo.noticia.publicId, "ARQUIVADO", alvo.noticia.versao);
      } else {
        await excluirNoticia(alvo.noticia.publicId, alvo.noticia.versao);
      }
    },
    onSuccess: async (_dados, alvo) => {
      await queryClient.invalidateQueries({ queryKey: chavesNoticiasAdmin.todas });
      setAcao(null);
      setErroAcao(undefined);
      setAviso(alvo.tipo === "arquivar" ? "Notícia arquivada" : "Notícia excluída");
    },
    onError: (_erro, alvo) => {
      setErroAcao(
        alvo.tipo === "arquivar"
          ? "Não foi possível arquivar a notícia. Tente de novo."
          : "Não foi possível excluir a notícia. Tente de novo.",
      );
    },
  });

  const fecharDialogo = () => {
    setAcao(null);
    setErroAcao(undefined);
  };

  const alterarEstado = (valor: string) => {
    const novo = ESTADOS.find((e) => e === valor);
    setParams(escreverParams(qUrl, novo, 1), { replace: true });
  };

  const limparFiltros = () => {
    ultimoEnviado.current = "";
    setTexto("");
    setParams(new URLSearchParams(), { replace: true });
  };

  let corpo;
  if (consulta.isPending) {
    corpo = <CarregandoLista />;
  } else if (consulta.isError && !dados) {
    corpo = (
      <Alert
        severity="error"
        action={
          <Button color="inherit" onClick={() => void consulta.refetch()} sx={{ minHeight: 44, fontWeight: 800 }}>
            Tentar de novo
          </Button>
        }
      >
        Não foi possível carregar as notícias.
      </Alert>
    );
  } else if (dados && dados.content.length === 0) {
    corpo = (
      <Box sx={{ p: 3, bgcolor: ax.surface, border: `1px dashed ${ax.borderStrong}`, borderRadius: 1.5 }}>
        <Typography sx={{ fontWeight: 800, mb: 0.5 }}>
          {ativos ? "Nenhuma notícia com estes filtros." : "Nenhuma notícia ainda. Escreva a primeira."}
        </Typography>
        {ativos && (
          <>
            <Typography sx={{ color: ax.textMuted }}>Mude a busca ou o estado para ver outras notícias.</Typography>
            <Button onClick={limparFiltros} sx={{ mt: 1, minHeight: 44, px: 0, color: ax.accentText, fontWeight: 800 }}>
              Limpar filtros
            </Button>
          </>
        )}
      </Box>
    );
  } else if (dados) {
    corpo = <CartoesNoticias noticias={dados.content} onAcao={abrirAcao} />;
  }

  const total = dados?.totalElements ?? 0;

  return (
    <>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 2, mb: 3 }}>
        <Typography component="h1" sx={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: "1.75rem", lineHeight: 1.25 }}>
          Notícias
        </Typography>
        <Button
          variant="contained"
          disableElevation
          onClick={() => navigate(`${ROTA}/nova`)}
          startIcon={<AddRounded aria-hidden="true" />}
          sx={{ minHeight: 44, fontWeight: 800, bgcolor: ax.accentSolid, color: ax.onAccent, "&:hover": { bgcolor: ax.accentHover } }}
        >
          Nova notícia
        </Button>
      </Box>

      <Box role="search" aria-label="Filtrar notícias" sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 3 }}>
        <TextField
          type="search"
          label="Buscar por título"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          size="small"
          sx={{ flex: "1 1 260px", maxWidth: 420, "& .MuiInputBase-root": { minHeight: 44 } }}
        />
        <TextField
          select
          label="Estado"
          value={estado ?? ""}
          onChange={(evento) => alterarEstado(evento.target.value)}
          size="small"
          slotProps={{ select: { native: true } }}
          sx={{ flex: "0 1 200px", "& .MuiInputBase-root": { minHeight: 44 } }}
        >
          {OPCOES_ESTADO.map((opcao) => (
            <option key={opcao.valor} value={opcao.valor}>
              {opcao.texto}
            </option>
          ))}
        </TextField>
      </Box>

      <Box aria-busy={consulta.isFetching}>
        {dados && dados.content.length > 0 && (
          <Typography aria-live="polite" sx={{ fontSize: "0.875rem", color: ax.textMuted, mb: 1.5 }}>
            {total === 1 ? "1 notícia" : `${total} notícias`}
            {ativos ? " com estes filtros" : ""}
          </Typography>
        )}
        {corpo}
      </Box>

      {dados && dados.totalPages > 1 && (
        <Pagination
          aria-label="Paginação de notícias"
          count={dados.totalPages}
          page={pagina}
          onChange={(_evento, nova) => setParams(escreverParams(qUrl, estado, nova), { replace: true })}
          getItemAriaLabel={rotuloPaginacao}
          shape="rounded"
          sx={{ mt: 3, "& .MuiPaginationItem-root": { minWidth: 44, minHeight: 44 } }}
        />
      )}

      <DialogConfirmacao
        aberto={acao?.tipo === "arquivar"}
        titulo="Arquivar notícia?"
        descricao={
          <>
            “{alvoDialogo?.noticia.titulo}” sai do site e continua salva no painel.
          </>
        }
        confirmar="Arquivar"
        carregando={concluir.isPending}
        erro={acao?.tipo === "arquivar" ? erroAcao : undefined}
        onConfirmar={() => acao && concluir.mutate(acao)}
        onCancelar={fecharDialogo}
      />
      <DialogConfirmacao
        aberto={acao?.tipo === "excluir"}
        titulo="Excluir notícia?"
        descricao={
          <>
            “{alvoDialogo?.noticia.titulo}” será apagada para sempre
            {alvoDialogo?.noticia.estado === "PUBLICADO" ? " e sai do site agora" : ""}. Esta ação não pode ser desfeita.
          </>
        }
        confirmar="Excluir"
        perigo
        carregando={concluir.isPending}
        erro={acao?.tipo === "excluir" ? erroAcao : undefined}
        onConfirmar={() => acao && concluir.mutate(acao)}
        onCancelar={fecharDialogo}
      />

      <Snackbar
        open={aviso !== null}
        autoHideDuration={5000}
        onClose={() => setAviso(null)}
        message={aviso}
        slotProps={{ content: { role: "status", "aria-live": "polite" } }}
      />
    </>
  );
}
