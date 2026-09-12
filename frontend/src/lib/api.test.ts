import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { apiClient, getBaseApiUrl, ApiClientError } from "./api";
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
