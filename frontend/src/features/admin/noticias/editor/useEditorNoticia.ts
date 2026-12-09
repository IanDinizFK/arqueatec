import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  alterarEstadoNoticia,
  atualizarNoticia,
  buscarNoticiaAdmin,
  chavesNoticiasAdmin,
  classificarErroNoticia,
  criarNoticia,
  errosDeCampo,
  excluirNoticia,
  type AdminNoticiaDto,
  type EstadoEditorial,
} from "../api";
import { validarNoticia, type Pendencia } from "../validacao";
import { editorReducer, estadoInicial, montarPayload, type EstadoEditor } from "./editorReducer";
import { apagarBackup, lerBackup, useBackupLocal, type BackupNoticia } from "./useBackupLocal";

/** Nomes de campo do backend → nomes usados no editor. */
const CAMPOS_SERVIDOR: Readonly<Record<string, string>> = {
  imagemAlt: "capa.alt",
  imagemPublicId: "capa",
  imagemAltValido: "capa.alt",
  destinoValido: "destino",
  dataPublicacao: "dataPublicacao",
};

function mapearErros(erros: Readonly<Record<string, string>>): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (const [campo, mensagem] of Object.entries(erros)) {
    resultado[CAMPOS_SERVIDOR[campo] ?? campo] = mensagem;
  }
  return resultado;
}

export type ResultadoAcao =
  | { readonly ok: true; readonly noticia?: AdminNoticiaDto }
  | { readonly ok: false; readonly motivo: "pendencias" | "conflito" | "erro" };

export interface ConflitoNoticia {
  readonly servidor: AdminNoticiaDto;
}

/**
 * Estado, persistência e regras do editor (spec 027).
 * O servidor só é chamado em ações explícitas (AC-027-014); digitar apenas atualiza o reducer.
 */
