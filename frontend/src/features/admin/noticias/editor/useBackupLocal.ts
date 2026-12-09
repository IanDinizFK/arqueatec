import { useCallback, useEffect, useRef, useState } from "react";
import type { CamposEditor } from "./editorReducer";

/**
 * Cópia local das alterações não salvas (spec 027, AC-027-012).
 *
 * Contém apenas conteúdo editorial (sem tokens nem dados pessoais) e expira em 7 dias.
 * Todo acesso ao storage é protegido: navegação privada ou storage cheio não quebram o editor.
 */

export const PREFIXO_BACKUP = "arq-admin-noticia:";
export const TTL_BACKUP_MS = 7 * 24 * 60 * 60 * 1000;
const ATRASO_MS = 2_000;
const INTERVALO_MAXIMO_MS = 5_000;
const VERSAO_FORMATO = 1;

export interface BackupNoticia {
  readonly v: typeof VERSAO_FORMATO;
  readonly versaoOrigem: number | null;
  readonly salvoEm: number;
  readonly campos: CamposEditor;
}

export function chaveBackup(publicId: string | null): string {
  return `${PREFIXO_BACKUP}${publicId ?? "nova"}`;
}

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function lerBackup(publicId: string | null, agora = Date.now()): BackupNoticia | null {
  const local = storage();
  if (!local) return null;
  try {
    const bruto = local.getItem(chaveBackup(publicId));
    if (!bruto) return null;
    const backup = JSON.parse(bruto) as BackupNoticia;
    if (backup?.v !== VERSAO_FORMATO || typeof backup.salvoEm !== "number" || !backup.campos) {
      local.removeItem(chaveBackup(publicId));
      return null;
    }
    if (agora - backup.salvoEm > TTL_BACKUP_MS) {
      local.removeItem(chaveBackup(publicId));
      return null;
    }
    return backup;
  } catch {
    return null;
  }
}

/** Grava a cópia. Retorna `false` se o storage estiver indisponível. */
export function gravarBackup(publicId: string | null, versaoOrigem: number | null, campos: CamposEditor, agora = Date.now()): boolean {
  const local = storage();
  if (!local) return false;
  try {
    const backup: BackupNoticia = { v: VERSAO_FORMATO, versaoOrigem, salvoEm: agora, campos };
    local.setItem(chaveBackup(publicId), JSON.stringify(backup));
    return true;
  } catch {
    return false;
  }
}

export function apagarBackup(publicId: string | null): void {
  try {
    storage()?.removeItem(chaveBackup(publicId));
  } catch {
    // Storage indisponível: nada a apagar.
  }
}

/** Remove cópias expiradas de qualquer notícia (executado ao abrir o painel de notícias). */
export function limparBackupsExpirados(agora = Date.now()): void {
  const local = storage();
  if (!local) return;
  try {
    const chaves: string[] = [];
    for (let i = 0; i < local.length; i += 1) {
      const chave = local.key(i);
      if (chave?.startsWith(PREFIXO_BACKUP)) chaves.push(chave);
    }
    for (const chave of chaves) {
      try {
        const backup = JSON.parse(local.getItem(chave) ?? "null") as BackupNoticia | null;
        if (!backup || typeof backup.salvoEm !== "number" || agora - backup.salvoEm > TTL_BACKUP_MS) {
          local.removeItem(chave);
        }
      } catch {
        local.removeItem(chave);
      }
    }
  } catch {
    // Storage indisponível.
  }
}

/**
 * Grava a cópia com atraso de 2 s após a última alteração e, durante digitação contínua,
 * no máximo a cada 5 s. Expõe se o backup está disponível para a interface avisar.
 */
export function useBackupLocal(publicId: string | null, versaoOrigem: number | null, campos: CamposEditor, sujo: boolean) {
  const [disponivel, setDisponivel] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ultimaGravacao = useRef(0);
  const pendente = useRef({ publicId, versaoOrigem, campos });
  pendente.current = { publicId, versaoOrigem, campos };

  const gravarAgora = useCallback(() => {
    const atual = pendente.current;
    ultimaGravacao.current = Date.now();
    setDisponivel(gravarBackup(atual.publicId, atual.versaoOrigem, atual.campos));
  }, []);

  useEffect(() => {
    if (!sujo) {
      return undefined;
    }
    if (timer.current) clearTimeout(timer.current);
    const desdeUltima = Date.now() - ultimaGravacao.current;
    const atraso = desdeUltima >= INTERVALO_MAXIMO_MS - ATRASO_MS ? Math.min(ATRASO_MS, Math.max(0, INTERVALO_MAXIMO_MS - desdeUltima)) : ATRASO_MS;
    timer.current = setTimeout(gravarAgora, atraso);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [campos, sujo, gravarAgora]);

  /** Grava imediatamente (ex.: antes de sair ou quando a sessão expira). */
  const descarregar = useCallback(() => {
    if (sujo) gravarAgora();
  }, [sujo, gravarAgora]);

  return { backupDisponivel: disponivel, descarregar };
}
