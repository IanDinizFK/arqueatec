import { useEffect, type ReactNode } from "react";
import { Link as RouterLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { apiClient } from "../../../lib/api";
import { ax, FONTS } from "../../../theme";
import { ADMIN_QUERY_KEY } from "../auth/useAuth";
import { useDefinirContatosNovos } from "../contadores";

/** Campo comum dos envelopes paginados de notícias e contatos (`totalElements`). */
interface PaginaComTotal {
  readonly totalElements: number;
}

const contarRascunhos = () =>
  apiClient<PaginaComTotal>("/admin/noticias", { auth: true, params: { estado: "RASCUNHO", size: 1 } });

const contarContatosRecebidos = () =>
  apiClient<PaginaComTotal>("/admin/contatos", { auth: true, params: { status: "RECEBIDA", size: 1 } });

function plural(quantidade: number, singular: string, pluralizado: string): string {
  return quantidade === 1 ? singular : pluralizado;
}

interface AtalhoProps {
  readonly id: string;
  readonly titulo: string;
  readonly carregando: boolean;
  readonly erro: boolean;
  readonly aoTentarDeNovo: () => void;
  readonly descricao: ReactNode;
  readonly textoVazio: string;
  readonly quantidade: number | undefined;
  readonly destino: string;
  readonly destinoVazio: string;
  readonly acao: string;
  readonly acaoVazia: string;
  /** Destaca "novo, ainda não visto" com o verde elétrico da marca. */
  readonly destaqueNovidade?: boolean;
  readonly mensagemErro: string;
}

function Atalho({
  id,
  titulo,
  carregando,
  erro,
  aoTentarDeNovo,
  descricao,
  textoVazio,
  quantidade,
  destino,
  destinoVazio,
  acao,
  acaoVazia,
  destaqueNovidade = false,
  mensagemErro,
}: AtalhoProps) {
  const vazio = quantidade === 0;
  const comNovidade = destaqueNovidade && quantidade !== undefined && quantidade > 0;

  return (
    <Box
      component="section"
      aria-labelledby={`${id}-titulo`}
      aria-busy={carregando}
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        p: { xs: 3, sm: 4 },
        bgcolor: ax.surface,
        border: `1px solid ${ax.border}`,
        borderTop: `4px solid ${comNovidade ? ax.limeSolid : ax.accentSolid}`,
        borderRadius: 3,
        boxShadow: `0 8px 28px ${ax.shadow}`,
        minHeight: 230,
      }}
    >
      <Typography id={`${id}-titulo`} component="h2" sx={{ fontWeight: 800, fontSize: "1.25rem", lineHeight: 1.3 }}>
        {titulo}
      </Typography>

      <Box sx={{ minHeight: 48 }}>
        {carregando ? (
          <Box role="status" aria-label={`Carregando ${titulo.toLowerCase()}`}>
            <Skeleton variant="text" width="70%" />
            <Skeleton variant="text" width="45%" />
          </Box>
        ) : erro ? (
          <Box role="alert" sx={{ color: ax.danger }}>
            <Typography sx={{ color: "inherit", fontWeight: 700 }}>{mensagemErro}</Typography>
            <Button onClick={aoTentarDeNovo} sx={{ minHeight: 44, px: 0, color: ax.danger, fontWeight: 800 }}>
              Tentar de novo
            </Button>
          </Box>
        ) : (
          <Typography sx={{ color: ax.textMuted, fontVariantNumeric: "tabular-nums", "& strong": { color: ax.text, fontSize: "1.5rem" } }}>
            {vazio ? textoVazio : descricao}
          </Typography>
        )}
      </Box>

      <Button
        component={RouterLink}
        to={vazio ? destinoVazio : destino}
        variant={vazio ? "outlined" : "contained"}
        sx={{
          alignSelf: "flex-start",
          minHeight: 44,
          ...(vazio
            ? { color: ax.text, borderColor: ax.borderStrong }
            : { bgcolor: ax.accentSolid, color: ax.onAccent, "&:hover": { bgcolor: ax.accentHover } }),
        }}
      >
        {vazio ? acaoVazia : acao}
      </Button>
    </Box>
  );
}

/** Página inicial do painel: atalhos para as duas tarefas diárias (AC-025-013). */
export default function AdminInicio() {
  const definirContatosNovos = useDefinirContatosNovos();

  const rascunhos = useQuery({
    queryKey: [...ADMIN_QUERY_KEY, "noticias", "contagem", "RASCUNHO"],
    queryFn: contarRascunhos,
    select: (pagina) => pagina.totalElements,
  });
  const contatos = useQuery({
    queryKey: [...ADMIN_QUERY_KEY, "contatos", "contagem", "RECEBIDA"],
    queryFn: contarContatosRecebidos,
    select: (pagina) => pagina.totalElements,
  });

  const totalContatos = contatos.data;
  useEffect(() => {
    if (totalContatos !== undefined) {
      definirContatosNovos(totalContatos);
    }
  }, [totalContatos, definirContatosNovos]);

  const qtdRascunhos = rascunhos.data;

  return (
    <>
      <Typography sx={{ color: ax.accentText, fontWeight: 800, fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase", mb: 1 }}>Painel de gestão</Typography>
      <Typography
        component="h1"
        sx={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: { xs: "1.75rem", md: "2.25rem" }, lineHeight: 1.25, mb: 1 }}
      >
        Início
      </Typography>
      <Typography sx={{ color: ax.textMuted, mb: 4 }}>Acompanhe as notícias e as solicitações recebidas em um só lugar.</Typography>

      <Box
        sx={{
          display: "grid",
          gap: 3,
          gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
          alignItems: "start",
        }}
      >
        <Atalho
          id="atalho-noticias"
          titulo="Notícias"
          carregando={rascunhos.isPending}
          erro={rascunhos.isError}
          aoTentarDeNovo={() => void rascunhos.refetch()}
          mensagemErro="Não foi possível carregar os rascunhos."
          quantidade={qtdRascunhos}
          descricao={
            <>
              <strong>{qtdRascunhos}</strong>{" "}
              {qtdRascunhos === undefined ? "" : plural(qtdRascunhos, "rascunho aguardando publicação.", "rascunhos aguardando publicação.")}
            </>
          }
          textoVazio="Nenhum rascunho no momento. Escreva a próxima notícia."
          destino="/admin/noticias?estado=RASCUNHO"
          destinoVazio="/admin/noticias"
          acao="Ver rascunhos"
          acaoVazia="Ir para notícias"
        />
        <Atalho
          id="atalho-contatos"
          titulo="Contatos"
          carregando={contatos.isPending}
          erro={contatos.isError}
          aoTentarDeNovo={() => void contatos.refetch()}
          mensagemErro="Não foi possível carregar as solicitações."
          quantidade={totalContatos}
          destaqueNovidade
          descricao={
            <>
              <strong>{totalContatos}</strong>{" "}
              {totalContatos === undefined ? "" : plural(totalContatos, "solicitação recebida para atender.", "solicitações recebidas para atender.")}
            </>
          }
          textoVazio="Nenhuma solicitação nova. Tudo em dia."
          destino="/admin/contatos?status=RECEBIDA"
          destinoVazio="/admin/contatos"
          acao="Atender solicitações"
          acaoVazia="Ir para contatos"
        />
      </Box>
    </>
  );
}
