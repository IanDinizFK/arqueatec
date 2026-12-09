import { useState, type ReactNode } from "react";
import { Link as RouterLink, useLocation, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { FONTS, ax } from "../../../theme";
import { buscarContato, chavesContatosAdmin, classificarErroContato, OPCOES_CACHE_CONTATOS } from "./api";
import { AcoesContato } from "./AcoesContato";
import { ChipAtendimento, ChipEmail } from "./ChipsEstado";
import { formatarData, formatarDataHora } from "./formatacao";
import { ReenviarEmailButton } from "./ReenviarEmailButton";
import { MENSAGEM_CONFLITO, SeletorEstadoAtendimento } from "./SeletorEstadoAtendimento";
import { ROTA_CONTATOS, ROTULO_MOTIVO, ROTULO_PERFIL, type AdminContatoDto } from "./tipos";

const secaoSx = {
  p: { xs: 2, sm: 3 },
  bgcolor: ax.surface,
  border: `1px solid ${ax.border}`,
  borderRadius: 1.5,
} as const;

function Secao({ id, titulo, children }: { readonly id: string; readonly titulo: string; readonly children: ReactNode }) {
  return (
    <Box component="section" aria-labelledby={id} sx={secaoSx}>
      <Typography id={id} component="h2" sx={{ fontWeight: 800, fontSize: "1.125rem", lineHeight: 1.3, mb: 2 }}>
        {titulo}
      </Typography>
      <Box component="dl" sx={{ m: 0, display: "grid", gap: 1.5 }}>
        {children}
      </Box>
    </Box>
  );
}

function Campo({ rotulo, children }: { readonly rotulo: string; readonly children: ReactNode }) {
  return (
    <Box>
      <Typography component="dt" sx={{ fontSize: "0.875rem", color: ax.textMuted, fontWeight: 600 }}>
        {rotulo}
      </Typography>
      <Typography component="dd" sx={{ m: 0, overflowWrap: "anywhere", color: ax.text }}>
        {children}
      </Typography>
    </Box>
  );
}

function valorOuTraco(valor: string | null | undefined): string {
  return valor && valor.trim() !== "" ? valor : "—";
}

function CabecalhoDetalhe({ voltar, protocolo }: { readonly voltar: string; readonly protocolo?: string }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Button
        component={RouterLink}
        to={voltar}
        startIcon={<ArrowBackIcon aria-hidden="true" />}
        sx={{ minHeight: 44, px: 1, ml: -1, color: ax.accentText, fontWeight: 800 }}
      >
        Voltar para contatos
      </Button>
      <Typography
        component="h1"
        sx={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: "1.75rem", lineHeight: 1.25, mt: 0.5 }}
      >
        Contato
      </Typography>
      {protocolo && (
        <Typography sx={{ color: ax.textMuted, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>
          Protocolo {protocolo}
        </Typography>
      )}
    </Box>
  );
}

function ConteudoAnonimizado({ contato }: { readonly contato: AdminContatoDto }) {
  return (
    <>
      <Alert severity="info" sx={{ mb: 3 }}>
        Dados anonimizados em {formatarData(contato.anonimizadoEm)}. Os dados pessoais deste contato foram removidos.
      </Alert>
      <Box sx={{ display: "grid", gap: 3, maxWidth: 720 }}>
        <Secao id="secao-pedido" titulo="Pedido">
          <Campo rotulo="Perfil">{ROTULO_PERFIL[contato.perfil]}</Campo>
          <Campo rotulo="Motivo">{ROTULO_MOTIVO[contato.motivo]}</Campo>
          <Campo rotulo="Recebido em">{formatarDataHora(contato.recebidoEm)}</Campo>
        </Secao>
        <Secao id="secao-atendimento" titulo="Atendimento">
          <Campo rotulo="Estado do atendimento">
            <ChipAtendimento status={contato.statusAtendimento} />
          </Campo>
          <Campo rotulo="Estado do e-mail">
            <ChipEmail status={contato.statusEmail} />
          </Campo>
        </Secao>
      </Box>
    </>
  );
}

function ConteudoCompleto({ contato, aoConflito }: { readonly contato: AdminContatoDto; readonly aoConflito: () => void }) {
  const nomeCompleto = [contato.nome, contato.sobrenome].filter(Boolean).join(" ");

  return (
    <Box
      sx={{
        display: "grid",
        gap: 3,
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 3fr) minmax(0, 2fr)" },
        alignItems: "start",
      }}
    >
      <Box sx={{ display: "grid", gap: 3 }}>
        <Secao id="secao-solicitante" titulo="Solicitante">
          <Campo rotulo="Nome">{valorOuTraco(nomeCompleto)}</Campo>
          <Campo rotulo="Localização">{valorOuTraco(contato.localizacao)}</Campo>
          <Campo rotulo="E-mail">{valorOuTraco(contato.email)}</Campo>
          <Campo rotulo="Telefone">{valorOuTraco(contato.telefone)}</Campo>
          <Box sx={{ pt: 0.5 }}>
            <AcoesContato
              protocolo={contato.protocolo}
              email={contato.email}
              telefone={contato.telefone}
              anonimizado={false}
            />
          </Box>
        </Secao>

        <Secao id="secao-pedido" titulo="Pedido">
          <Campo rotulo="Perfil">{ROTULO_PERFIL[contato.perfil]}</Campo>
          <Campo rotulo="Motivo">{ROTULO_MOTIVO[contato.motivo]}</Campo>
          <Campo rotulo="Produtos de interesse">
            {contato.produtos.length > 0 ? contato.produtos.join(", ") : "—"}
          </Campo>
          <Campo rotulo="Mensagem">
            <Box component="span" sx={{ whiteSpace: "pre-wrap", display: "block", maxWidth: "70ch" }}>
              {valorOuTraco(contato.mensagem)}
            </Box>
          </Campo>
        </Secao>
      </Box>

      <Box sx={{ display: "grid", gap: 3 }}>
        <Secao id="secao-atendimento" titulo="Atendimento">
          <Box>
            <SeletorEstadoAtendimento
              protocolo={contato.protocolo}
              status={contato.statusAtendimento}
              versao={contato.versao}
              aoConflito={aoConflito}
            />
          </Box>
          <Campo rotulo="Estado do e-mail">
            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5, mt: 0.5 }}>
              <ChipEmail status={contato.statusEmail} />
              <ReenviarEmailButton protocolo={contato.protocolo} statusEmail={contato.statusEmail} />
            </Box>
          </Campo>
          <Campo rotulo="Recebido em">{formatarDataHora(contato.recebidoEm)}</Campo>
        </Secao>

        <Secao id="secao-consentimento" titulo="Consentimento">
          <Campo rotulo="Versão do aviso de privacidade">{valorOuTraco(contato.versaoAviso)}</Campo>
          <Campo rotulo="Consentimento em">{formatarDataHora(contato.consentimentoEm)}</Campo>
          <Campo rotulo="Dados mantidos até">{formatarData(contato.retencaoAte)}</Campo>
        </Secao>
      </Box>
    </Box>
  );
}

