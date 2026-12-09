import { ApiClientError } from "../../../../lib/api";

/** Mensagens de falha do envio (spec 016): o que houve e o que fazer. */
export function mensagemErroUpload(erro: unknown): string {
  if (erro instanceof ApiClientError) {
    if (erro.status === 413) return "A imagem é grande demais. Reduza o tamanho do arquivo e tente de novo.";
    if (erro.status === 400) return "Este arquivo não foi aceito. Use uma imagem JPEG, PNG ou WebP.";
    if (erro.status === 401 || erro.status === 403) return "Sua sessão expirou. Entre de novo para enviar a imagem.";
  }
  return "Não foi possível enviar a imagem. Verifique a conexão e tente de novo.";
}
