import { apiClient, ApiClientError, configureAuthBridge } from "../../../lib/api";

/**
 * Sessão administrativa (spec 025).
 *
 * - O access token vive somente nesta variável de módulo (AC-025-006): nunca em storage.
 * - O refresh token vive em cookie HttpOnly gerido pelo navegador (AC-025-007).
 * - A renovação é single-flight por aba e serializada entre abas com Web Locks, pois o
 *   backend revoga a família inteira quando um refresh já consumido é reenviado (AC-014-003).
 */

export interface UsuarioSessao {
  readonly publicId: string;
  readonly roles: readonly string[];
}

export interface RespostaSessao {
  readonly accessToken: string;
  readonly accessTokenExpiresAt: string;
  readonly usuario: UsuarioSessao;
}

export type EstadoSessao =
  | { readonly status: "carregando" }
  | { readonly status: "anonimo" }
  | { readonly status: "autenticado"; readonly usuario: UsuarioSessao };

type Ouvinte = (estado: EstadoSessao) => void;

const MARGEM_RENOVACAO_MS = 60_000;
const LOCK_REFRESH = "arq-refresh";
export const CANAL_ADMIN = "arq-admin";

let accessToken: string | null = null;
let expiraEm = 0;
let estado: EstadoSessao = { status: "carregando" };
let refreshEmAndamento: Promise<boolean> | null = null;
/** Muda a cada login/encerramento: respostas de refresh de uma sessão anterior são descartadas. */
let geracao = 0;
let timerRenovacao: ReturnType<typeof setTimeout> | null = null;
const ouvintes = new Set<Ouvinte>();

export function getAccessToken(): string | null {
  return accessToken;
}

export function getEstadoSessao(): EstadoSessao {
  return estado;
}

export function assinarSessao(ouvinte: Ouvinte): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

function definirEstado(novo: EstadoSessao): void {
  estado = novo;
  for (const ouvinte of ouvintes) {
    ouvinte(novo);
  }
}

function agendarRenovacao(): void {
  if (timerRenovacao) {
    clearTimeout(timerRenovacao);
  }
  const atraso = Math.max(0, expiraEm - Date.now() - MARGEM_RENOVACAO_MS);
  timerRenovacao = setTimeout(() => {
    void refreshSession();
  }, atraso);
}

function aplicarResposta(resposta: RespostaSessao): void {
  accessToken = resposta.accessToken;
  expiraEm = Date.parse(resposta.accessTokenExpiresAt);
  agendarRenovacao();
  definirEstado({ status: "autenticado", usuario: resposta.usuario });
}

/** Limpa a sessão local sem chamar o backend (refresh falhou ou outra aba saiu). */
export function encerrarSessaoLocal(): void {
  geracao += 1;
  accessToken = null;
  expiraEm = 0;
  if (timerRenovacao) {
    clearTimeout(timerRenovacao);
    timerRenovacao = null;
  }
  definirEstado({ status: "anonimo" });
}

async function executarRefresh(): Promise<boolean> {
  const geracaoInicial = geracao;
  try {
    const resposta = await apiClient<RespostaSessao>("/auth/refresh", { method: "POST" });
    if (geracaoInicial !== geracao) {
      // Logout (ou novo login) aconteceu durante a renovação: não ressuscita a sessão.
      return false;
    }
    aplicarResposta(resposta);
    return true;
  } catch (erro) {
    if (erro instanceof ApiClientError && (erro.status === 401 || erro.status === 403)) {
      encerrarSessaoLocal();
      return false;
    }
    // Falha de rede: mantém o estado atual para nova tentativa; sem sessão prévia, fica anônimo.
    if (estado.status === "carregando") {
      encerrarSessaoLocal();
    }
    return false;
  }
}

function comLockEntreAbas(tarefa: () => Promise<boolean>): Promise<boolean> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (locks && typeof locks.request === "function") {
    // A tipagem da lib DOM não desembrulha o retorno assíncrono do callback; em runtime é boolean.
    return locks.request(LOCK_REFRESH, tarefa).then((renovado) => (renovado as unknown) === true);
  }
  return tarefa();
}

/** Renova o access token (single-flight). Retorna `false` se a sessão não pôde ser renovada. */
export function refreshSession(): Promise<boolean> {
  if (!refreshEmAndamento) {
    refreshEmAndamento = comLockEntreAbas(executarRefresh).finally(() => {
      refreshEmAndamento = null;
    });
  }
  return refreshEmAndamento;
}

export async function login(email: string, senha: string): Promise<void> {
  // Aguarda o refresh inicial terminar para que sua resposta não apague o novo cookie de login.
  await refreshEmAndamento?.catch(() => false);
  const resposta = await apiClient<RespostaSessao>("/auth/login", {
    method: "POST",
    body: { email, senha },
  });
  geracao += 1;
  aplicarResposta(resposta);
}

function avisarOutrasAbas(): void {
  if (typeof BroadcastChannel === "undefined") {
    return;
  }
  const canal = new BroadcastChannel(CANAL_ADMIN);
  canal.postMessage({ tipo: "logout" });
  canal.close();
}

/** Revoga a família no backend, limpa o estado local e avisa as demais abas (AC-025-005). */
export async function logout(): Promise<void> {
  // Encerra localmente antes de chamar o backend e espera uma renovação em curso terminar,
  // para que ela não restaure a sessão depois do logout (review N-025-1).
  encerrarSessaoLocal();
  await refreshEmAndamento?.catch(() => false);
  try {
    await apiClient<void>("/auth/logout", { method: "POST" });
  } catch {
    // Mesmo com falha de rede, a sessão local é encerrada; o cookie expira no servidor.
  } finally {
    encerrarSessaoLocal();
    avisarOutrasAbas();
  }
}

configureAuthBridge({
  getAccessToken,
  refresh: refreshSession,
  onUnauthorized: encerrarSessaoLocal,
});

/** Somente para testes: restaura o estado inicial do módulo. */
export function __resetSessaoParaTestes(): void {
  accessToken = null;
  expiraEm = 0;
  refreshEmAndamento = null;
  if (timerRenovacao) {
    clearTimeout(timerRenovacao);
    timerRenovacao = null;
  }
  ouvintes.clear();
  estado = { status: "carregando" };
}