/** Detalhe de uma solicitação de contato (AC-028-003, 004, 005, 007). */
export default function DetalheContatoPage() {
  const { protocolo = "" } = useParams<{ protocolo: string }>();
  const { search } = useLocation();
  const voltar = `${ROTA_CONTATOS}${search}`;
  const [conflito, setConflito] = useState(false);

  const consulta = useQuery({
    queryKey: chavesContatosAdmin.detalhe(protocolo),
    queryFn: ({ signal }) => buscarContato(protocolo, signal),
    // 404 é resposta definitiva (inexistente ou anonimizado): sem nova tentativa.
    retry: (tentativas, erro) => classificarErroContato(erro) !== "nao-encontrado" && tentativas < 1,
    retryDelay: 500,
    ...OPCOES_CACHE_CONTATOS,
  });

  const aoConflito = () => {
    setConflito(true);
    void consulta.refetch();
  };

  if (consulta.isPending) {
    return (
      <>
        <CabecalhoDetalhe voltar={voltar} />
        <Box role="status" aria-label="Carregando contato">
          <Skeleton variant="rounded" height={160} sx={{ mb: 3 }} />
          <Skeleton variant="rounded" height={220} />
        </Box>
      </>
    );
  }

  if (consulta.isError) {
    const naoEncontrado = classificarErroContato(consulta.error) === "nao-encontrado";
    return (
      <>
        <CabecalhoDetalhe voltar={voltar} />
        {naoEncontrado ? (
          <Alert severity="info" role="status">
            Contato não encontrado ou anonimizado.
          </Alert>
        ) : (
          <Alert
            severity="error"
            action={
              <Button color="inherit" onClick={() => void consulta.refetch()} sx={{ minHeight: 44, fontWeight: 800 }}>
                Tentar de novo
              </Button>
            }
          >
            Não foi possível carregar este contato.
          </Alert>
        )}
      </>
    );
  }

  const contato = consulta.data;
  const anonimizado = contato.anonimizadoEm !== null;

  return (
    <>
      <CabecalhoDetalhe voltar={voltar} protocolo={contato.protocolo} />
      {conflito && !anonimizado && (
        <Alert severity="warning" onClose={() => setConflito(false)} sx={{ mb: 3 }}>
          {MENSAGEM_CONFLITO}
        </Alert>
      )}
      <Box aria-busy={consulta.isFetching}>
        {anonimizado ? (
          <ConteudoAnonimizado contato={contato} />
        ) : (
          <ConteudoCompleto contato={contato} aoConflito={aoConflito} />
        )}
      </Box>
    </>
  );
}
