import { useId, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import CloseRounded from "@mui/icons-material/CloseRounded";
import ErrorOutline from "@mui/icons-material/ErrorOutline";
import { ax } from "../../../../theme";
import { ChipEstadoNoticia } from "../ChipEstadoNoticia";
import { inputLocalParaIso, isoParaInputLocal } from "../formatacao";
import { LIMITES, type Pendencia } from "../validacao";
import type { AcaoEditor, EstadoEditor } from "./editorReducer";

export interface PainelMetadadosProps {
  readonly estado: EstadoEditor;
  readonly despachar: (acao: AcaoEditor) => void;
  readonly pendencias: readonly Pendencia[];
  readonly onFocarCampo: (campo: string) => void;
  readonly aberto: boolean;
  readonly onAlternar: () => void;
  /** Botões de ação, fixos no rodapé do painel. */
  readonly acoes: ReactNode;
}

export const LARGURA_PAINEL = 360;
const CONSULTA_FIXO = "(min-width:1200px)";
const PREFIXO_ENDERECO = "arqueatec.com.br/noticias/";

const DESCRICAO_ESTADO = {
  RASCUNHO: "Só a equipe vê esta notícia.",
  PUBLICADO: "Está no ar, visível a quem visita o site.",
  ARQUIVADO: "Fora do site. Continua salva aqui.",
} as const;

/**
 * Painel lateral recolhível com o que não aparece na página: endereço, tag, data, destino,
 * estado e pendências, mais as ações no rodapé (AC-027-003). Fixo a partir de 1200 px;
 * abaixo disso abre sobre a página. Os ids dos campos seguem `noticia-<campo>`, que é o que
 * os links de pendência usam para devolver o foco.
 */
export function PainelMetadados({
  estado,
  despachar,
  pendencias,
  onFocarCampo,
  aberto,
  onAlternar,
  acoes,
}: PainelMetadadosProps) {
  const fixo = useMediaQuery(CONSULTA_FIXO);
  const idTitulo = useId();
  const idEnderecoCompleto = useId();
  const { campos, errosCampo, estadoEditorial } = estado;

  const erroDe = (campo: string, valor: string): string | undefined =>
    errosCampo[campo] ?? (valor !== "" ? pendencias.find((p) => p.campo === campo)?.mensagem : undefined);

  const erroSlug = erroDe("slug", campos.slug);
  const erroTag = erroDe("tag", campos.tag);
  const erroDestino = erroDe("destino", campos.destino);
  const erroData = errosCampo.dataPublicacao;
  const sugerido = !campos.slugManual && estadoEditorial === "RASCUNHO";

  return (
    <Drawer
      id="painel-metadados"
      variant={fixo ? "persistent" : "temporary"}
      anchor="right"
      open={aberto}
      onClose={onAlternar}
      sx={{
        width: fixo ? (aberto ? LARGURA_PAINEL : 0) : undefined,
        flexShrink: 0,
        transition: "width 200ms ease",
        "& .MuiDrawer-paper": { width: { xs: "min(100%, 360px)", sm: LARGURA_PAINEL }, boxSizing: "border-box", bgcolor: ax.surface, borderLeft: `1px solid ${ax.border}` },
      }}
      slotProps={{ paper: { role: fixo ? "complementary" : "dialog", "aria-labelledby": idTitulo } }}
    >
      <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, px: 2.5, py: 1.5, borderBottom: `1px solid ${ax.border}` }}>
          <Typography id={idTitulo} component="h2" sx={{ fontSize: "1.125rem", fontWeight: 700 }}>
            Detalhes da notícia
          </Typography>
          <IconButton onClick={onAlternar} aria-label="Fechar detalhes da notícia" sx={{ width: 44, height: 44 }}>
            <CloseRounded aria-hidden="true" />
          </IconButton>
        </Box>

        <Box sx={{ flex: 1, overflowY: "auto", px: 2.5, py: 2.5, display: "grid", alignContent: "start", gap: 3 }}>
          <Box sx={{ display: "grid", gap: 0.75 }}>
            <TextField
              id="noticia-slug"
              label="Endereço"
              value={campos.slug}
              onChange={(evento) =>
                despachar({ tipo: "alterarSlug", valor: evento.target.value.toLowerCase().replace(/\s+/g, "-") })
              }
              fullWidth
              size="small"
              error={Boolean(erroSlug)}
              helperText={erroSlug ?? (sugerido ? "Sugerido a partir do título. Você pode editar." : undefined)}
              slotProps={{
                htmlInput: { maxLength: LIMITES.slug, "aria-describedby": [idEnderecoCompleto, erroSlug || sugerido ? "noticia-slug-helper-text" : null].filter(Boolean).join(" ") },
              }}
            />
            <Typography id={idEnderecoCompleto} sx={{ fontSize: "0.8125rem", color: ax.textMuted, overflowWrap: "anywhere" }}>
              Endereço completo: {PREFIXO_ENDERECO}
              <Box component="strong" sx={{ color: ax.text }}>
                {campos.slug || "…"}
              </Box>
            </Typography>
          </Box>

          <TextField
            id="noticia-tag"
            label="Tag"
            value={campos.tag}
            onChange={(evento) => despachar({ tipo: "alterar", campo: "tag", valor: evento.target.value.slice(0, LIMITES.tag) })}
            fullWidth
            size="small"
            error={Boolean(erroTag)}
            helperText={erroTag ?? `${campos.tag.length}/${LIMITES.tag}`}
            slotProps={{ htmlInput: { maxLength: LIMITES.tag } }}
          />

          <Box sx={{ display: "grid", gap: 0.5 }}>
            <TextField
              id="noticia-dataPublicacao"
              label="Data de publicação"
              type="datetime-local"
              value={isoParaInputLocal(campos.dataPublicacao)}
              onChange={(evento) => despachar({ tipo: "alterarData", valor: inputLocalParaIso(evento.target.value) })}
              fullWidth
              size="small"
              error={Boolean(erroData)}
              helperText={erroData ?? (campos.dataPublicacao ? undefined : "Em branco: a data é definida ao publicar.")}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            {campos.dataPublicacao && (
              <Button
                onClick={() => despachar({ tipo: "alterarData", valor: null })}
                sx={{ justifySelf: "start", minHeight: 44, color: ax.accentText, fontWeight: 700 }}
              >
                Limpar data
              </Button>
            )}
          </Box>

          <TextField
            id="noticia-destino"
            label="Link do botão no fim da notícia"
            value={campos.destino}
            onChange={(evento) => despachar({ tipo: "alterar", campo: "destino", valor: evento.target.value.slice(0, LIMITES.destino) })}
            fullWidth
            size="small"
            error={Boolean(erroDestino)}
            helperText={erroDestino ?? "Opcional. Use /página do site ou https://…"}
            slotProps={{ htmlInput: { maxLength: LIMITES.destino, inputMode: "url" } }}
          />

          <Box sx={{ display: "grid", gap: 0.75 }}>
            <Typography component="h3" sx={{ fontSize: "0.875rem", fontWeight: 800, color: ax.textMuted }}>
              Estado
            </Typography>
            <Box>
              <ChipEstadoNoticia estado={estadoEditorial} />
            </Box>
            <Typography sx={{ fontSize: "0.875rem", color: ax.textMuted }}>{DESCRICAO_ESTADO[estadoEditorial]}</Typography>
          </Box>

          <Box component="section" aria-labelledby="painel-pendencias">
            <Typography id="painel-pendencias" component="h3" sx={{ fontSize: "0.875rem", fontWeight: 800, color: ax.textMuted, mb: 0.5 }}>
              {`Pendências (${pendencias.length})`}
            </Typography>
            {pendencias.length === 0 ? (
              <Typography sx={{ fontSize: "0.875rem", color: ax.textMuted }}>
                Nenhuma pendência. A notícia está pronta para publicar.
              </Typography>
            ) : (
              <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 0.5 }}>
                {pendencias.map((pendencia) => (
                  <li key={`${pendencia.campo}-${pendencia.mensagem}`}>
                    <Button
                      onClick={() => onFocarCampo(pendencia.campo)}
                      startIcon={<ErrorOutline aria-hidden="true" sx={{ color: ax.danger }} />}
                      sx={{ width: "100%", justifyContent: "flex-start", textAlign: "left", minHeight: 44, color: ax.text, fontWeight: 600, lineHeight: 1.35 }}
                    >
                      {pendencia.mensagem}
                    </Button>
                  </li>
                ))}
              </Box>
            )}
          </Box>
        </Box>

        <Box sx={{ position: "sticky", bottom: 0, px: 2.5, py: 2, bgcolor: ax.surface, borderTop: `1px solid ${ax.border}` }}>{acoes}</Box>
      </Box>
    </Drawer>
  );
}