export function useEditorNoticia(publicId: string | null) {
  const queryClient = useQueryClient();
  const [estado, despachar] = useReducer(editorReducer, undefined, estadoInicial);
  const [salvando, setSalvando] = useState(false);
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);
  const [conflito, setConflito] = useState<ConflitoNoticia | null>(null);
  const [backupRecuperavel, setBackupRecuperavel] = useState<BackupNoticia | null>(null);
  const carregado = useRef(false);

  const consulta = useQuery({
    queryKey: chavesNoticiasAdmin.detalhe(publicId ?? "nova"),
    queryFn: ({ signal }) => buscarNoticiaAdmin(publicId as string, signal),
    enabled: publicId !== null,
    staleTime: 0,
    gcTime: 60_000,
  });

  // Carrega a notícia uma única vez e oferece restaurar a cópia local, se houver (AC-027-012).
  useEffect(() => {
    if (carregado.current) return;
    if (publicId === null) {
      carregado.current = true;
      setBackupRecuperavel(lerBackup(null));
      return;
    }
    if (consulta.data) {
      carregado.current = true;
      despachar({ tipo: "carregar", noticia: consulta.data });
      setBackupRecuperavel(lerBackup(publicId));
    }
  }, [publicId, consulta.data]);

  const { backupDisponivel, descarregar } = useBackupLocal(estado.publicId, estado.versao, estado.campos, estado.sujo);

  const restaurarBackup = useCallback(() => {
    if (backupRecuperavel) {
      despachar({ tipo: "restaurar", campos: backupRecuperavel.campos, versaoOrigem: backupRecuperavel.versaoOrigem });
    }
    setBackupRecuperavel(null);
  }, [backupRecuperavel]);

  const descartarBackup = useCallback(() => {
    apagarBackup(estado.publicId);
    setBackupRecuperavel(null);
  }, [estado.publicId]);

  const pendencias = useCallback(
    (modo: "rascunho" | "publicar"): Pendencia[] => validarNoticia(estado.campos, modo),
    [estado.campos],
  );

  const tratarErro = useCallback(
    async (erro: unknown, alvo: EstadoEditor): Promise<ResultadoAcao> => {
      const tipo = classificarErroNoticia(erro);
      if (tipo === "conflito-versao" && alvo.publicId) {
        try {
          const servidor = await buscarNoticiaAdmin(alvo.publicId);
          setConflito({ servidor });
        } catch {
          setMensagemErro("Outra pessoa alterou esta notícia, mas não foi possível carregar a versão atual. Tente de novo.");
        }
        return { ok: false, motivo: "conflito" };
      }
      if (tipo === "conflito-slug") {
        despachar({ tipo: "errosCampo", erros: { ...alvo.errosCampo, slug: "Este endereço já é usado por outra notícia." } });
        return { ok: false, motivo: "erro" };
      }
      if (tipo === "conflito-imagem") {
        setMensagemErro("Uma das imagens não está mais disponível. Envie-a de novo.");
        return { ok: false, motivo: "erro" };
      }
      if (tipo === "validacao") {
        const erros = mapearErros(errosDeCampo(erro));
        despachar({ tipo: "errosCampo", erros });
        setMensagemErro(Object.keys(erros).length > 0 ? "Revise os campos destacados." : "O servidor recusou os dados enviados.");
        return { ok: false, motivo: "erro" };
      }
      setMensagemErro("Não foi possível salvar agora. Suas alterações continuam guardadas neste navegador.");
      return { ok: false, motivo: "erro" };
    },
    [],
  );

  /** Salva no servidor. `estadoAlvo` PUBLICADO publica (a data é preenchida pelo backend). */
  const salvar = useCallback(
    async (estadoAlvo?: EstadoEditorial): Promise<ResultadoAcao> => {
      const alvo = estadoAlvo ?? estado.estadoEditorial;
      const problemas = validarNoticia(estado.campos, alvo === "PUBLICADO" ? "publicar" : "rascunho");
      if (problemas.length > 0) {
        const erros: Record<string, string> = {};
        for (const p of problemas) if (!(p.campo in erros)) erros[p.campo] = p.mensagem;
        despachar({ tipo: "errosCampo", erros });
        return { ok: false, motivo: "pendencias" };
      }
      setSalvando(true);
      setMensagemErro(null);
      const instantaneo = estado;
      try {
        const payload = montarPayload(instantaneo, alvo);
        const noticia =
          instantaneo.publicId && instantaneo.versao !== null
            ? await atualizarNoticia(instantaneo.publicId, instantaneo.versao, payload)
            : await criarNoticia(payload);
        apagarBackup(instantaneo.publicId);
        apagarBackup(noticia.publicId);
        despachar({ tipo: "salvo", noticia, enviado: instantaneo.campos });
        queryClient.setQueryData(chavesNoticiasAdmin.detalhe(noticia.publicId), noticia);
        void queryClient.invalidateQueries({ queryKey: chavesNoticiasAdmin.todas });
        void queryClient.invalidateQueries({ queryKey: ["noticias"] });
        return { ok: true, noticia };
      } catch (erro) {
        descarregar();
        return tratarErro(erro, instantaneo);
      } finally {
        setSalvando(false);
      }
    },
    [estado, queryClient, tratarErro, descarregar],
  );

  const arquivar = useCallback(async (): Promise<ResultadoAcao> => {
    if (!estado.publicId || estado.versao === null) return { ok: false, motivo: "erro" };
    setSalvando(true);
    setMensagemErro(null);
    try {
      const noticia = await alterarEstadoNoticia(estado.publicId, "ARQUIVADO", estado.versao);
      despachar({ tipo: "salvo", noticia });
      void queryClient.invalidateQueries({ queryKey: chavesNoticiasAdmin.todas });
      void queryClient.invalidateQueries({ queryKey: ["noticias"] });
      return { ok: true, noticia };
    } catch (erro) {
      return tratarErro(erro, estado);
    } finally {
      setSalvando(false);
    }
  }, [estado, queryClient, tratarErro]);

  const excluir = useCallback(async (): Promise<ResultadoAcao> => {
    if (!estado.publicId) {
      apagarBackup(null);
      return { ok: true };
    }
    setSalvando(true);
    try {
      await excluirNoticia(estado.publicId, estado.versao ?? undefined);
      apagarBackup(estado.publicId);
      queryClient.removeQueries({ queryKey: chavesNoticiasAdmin.detalhe(estado.publicId) });
      void queryClient.invalidateQueries({ queryKey: chavesNoticiasAdmin.todas });
      void queryClient.invalidateQueries({ queryKey: ["noticias"] });
      return { ok: true };
    } catch (erro) {
      return tratarErro(erro, estado);
    } finally {
      setSalvando(false);
    }
  }, [estado, queryClient, tratarErro]);

  /** "Manter meu texto": adota a versão do servidor e salva os campos locais por cima (AC-027-011). */
  const manterTextoLocal = useCallback(() => {
    if (conflito) {
      despachar({ tipo: "rebasear", noticia: conflito.servidor });
      setConflito(null);
      setMensagemErro(null);
    }
  }, [conflito]);

  /** "Usar versão do servidor": descarta as alterações locais. */
  const usarVersaoServidor = useCallback(() => {
    if (conflito) {
      apagarBackup(conflito.servidor.publicId);
      despachar({ tipo: "carregar", noticia: conflito.servidor });
      setConflito(null);
      setMensagemErro(null);
    }
  }, [conflito]);

  return {
    estado,
    despachar,
    // Só libera o canvas depois que a notícia foi colocada no reducer (o Tiptap lê o conteúdo uma vez).
    carregando: publicId !== null && !consulta.error && estado.publicId !== publicId,
    erroCarregamento: consulta.error,
    recarregar: consulta.refetch,
    salvando,
    mensagemErro,
    limparMensagemErro: () => setMensagemErro(null),
    pendencias,
    salvar,
    arquivar,
    excluir,
    conflito,
    manterTextoLocal,
    usarVersaoServidor,
    backupRecuperavel,
    restaurarBackup,
    descartarBackup,
    backupDisponivel,
    descarregarBackup: descarregar,
  };
}
