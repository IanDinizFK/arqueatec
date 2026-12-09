import { useState } from "react";
import { Link as RouterLink, useLocation, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Pagination from "@mui/material/Pagination";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import { FONTS, ax } from "../../../theme";
import { chavesContatosAdmin, listarContatos, OPCOES_CACHE_CONTATOS } from "./api";
import { ChipAtendimento, ChipEmail, ChipNovo } from "./ChipsEstado";
import { ExportarCsvDialog } from "./ExportarCsvDialog";
import { FiltrosContato } from "./FiltrosContato";
import { formatarDataHora, protocoloCurto } from "./formatacao";
import {
  ROTA_CONTATOS,
  ROTULO_MOTIVO,
  ROTULO_PERFIL,
  TAMANHO_PAGINA,
  escreverFiltros,
  lerFiltros,
  lerPagina,
  periodoInvertido,
  temFiltroAtivo,
  type AdminContatoDto,
  type FiltrosListaContatos,
} from "./tipos";

function rotuloPaginacao(tipo: "page" | "first" | "last" | "next" | "previous" | "start-ellipsis" | "end-ellipsis", pagina: number | null, selecionada: boolean): string {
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

const CELULAR = "(max-width:599.95px)";

const celulaSx = { py: 1, px: 1.5, fontSize: "0.875rem", verticalAlign: "top", overflowWrap: "anywhere" } as const;

function destinoDetalhe(contato: AdminContatoDto, busca: string) {
  return { pathname: `${ROTA_CONTATOS}/${encodeURIComponent(contato.protocolo)}`, search: busca };
}

function nomeCompleto(contato: AdminContatoDto): string {
  return [contato.nome, contato.sobrenome].filter(Boolean).join(" ") || "—";
}

function LinkProtocolo({ contato, busca }: { readonly contato: AdminContatoDto; readonly busca: string }) {
  return (
    <Link
      component={RouterLink}
      to={destinoDetalhe(contato, busca)}
      title={contato.protocolo}
      aria-label={`Abrir contato ${protocoloCurto(contato.protocolo)}`}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        minHeight: 44,
        fontWeight: 800,
        color: ax.accentText,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {protocoloCurto(contato.protocolo)}
    </Link>
  );
}

function TabelaContatos({ contatos, busca }: { readonly contatos: readonly AdminContatoDto[]; readonly busca: string }) {
  return (
    <TableContainer sx={{ bgcolor: ax.surface, border: `1px solid ${ax.border}`, borderRadius: 1.5 }}>
      <Table aria-label="Contatos recebidos" size="medium">
        <TableHead>
          <TableRow sx={{ "& th": { fontWeight: 800, fontSize: "0.875rem", color: ax.textMuted, py: 1, px: 1.5 } }}>
            <TableCell>Protocolo</TableCell>
            <TableCell>Recebido em</TableCell>
            <TableCell>Nome</TableCell>
            <TableCell>E-mail</TableCell>
            <TableCell>Perfil</TableCell>
            <TableCell>Motivo</TableCell>
            <TableCell>Atendimento</TableCell>
            <TableCell>E-mail enviado</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {contatos.map((contato) => {
            const nova = contato.statusAtendimento === "RECEBIDA";
            return (
              <TableRow
                key={contato.protocolo}
                hover
                data-novo={nova ? "true" : undefined}
                sx={{
                  minHeight: 52,
                  "& td": { fontWeight: nova ? 700 : 400 },
                  "& td:first-of-type": { boxShadow: `inset 4px 0 0 ${nova ? ax.limeSolid : "transparent"}` },
                }}
              >
                <TableCell sx={celulaSx}>
                  <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.25 }}>
                    <LinkProtocolo contato={contato} busca={busca} />
                    {nova && <ChipNovo />}
                  </Box>
                </TableCell>
                <TableCell sx={{ ...celulaSx, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                  {formatarDataHora(contato.recebidoEm)}
                </TableCell>
                <TableCell sx={celulaSx}>{nomeCompleto(contato)}</TableCell>
                <TableCell sx={celulaSx}>{contato.email ?? "—"}</TableCell>
                <TableCell sx={celulaSx}>{ROTULO_PERFIL[contato.perfil]}</TableCell>
                <TableCell sx={celulaSx}>{ROTULO_MOTIVO[contato.motivo]}</TableCell>
                <TableCell sx={celulaSx}>
                  <ChipAtendimento status={contato.statusAtendimento} />
                </TableCell>
                <TableCell sx={celulaSx}>
                  <ChipEmail status={contato.statusEmail} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function CartoesContatos({ contatos, busca }: { readonly contatos: readonly AdminContatoDto[]; readonly busca: string }) {
  return (
    <Box component="ul" aria-label="Contatos recebidos" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.5 }}>
      {contatos.map((contato) => {
        const nova = contato.statusAtendimento === "RECEBIDA";
        return (
          <Box
            component="li"
            key={contato.protocolo}
            data-novo={nova ? "true" : undefined}
            sx={{
              p: 2,
              bgcolor: ax.surface,
              border: `1px solid ${ax.border}`,
              borderLeft: `4px solid ${nova ? ax.limeSolid : ax.border}`,
              borderRadius: 1.5,
              display: "grid",
              gap: 0.5,
              overflowWrap: "anywhere",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <LinkProtocolo contato={contato} busca={busca} />
                {nova && <ChipNovo />}
              </Box>
              <Typography sx={{ fontSize: "0.875rem", color: ax.textMuted, fontVariantNumeric: "tabular-nums" }}>
                {formatarDataHora(contato.recebidoEm)}
              </Typography>
            </Box>
            <Typography sx={{ fontWeight: nova ? 800 : 700 }}>{nomeCompleto(contato)}</Typography>
            <Typography sx={{ fontSize: "0.875rem", color: ax.textMuted }}>{contato.email ?? "—"}</Typography>
            <Typography sx={{ fontSize: "0.875rem" }}>
              {ROTULO_PERFIL[contato.perfil]}, {ROTULO_MOTIVO[contato.motivo].toLowerCase()}
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, mt: 0.5 }}>
              <ChipAtendimento status={contato.statusAtendimento} />
              <ChipEmail status={contato.statusEmail} />
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

function CarregandoLista({ celular }: { readonly celular: boolean }) {
  return (
    <Box role="status" aria-label="Carregando contatos" sx={{ display: "grid", gap: 1.5 }}>
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} variant="rounded" height={celular ? 132 : 52} />
      ))}
    </Box>
  );
}

/** Lista de solicitações do formulário de contato, com filtros na URL (AC-028-001 e AC-028-002). */
export default function ListaContatosPage() {
  const [params, setParams] = useSearchParams();
  const { search } = useLocation();
  const celular = useMediaQuery(CELULAR);
  const [exportando, setExportando] = useState(false);
  const [baixado, setBaixado] = useState(false);

  const filtros = lerFiltros(params);
  const pagina = lerPagina(params);
  const invertido = periodoInvertido(filtros);
  const ativos = temFiltroAtivo(filtros);

  const consulta = useQuery({
    queryKey: chavesContatosAdmin.lista({ ...filtros, page: pagina, size: TAMANHO_PAGINA }),
    queryFn: ({ signal }) => listarContatos({ ...filtros, page: pagina, size: TAMANHO_PAGINA }, signal),
    enabled: !invertido,
    placeholderData: keepPreviousData,
    ...OPCOES_CACHE_CONTATOS,
  });

  const alterarFiltros = (alteracao: Partial<FiltrosListaContatos>) => {
    setParams(escreverFiltros({ ...filtros, ...alteracao }), { replace: true });
  };
  const limparFiltros = () => setParams(new URLSearchParams(), { replace: true });
  const irParaPagina = (nova: number) => setParams(escreverFiltros(filtros, nova), { replace: true });

  const dados = consulta.data;
  const total = dados?.totalElements ?? 0;

  let corpo;
  if (invertido) {
    corpo = null;
  } else if (consulta.isPending) {
    corpo = <CarregandoLista celular={celular} />;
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
        Não foi possível carregar os contatos.
      </Alert>
    );
  } else if (dados && dados.content.length === 0) {
    corpo = (
      <Box sx={{ p: 3, bgcolor: ax.surface, border: `1px dashed ${ax.borderStrong}`, borderRadius: 1.5 }}>
        <Typography sx={{ fontWeight: 800, mb: 0.5 }}>
          {ativos ? "Nenhum contato com estes filtros." : "Nenhuma solicitação ainda."}
        </Typography>
        <Typography sx={{ color: ax.textMuted }}>
          {ativos
            ? "Mude os filtros ou limpe-os para ver todos os contatos."
            : "Os pedidos enviados pelo formulário do site aparecem aqui."}
        </Typography>
        {ativos && (
          <Button onClick={limparFiltros} sx={{ mt: 1, minHeight: 44, px: 0, color: ax.accentText, fontWeight: 800 }}>
            Limpar filtros
          </Button>
        )}
      </Box>
    );
  } else if (dados) {
    corpo = celular ? (
      <CartoesContatos contatos={dados.content} busca={search} />
    ) : (
      <TabelaContatos contatos={dados.content} busca={search} />
    );
  }

  return (
    <>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          mb: 3,
        }}
      >
        <Typography
          component="h1"
          sx={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: "1.75rem", lineHeight: 1.25 }}
        >
          Contatos
        </Typography>
        <Button
          variant="outlined"
          onClick={() => setExportando(true)}
          disabled={invertido}
          startIcon={<FileDownloadOutlinedIcon aria-hidden="true" />}
          sx={{ minHeight: 44, fontWeight: 800, color: ax.text, borderColor: ax.borderStrong }}
        >
          Exportar CSV
        </Button>
      </Box>

      <FiltrosContato valores={filtros} aoAlterar={alterarFiltros} aoLimpar={limparFiltros} />

      <Box aria-busy={consulta.isFetching}>
        {dados && dados.content.length > 0 && !invertido && (
          <Typography aria-live="polite" sx={{ fontSize: "0.875rem", color: ax.textMuted, mb: 1.5 }}>
            {total === 1 ? "1 contato" : `${total} contatos`}
            {ativos ? " com estes filtros" : ""}
          </Typography>
        )}
        {corpo}
      </Box>

      {dados && dados.totalPages > 1 && !invertido && (
        <Pagination
          aria-label="Paginação de contatos"
          count={dados.totalPages}
          page={pagina + 1}
          onChange={(_, nova) => irParaPagina(nova - 1)}
          getItemAriaLabel={rotuloPaginacao}
          shape="rounded"
          sx={{ mt: 3, "& .MuiPaginationItem-root": { minWidth: 44, minHeight: 44 } }}
        />
      )}

      <ExportarCsvDialog
        open={exportando}
        filtros={filtros}
        aoFechar={() => setExportando(false)}
        aoBaixar={() => setBaixado(true)}
      />
      <Snackbar
        open={baixado}
        autoHideDuration={5000}
        onClose={() => setBaixado(false)}
        message="Arquivo de contatos baixado"
        slotProps={{ content: { role: "status", "aria-live": "polite" } }}
      />
    </>
  );
}
