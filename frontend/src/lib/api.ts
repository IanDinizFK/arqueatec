import type { ApiError } from "../features/queimadas/model/queimadas";

/**
 * Erro tipado emitido pelo cliente HTTP para respostas de erro da API.
 */
export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiError;

  constructor(status: number, code: string, message: string, details?: ApiError) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  params?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  /** Objeto serializado como JSON ou `FormData` (multipart, enviado sem conversão). */
  body?: unknown;
  signal?: AbortSignal;
  cache?: RequestCache;
  /** Rotas administrativas: injeta `Bearer` e renova a sessão uma vez após 401 (spec 025). */
  auth?: boolean;
  /** Formato esperado da resposta de sucesso. Padrão: `json`. */
  responseType?: "json" | "blob" | "text";
}

/** Cabeçalho exigido pelo backend em `/auth/refresh` e `/auth/logout` (defesa CSRF, spec 025 D2). */
export const CSRF_HEADER = "X-Arqueatec-Csrf";

/**
 * Integração do cliente HTTP com a sessão administrativa. Registrada pelo módulo de sessão
 * para que o cabeçalho de autenticação seja aplicado em um único ponto (constituição §2.3).
 */
export interface AuthBridge {
  getAccessToken(): string | null;
  /** Renova o access token; retorna `false` quando a sessão não pode mais ser renovada. */
  refresh(): Promise<boolean>;
  /** Chamado quando a sessão é definitivamente perdida. */
  onUnauthorized(): void;
}

let authBridge: AuthBridge | null = null;

export function configureAuthBridge(bridge: AuthBridge | null): void {
  authBridge = bridge;
}

function isAuthEndpoint(endpoint: string): boolean {
  return endpoint.startsWith("/auth/");
}

/**
 * Usa o proxy da própria origem em produção e no painel; em desenvolvimento público,
 * aceita URL externa configurada e remove barras finais.
 */
export function getBaseApiUrl(): string {
  // Em produção, ambos os frontends acessam somente o proxy de sua própria origem.
  if (__ARQUEATEC_ADMIN_BUILD__ || import.meta.env.PROD) return "/api/v1";
  const envUrl = import.meta.env?.VITE_API_BASE_URL;
  if (envUrl && envUrl.trim() !== "") {
    let url = envUrl.trim();
    if (!url.startsWith("http://") && !url.startsWith("https://") && !url.startsWith("/")) {
      url = `https://${url}`;
    }
    if (import.meta.env?.PROD && url.startsWith("http://")) {
      url = url.replace(/^http:\/\//i, "https://");
    }
    url = url.replace(/\/+$/, "");
    if (!url.endsWith("/api/v1") && !url.includes("/api/")) {
      url = `${url}/api/v1`;
    }
    return url;
  }

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "/api/v1";
    }
  }

  return "/api/v1";
}

function buildUrl(endpoint: string, params: RequestOptions["params"]): string {
  const baseUrl = getBaseApiUrl();
  let fullUrl = `${baseUrl}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== null && val !== "") {
        searchParams.append(key, String(val));
      }
    }
    const queryString = searchParams.toString();
    if (queryString) {
      fullUrl += fullUrl.includes("?") ? `&${queryString}` : `?${queryString}`;
    }
  }
  return fullUrl;
}

async function toApiClientError(response: Response): Promise<ApiClientError> {
  let errorData: ApiError | undefined;
  try {
    errorData = (await response.json()) as ApiError;
  } catch {
    // Resposta não-JSON ou corpo vazio
  }
  const code = errorData?.code || `HTTP_${response.status}`;
  const message =
    errorData?.message || errorData?.detail || `Erro na comunicação com o servidor (${response.status})`;
  return new ApiClientError(response.status, code, message, errorData);
}

async function readBody<T>(response: Response, responseType: RequestOptions["responseType"]): Promise<T> {
  if (response.status === 204 || response.headers?.get("content-length") === "0") {
    return undefined as T;
  }
  if (responseType === "blob") {
    return (await response.blob()) as T;
  }
  if (responseType === "text") {
    return (await response.text()) as T;
  }
  return (await response.json()) as T;
}

/**
 * Cliente HTTP central da SPA para comunicação exclusiva com o backend da Arqueatec.
 * Rotas públicas operam com `credentials: "omit"`; somente `/auth/*` envia o cookie de refresh.
 */
export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const fullUrl = buildUrl(cleanEndpoint, options.params);
  const authEndpoint = isAuthEndpoint(cleanEndpoint);
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const send = (): Promise<Response> => {
    const headers: Record<string, string> = {
      Accept: options.responseType === "blob" ? "*/*" : "application/json",
      ...(options.body === undefined || isFormData ? {} : { "Content-Type": "application/json" }),
      ...(authEndpoint ? { [CSRF_HEADER]: "1" } : {}),
      ...options.headers,
    };
    if (options.auth) {
      const token = authBridge?.getAccessToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }
    let body: BodyInit | undefined;
    if (options.body !== undefined) {
      body = isFormData ? (options.body as FormData) : JSON.stringify(options.body);
    }
    return fetch(fullUrl, {
      method: options.method ?? "GET",
      headers,
      body,
      credentials: authEndpoint ? "include" : "omit",
      signal: options.signal,
      cache: options.cache,
    });
  };

  let response = await send();

  if (response.status === 401 && options.auth && authBridge) {
    const renewed = await authBridge.refresh();
    if (renewed) {
      response = await send();
    }
    if (!renewed || response.status === 401) {
      authBridge.onUnauthorized();
    }
  }

  if (!response.ok) {
    throw await toApiClientError(response);
  }

  return readBody<T>(response, options.responseType);
}
