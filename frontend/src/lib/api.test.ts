import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { apiClient, getBaseApiUrl, ApiClientError, configureAuthBridge, CSRF_HEADER } from "./api";
import {
  obterPainel,
  listarEstados,
  listarMunicipiosDeEstado,
  consultarFocos,
  obterUrlTileMvt,
  obterTemplateUrlTilesMvt,
} from "../features/queimadas/api/queimadas-api";

function createMockResponse(body: unknown, status = 200, ok = true): Response {
  return {
    ok,
    status,
    headers: new Headers({ "content-type": "application/json" }),
    json: async () => body,
  } as unknown as Response;
}

describe("apiClient e getBaseApiUrl", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("getBaseApiUrl deve retornar /api/v1 quando variável de ambiente não estiver definida ou for vazia", () => {
    const originalEnv = import.meta.env.VITE_API_BASE_URL;
    // @ts-expect-error test override
    import.meta.env.VITE_API_BASE_URL = "";
    try {
      const url = getBaseApiUrl();
      expect(url).toBe("/api/v1");
    } finally {
      // @ts-expect-error restore
      import.meta.env.VITE_API_BASE_URL = originalEnv;
    }
  });

  it("getBaseApiUrl deve normalizar https:// e sufixo /api/v1 quando configurada via ambiente", () => {
    const originalEnv = import.meta.env.VITE_API_BASE_URL;
    // @ts-expect-error test override
    import.meta.env.VITE_API_BASE_URL = "api.arqueatec.com.br";
    try {
      const url = getBaseApiUrl();
      expect(url).toBe("https://api.arqueatec.com.br/api/v1");
    } finally {
      // @ts-expect-error restore
      import.meta.env.VITE_API_BASE_URL = originalEnv;
    }
  });

  it("em produção usa o proxy da própria origem mesmo quando há URL externa configurada", () => {
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_API_BASE_URL", "https://api.exemplo.com.br");
    try {
      expect(getBaseApiUrl()).toBe("/api/v1");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("apiClient deve realizar chamada com credentials: omit e formato JSON", async () => {
    const mockData = { ok: true };
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(createMockResponse(mockData));

    const result = await apiClient<{ ok: boolean }>("/public/queimadas/painel", {
      params: { tipo: "BRASIL", janelaDias: 30 },
    });

    expect(result).toEqual(mockData);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/public/queimadas/painel?tipo=BRASIL&janelaDias=30"),
      expect.objectContaining({
        credentials: "omit",
        headers: expect.objectContaining({
          Accept: "application/json",
        }),
      })
    );
  });

  it("apiClient deve emitir ApiClientError tipado em respostas de erro da API", async () => {
    const errorBody = {
      status: 404,
      code: "TERRITORIO_NAO_ENCONTRADO",
      message: "Estado não cadastrado",
    };

    vi.mocked(globalThis.fetch).mockResolvedValueOnce(createMockResponse(errorBody, 404, false));

    await expect(apiClient("/public/queimadas/painel")).rejects.toThrow(ApiClientError);
  });

  it("apiClient deve repassar signal para o fetch nativo", async () => {
    const controller = new AbortController();
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(createMockResponse({}));

    await apiClient("/test", { signal: controller.signal });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ signal: controller.signal })
    );
  });

  it("apiClient deve serializar corpo JSON em chamadas POST", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(createMockResponse({ protocolo: "abc" }, 201));

    await apiClient("/public/contatos", {
      method: "POST",
      headers: { "Idempotency-Key": "00000000-0000-4000-8000-000000000000" },
      body: { nome: "Ana" },
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/public/contatos"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ nome: "Ana" }),
        headers: expect.objectContaining({
          "Content-Type": "application/json",
          "Idempotency-Key": "00000000-0000-4000-8000-000000000000",
        }),
      }),
    );
  });
});

describe("Adaptador queimadas-api", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("obterPainel deve enviar tipo e janelaDias", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(
      createMockResponse({ territorio: { tipo: "BRASIL" } })
    );

    await obterPainel("BRASIL", undefined, 30);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/public/queimadas/painel?tipo=BRASIL&janelaDias=30"),
      expect.objectContaining({ cache: "no-store" })
    );
  });

  it("listarEstados deve enviar janelaDias", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(createMockResponse({ itens: [] }));

    await listarEstados(90);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/public/queimadas/territorios/estados?janelaDias=90"),
      expect.any(Object)
    );
  });

  it("listarMunicipiosDeEstado deve validar obrigatoriedade do estadoId", async () => {
    await expect(listarMunicipiosDeEstado("")).rejects.toThrow(/código do estado é obrigatório/i);
  });

  it("consultarFocos deve limitar defensivamente a 2.000 features GeoJSON", async () => {
    const featuresExcedentes = Array.from({ length: 2500 }, (_, i) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [-50, -10] as const },
      properties: { id: i, tipo: "PONTO" as const },
    }));

    vi.mocked(globalThis.fetch).mockResolvedValueOnce(
      createMockResponse({
        type: "FeatureCollection",
        totalFocos: 2500,
        agrupado: false,
        features: featuresExcedentes,
      })
    );

    const res = await consultarFocos({ estadoId: "51", janelaDias: 30 });
    expect(res.features).toHaveLength(2000);
    expect(res.agrupado).toBe(true);
  });

  it("obterUrlTileMvt e obterTemplateUrlTilesMvt devem gerar URLs corretas", () => {
    const tileUrl = obterUrlTileMvt(6, 25, 33);
    expect(tileUrl).toContain("/public/queimadas/geometrias/ibge-2024/6/25/33.mvt");

    const template = obterTemplateUrlTilesMvt();
    expect(template).toContain("/public/queimadas/geometrias/ibge-2024/{z}/{x}/{y}.mvt");
  });
});

