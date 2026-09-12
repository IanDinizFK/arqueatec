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
  params?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  cache?: RequestCache;
}

/**
 * Obtém e normaliza a URL base da API Arqueatec a partir das variáveis de ambiente.
 * Garante uso estrito de HTTPS em produção e remoção de barras finais.
 */
export function getBaseApiUrl(): string {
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

/**
 * Cliente HTTP central da SPA para comunicação exclusiva com o backend da Arqueatec.
 * Nunca consulta fontes externas diretamente e opera sempre com credentials: omit nas rotas públicas.
 */
export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const baseUrl = getBaseApiUrl();
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  let fullUrl = `${baseUrl}${cleanEndpoint}`;

  if (options.params) {
    const searchParams = new URLSearchParams();
    for (const [key, val] of Object.entries(options.params)) {
      if (val !== undefined && val !== null && val !== "") {
        searchParams.append(key, String(val));
      }
    }
    const queryString = searchParams.toString();
    if (queryString) {
      fullUrl += fullUrl.includes("?") ? `&${queryString}` : `?${queryString}`;
    }
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...options.headers,
  };

  const response = await fetch(fullUrl, {
    method: "GET",
    headers,
    credentials: "omit",
    signal: options.signal,
    cache: options.cache,
  });

  if (!response.ok) {
    let errorData: ApiError | undefined;
    try {
      errorData = (await response.json()) as ApiError;
    } catch {
      // Resposta não-JSON ou corpo vazio
    }

    const code = errorData?.code || `HTTP_${response.status}`;
    const message =
      errorData?.message || errorData?.detail || `Erro na comunicação com o servidor (${response.status})`;

    throw new ApiClientError(response.status, code, message, errorData);
  }

  return (await response.json()) as T;
}
