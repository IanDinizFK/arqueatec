import type { NoticiaView } from "../../../noticias/noticia-view";
import type { CamposEditor } from "./editorReducer";

/** Converte os campos em edição no modelo que o artigo público renderiza (AC-027-001). */
export function paraNoticiaView(campos: CamposEditor, publicId: string | null): NoticiaView {
  return {
    id: publicId ?? "nova",
    slug: campos.slug,
    tag: campos.tag,
    titulo: campos.titulo,
    resumo: campos.resumo,
    contextoPublicacao: campos.contextoPublicacao,
    dataPublicacao: campos.dataPublicacao ?? new Date().toISOString(),
    capaUrl: campos.capa?.url,
    capaAlt: campos.capa?.alt,
    destino: campos.destino || undefined,
    formato: "DOCUMENTO_V1",
    texto: "",
    documento: campos.conteudo,
    imagensConteudo: new Map(),
  };
}