describe("apiClient — chamadas administrativas (spec 025)", () => {
  const originalFetch = globalThis.fetch;
  let token: string | null;
  let refresh: ReturnType<typeof vi.fn<() => Promise<boolean>>>;
  let onUnauthorized: ReturnType<typeof vi.fn<() => void>>;

  function headersDaChamada(indice: number): Record<string, string> {
    const chamada = vi.mocked(globalThis.fetch).mock.calls[indice];
    return (chamada?.[1]?.headers ?? {}) as Record<string, string>;
  }

  beforeEach(() => {
    globalThis.fetch = vi.fn();
    token = "token-a";
    refresh = vi.fn<() => Promise<boolean>>();
    onUnauthorized = vi.fn<() => void>();
    configureAuthBridge({ getAccessToken: () => token, refresh, onUnauthorized });
  });

  afterEach(() => {
    configureAuthBridge(null);
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("injeta Authorization Bearer quando auth: true", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(createMockResponse({ ok: true }));

    await apiClient("/admin/noticias", { auth: true });

    expect(headersDaChamada(0).Authorization).toBe("Bearer token-a");
  });

  it("não envia Authorization em chamadas sem auth", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(createMockResponse({ ok: true }));

    await apiClient("/public/noticias");

    expect(headersDaChamada(0).Authorization).toBeUndefined();
  });

  it("renova a sessão e repete a chamada uma vez após 401", async () => {
    refresh.mockImplementation(async () => {
      token = "token-b";
      return true;
    });
    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce(createMockResponse({ status: 401 }, 401, false))
      .mockResolvedValueOnce(createMockResponse({ ok: true }));

    const resultado = await apiClient<{ ok: boolean }>("/admin/noticias", { auth: true });

    expect(resultado).toEqual({ ok: true });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    expect(headersDaChamada(1).Authorization).toBe("Bearer token-b");
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("chama onUnauthorized e lança erro quando o segundo 401 persiste", async () => {
    refresh.mockResolvedValue(true);
    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce(createMockResponse({ code: "UNAUTHORIZED" }, 401, false))
      .mockResolvedValueOnce(createMockResponse({ code: "UNAUTHORIZED" }, 401, false));

    await expect(apiClient("/admin/noticias", { auth: true })).rejects.toMatchObject({ status: 401 });

    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("não repete a chamada quando a renovação falha", async () => {
    refresh.mockResolvedValue(false);
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(createMockResponse({}, 401, false));

    await expect(apiClient("/admin/noticias", { auth: true })).rejects.toBeInstanceOf(ApiClientError);

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("não tenta renovar quando auth não foi solicitado", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(createMockResponse({}, 401, false));

    await expect(apiClient("/public/qualquer")).rejects.toBeInstanceOf(ApiClientError);

    expect(refresh).not.toHaveBeenCalled();
  });

  it("retorna undefined em respostas 204", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: true,
      status: 204,
      headers: new Headers(),
    } as unknown as Response);

    await expect(apiClient("/admin/noticias/x", { method: "DELETE", auth: true })).resolves.toBeUndefined();
  });

  it("retorna Blob com responseType blob", async () => {
    const blob = new Blob(["a,b"], { type: "text/csv" });
    vi.mocked(globalThis.fetch).mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "text/csv" }),
      blob: async () => blob,
    } as unknown as Response);

    const resultado = await apiClient<Blob>("/admin/contatos/export", { auth: true, responseType: "blob" });

    expect(resultado).toBe(blob);
    expect(headersDaChamada(0).Accept).toBe("*/*");
  });

  it("envia FormData sem Content-Type para o navegador definir o boundary", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(createMockResponse({ id: 1 }, 201));
    const form = new FormData();
    form.append("arquivo", new Blob(["x"]), "x.png");

    await apiClient("/admin/imagens", { method: "POST", auth: true, body: form });

    const init = vi.mocked(globalThis.fetch).mock.calls[0]?.[1];
    expect(init?.body).toBe(form);
    expect(headersDaChamada(0)["Content-Type"]).toBeUndefined();
  });

  it("usa credentials include e cabeçalho CSRF somente em /auth/*", async () => {
    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce(createMockResponse({ accessToken: "x" }))
      .mockResolvedValueOnce(createMockResponse({}));

    await apiClient("/auth/refresh", { method: "POST" });
    await apiClient("/public/noticias");

    const authInit = vi.mocked(globalThis.fetch).mock.calls[0]?.[1];
    const publicInit = vi.mocked(globalThis.fetch).mock.calls[1]?.[1];
    expect(authInit?.credentials).toBe("include");
    expect(headersDaChamada(0)[CSRF_HEADER]).toBe("1");
    expect(publicInit?.credentials).toBe("omit");
    expect(headersDaChamada(1)[CSRF_HEADER]).toBeUndefined();
  });

  it("mantém credentials omit em rotas administrativas fora de /auth", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(createMockResponse({}));

    await apiClient("/admin/contatos", { auth: true });

    expect(vi.mocked(globalThis.fetch).mock.calls[0]?.[1]?.credentials).toBe("omit");
  });
});
