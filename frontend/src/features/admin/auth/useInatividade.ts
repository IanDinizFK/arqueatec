import { useCallback, useEffect, useRef, useState } from "react";
import { CANAL_ADMIN } from "./session";

/** Tempo sem atividade até o logout automático (AC-025-011). */
export const LIMITE_INATIVIDADE_MS = 30 * 60_000;
/** Momento do aviso: 1 minuto antes do logout. */
export const AVISO_INATIVIDADE_MS = 29 * 60_000;
/** Intervalo mínimo entre eventos contínuos (movimento, rolagem) e entre avisos às outras abas. */
const INTERVALO_ATIVIDADE_MS = 5_000;

const EVENTOS_ATIVIDADE = ["pointerdown", "pointermove", "keydown", "scroll", "wheel", "touchstart"] as const;

export interface UseInatividadeOptions {
  /** Chamado uma vez quando o limite é atingido (deve encerrar a sessão). */
  readonly aoExpirar: () => void;
  readonly limiteMs?: number;
  readonly avisoMs?: number;
}

export interface UseInatividadeResultado {
  /** `true` entre o aviso e o logout. */
  readonly aviso: boolean;
  /** Ação explícita "Continuar conectado": zera o contador e avisa as outras abas. */
  continuar(): void;
}

/**
 * Logout por inatividade com aviso (AC-025-011). Atividade em qualquer aba do painel mantém
 * todas conectadas, via `BroadcastChannel`. O cálculo usa o relógio (`Date.now`), então abas em
 * segundo plano, cujos timers o navegador atrasa, expiram corretamente ao voltar.
 * Durante o aviso, só o botão "Continuar conectado" (ou atividade em outra aba) renova a sessão,
 * para que um movimento acidental do mouse não esconda o aviso.
 */
export function useInatividade({
  aoExpirar,
  limiteMs = LIMITE_INATIVIDADE_MS,
  avisoMs = AVISO_INATIVIDADE_MS,
}: UseInatividadeOptions): UseInatividadeResultado {
  const [aviso, setAviso] = useState(false);
  const aoExpirarRef = useRef(aoExpirar);
  const ultimaAtividade = useRef(0);
  const ultimoAviso = useRef(0);
  const avisoAtivo = useRef(false);
  const expirou = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canal = useRef<BroadcastChannel | null>(null);
  const verificarRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    aoExpirarRef.current = aoExpirar;
  }, [aoExpirar]);

  const agendar = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
    }
    const decorrido = Date.now() - ultimaAtividade.current;
    const alvo = avisoAtivo.current ? limiteMs : avisoMs;
    timer.current = setTimeout(() => verificarRef.current(), Math.max(0, alvo - decorrido));
  }, [avisoMs, limiteMs]);

  const mostrarAviso = useCallback(
    (visivel: boolean) => {
      avisoAtivo.current = visivel;
      setAviso(visivel);
    },
    [],
  );

  const registrar = useCallback(
    (propagar: boolean) => {
      if (expirou.current) return;
      const agora = Date.now();
      ultimaAtividade.current = agora;
      mostrarAviso(false);
      agendar();
      if (propagar && agora - ultimoAviso.current >= INTERVALO_ATIVIDADE_MS) {
        ultimoAviso.current = agora;
        canal.current?.postMessage({ tipo: "atividade" });
      }
    },
    [agendar, mostrarAviso],
  );

  useEffect(() => {
    verificarRef.current = () => {
      if (expirou.current) return;
      const decorrido = Date.now() - ultimaAtividade.current;
      if (decorrido >= limiteMs) {
        expirou.current = true;
        mostrarAviso(false);
        aoExpirarRef.current();
        return;
      }
      if (decorrido >= avisoMs) {
        mostrarAviso(true);
      }
      agendar();
    };
  }, [agendar, avisoMs, limiteMs, mostrarAviso]);

  useEffect(() => {
    expirou.current = false;
    ultimaAtividade.current = Date.now();
    ultimoAviso.current = 0;

    if (typeof BroadcastChannel !== "undefined") {
      const novoCanal = new BroadcastChannel(CANAL_ADMIN);
      novoCanal.onmessage = (evento: MessageEvent<{ tipo?: string }>) => {
        if (evento.data?.tipo === "atividade") {
          registrar(false);
        }
      };
      canal.current = novoCanal;
    }

    let ultimoEventoContinuo = 0;
    const aoInteragir = (evento: Event) => {
      if (avisoAtivo.current) return;
      if (evento.type === "pointermove" || evento.type === "scroll" || evento.type === "wheel") {
        const agora = Date.now();
        if (agora - ultimoEventoContinuo < INTERVALO_ATIVIDADE_MS) return;
        ultimoEventoContinuo = agora;
      }
      registrar(true);
    };
    const aoMudarVisibilidade = () => {
      if (document.visibilityState !== "visible") return;
      verificarRef.current();
      if (!avisoAtivo.current && !expirou.current) {
        registrar(true);
      }
    };

    for (const nome of EVENTOS_ATIVIDADE) {
      window.addEventListener(nome, aoInteragir, { passive: true, capture: true });
    }
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    agendar();

    return () => {
      for (const nome of EVENTOS_ATIVIDADE) {
        window.removeEventListener(nome, aoInteragir, { capture: true });
      }
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      canal.current?.close();
      canal.current = null;
    };
  }, [agendar, registrar]);

  const continuar = useCallback(() => registrar(true), [registrar]);

  return { aviso, continuar };
}
