import React from "react";
import { Typography } from "@mui/material";
import { separarParagrafos } from "../noticia-content";
import type { NoticiaView } from "../noticia-view";
import { DocumentoEditorialRenderer } from "./DocumentoEditorialRenderer";
import { estiloParagrafo } from "./estilos-artigo";

interface ConteudoNoticiaProps {
  readonly noticia: Pick<NoticiaView, "formato" | "texto" | "documento" | "imagensConteudo">;
}

/**
 * Corpo da notícia. `TEXTO` mantém a separação em parágrafos de sempre (com letra capitular);
 * `DOCUMENTO_V1` é renderizado a partir da árvore validada, sem HTML bruto.
 * Os blocos são filhos diretos do contêiner do artigo.
 */
export const ConteudoNoticia: React.FC<ConteudoNoticiaProps> = ({ noticia }) => {
  if (noticia.formato === "DOCUMENTO_V1") {
    return noticia.documento ? (
      <DocumentoEditorialRenderer documento={noticia.documento} imagens={noticia.imagensConteudo} />
    ) : null;
  }

  return (
    <>
      {separarParagrafos(noticia.texto).map((paragrafo, indice) => (
        <Typography key={`${indice}-${paragrafo}`} component="p" sx={estiloParagrafo(indice === 0)}>
          {paragrafo}
        </Typography>
      ))}
    </>
  );
};

export default ConteudoNoticia;
