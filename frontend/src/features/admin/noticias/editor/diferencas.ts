import { textoPlano } from "../../../noticias/documento-editorial";
import type { AdminNoticiaDto } from "../api";
import { camposDaNoticia, type CamposEditor } from "./editorReducer";

export interface DiferencaCampo {
  readonly rotulo: string;
  readonly local: string;
  readonly servidor: string;
}

const resumir = (texto: string, limite = 140) => (texto.length > limite ? `${texto.slice(0, limite)}…` : texto);

/** Lista só os campos que divergem entre a edição local e a versão salva por outra pessoa. */
export function diferencas(local: CamposEditor, servidorDto: AdminNoticiaDto): DiferencaCampo[] {
  const servidor = camposDaNoticia(servidorDto);
  const pares: [string, string, string][] = [
    ["Título", local.titulo, servidor.titulo],
    ["Resumo", local.resumo, servidor.resumo],
    ["Sobre esta publicação", local.contextoPublicacao ?? "", servidor.contextoPublicacao ?? ""],
    ["Tag", local.tag, servidor.tag],
    ["Endereço", local.slug, servidor.slug],
    ["Texto", textoPlano(local.conteudo), textoPlano(servidor.conteudo)],
    ["Capa", local.capa?.alt ?? "Sem capa", servidor.capa?.alt ?? "Sem capa"],
    ["Destino", local.destino, servidor.destino],
  ];
  return pares
    .filter(([, a, b]) => a.trim() !== b.trim())
    .map(([rotulo, a, b]) => ({ rotulo, local: resumir(a), servidor: resumir(b) }));
}

