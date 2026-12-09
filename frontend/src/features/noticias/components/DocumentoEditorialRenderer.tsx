import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Link, Typography } from "@mui/material";
import { useI18n } from "../../../i18n/useI18n";
import { getLocalizedPath } from "../../../i18n/locales";
import {
  ehLinkExterno,
  hrefPermitido,
  type DocumentoEditorial,
  type Marca,
  type MarcaLink,
  type NoBloco,
  type NoInline,
  type NoLista,
  type NoParagrafo,
} from "../documento-editorial";
import type { ImagemConteudoView } from "../noticia-view";
import {
  estiloCitacao,
  estiloFigura,
  estiloLinkEditorial,
  estiloLista,
  estiloParagrafo,
  estiloParagrafoAninhado,
  estiloTitulo,
  textoSomenteLeitor,
} from "./estilos-artigo";

type Imagens = ReadonlyMap<string, ImagemConteudoView>;

const ehMarcaLink = (marca: Marca): marca is MarcaLink => marca.type === "link";

const LinkDocumento: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => {
  const { locale, t } = useI18n();
  if (!ehLinkExterno(href)) {
    return (
      <Link component={RouterLink} to={getLocalizedPath(href, locale)} underline="always" sx={estiloLinkEditorial}>
        {children}
      </Link>
    );
  }
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" underline="always" sx={estiloLinkEditorial}>
      {children}
      {" "}
      <Box component="span" sx={textoSomenteLeitor}>
        {t("news.opensInNewTab")}
      </Box>
    </Link>
  );
};

const Inline: React.FC<{ no: NoInline }> = ({ no }) => {
  if (no.type === "hardBreak") return <br />;
  let conteudo: React.ReactNode = no.text;
  if (no.marks.some((marca) => marca.type === "bold")) conteudo = <strong>{conteudo}</strong>;
  if (no.marks.some((marca) => marca.type === "italic")) conteudo = <em>{conteudo}</em>;
  const link = no.marks.find(ehMarcaLink);
  if (link && hrefPermitido(link.attrs.href)) {
    conteudo = <LinkDocumento href={link.attrs.href}>{conteudo}</LinkDocumento>;
  }
  return <>{conteudo}</>;
};

const renderInlines = (nos: readonly NoInline[]): React.ReactNode =>
  nos.map((no, indice) => <Inline key={`${no.type}-${indice}`} no={no} />);

const Lista: React.FC<{ lista: NoLista }> = ({ lista }) => {
  const itens = lista.content.map((item, indice) => (
    <Box component="li" key={`item-${indice}`}>
      {item.content.map((filho, posicao) => {
        if (filho.type === "paragraph") {
          return posicao === 0 ? (
            <Box component="span" key={`p-${posicao}`} sx={{ ...estiloParagrafoAninhado, display: "inline" }}>
              {renderInlines(filho.content)}
            </Box>
          ) : (
            <Typography component="p" key={`p-${posicao}`} sx={estiloParagrafoAninhado}>
              {renderInlines(filho.content)}
            </Typography>
          );
        }
        return <Lista key={`lista-${posicao}`} lista={filho} />;
      })}
    </Box>
  ));

  return lista.type === "orderedList" ? (
    <Box component="ol" start={lista.attrs.start} sx={estiloLista}>
      {itens}
    </Box>
  ) : (
    <Box component="ul" sx={estiloLista}>
      {itens}
    </Box>
  );
};

const Figura: React.FC<{ bloco: Extract<NoBloco, { type: "figura" }>; imagens: Imagens }> = ({ bloco, imagens }) => {
  const imagem = imagens.get(bloco.attrs.imagemPublicId);
  if (!imagem) return null;
  return (
    <Box component="figure" sx={estiloFigura}>
      <img
        src={imagem.url}
        alt={bloco.attrs.alt}
        width={imagem.largura}
        height={imagem.altura}
        loading="lazy"
        decoding="async"
      />
      {bloco.attrs.legenda ? <figcaption>{bloco.attrs.legenda}</figcaption> : null}
    </Box>
  );
};

const temTexto = (paragrafo: NoParagrafo): boolean => paragrafo.content.length > 0;

/** Índice do primeiro parágrafo que recebe a letra capitular (precedido apenas por títulos). */
function indiceDaCapitular(blocos: readonly NoBloco[]): number {
  for (let indice = 0; indice < blocos.length; indice += 1) {
    const bloco = blocos[indice];
    if (bloco?.type === "paragraph" && temTexto(bloco)) return indice;
    if (bloco?.type !== "heading") return -1;
  }
  return -1;
}

const Bloco: React.FC<{ bloco: NoBloco; imagens: Imagens; capitular: boolean }> = ({ bloco, imagens, capitular }) => {
  switch (bloco.type) {
    case "paragraph":
      return temTexto(bloco) ? (
        <Typography component="p" sx={estiloParagrafo(capitular)}>
          {renderInlines(bloco.content)}
        </Typography>
      ) : null;
    case "heading":
      return (
        <Typography component={bloco.attrs.level === 2 ? "h2" : "h3"} sx={estiloTitulo(bloco.attrs.level)}>
          {renderInlines(bloco.content)}
        </Typography>
      );
    case "bulletList":
    case "orderedList":
      return <Lista lista={bloco} />;
    case "blockquote":
      return (
        <Box component="blockquote" sx={estiloCitacao}>
          {bloco.content.filter(temTexto).map((paragrafo, indice) => (
            <Typography component="p" key={`q-${indice}`} sx={estiloParagrafoAninhado}>
              {renderInlines(paragrafo.content)}
            </Typography>
          ))}
        </Box>
      );
    case "figura":
      return <Figura bloco={bloco} imagens={imagens} />;
    default:
      // Defesa em profundidade: tipos desconhecidos (fora da união) são ignorados.
      return null;
  }
};

interface DocumentoEditorialRendererProps {
  readonly documento: DocumentoEditorial;
  readonly imagens: Imagens;
}

/**
 * Converte a árvore validada do documento editorial em elementos React semânticos (MUI).
 * Nunca interpreta HTML bruto: todo texto é entregue ao React como nó de texto.
 * Os blocos são filhos diretos do contêiner (`<article>`), sem elemento intermediário.
 */
export const DocumentoEditorialRenderer: React.FC<DocumentoEditorialRendererProps> = ({ documento, imagens }) => {
  const capitular = indiceDaCapitular(documento.content);
  return (
    <>
      {documento.content.map((bloco, indice) => (
        <Bloco key={`${bloco.type}-${indice}`} bloco={bloco} imagens={imagens} capitular={indice === capitular} />
      ))}
    </>
  );
};

export default DocumentoEditorialRenderer;
