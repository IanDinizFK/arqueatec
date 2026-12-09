import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getBaseApiUrl } from "../../../lib/api";
import {
  __resetSessaoParaTestes,
  CANAL_ADMIN,
  getAccessToken,
  getEstadoSessao,
  login,
  logout,
  refreshSession,
} from "./session";

const USUARIO = { publicId: "11111111-1111-4111-8111-111111111111", roles: ["ADMIN"] };

function resposta(corpo: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ "content-type": "application/json" }),
    json: async () => corpo,
  } as unknown as Response;
}

function semConteudo(): Response {
  return { ok: true, status: 204, headers: new Headers() } as unknown as Response;
}

function sessaoValida(accessToken: string, expiraEmMs: number) {
  return {
    accessToken,
    accessTokenExpiresAt: new Date(Date.now() + expiraEmMs).toISOString(),
    usuario: USUARIO,
  };
}

const mensagensCanal: Array<{ canal: string; dados: unknown }> = [];

class BroadcastChannelFalso {
  private readonly nome: string;
  constructor(nome: string) {
    this.nome = nome;
  }
  postMessage(dados: unknown): void {
    mensagensCanal.push({ canal: this.nome, dados });
  }
  close(): void {}
}

const QUINZE_MIN = 15 * 60_000;

describe("session", () => {
  const fetchOriginal = globalThis.fetch;
  const canalOriginal = globalThis.BroadcastChannel;
  const locksDescriptor = Object.getOwnPropertyDescriptor(navigator, "locks");

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-11T12:00:00Z"));
    __resetSessaoParaTestes();
    globalThis.fetch = vi.fn();
    mensagensCanal.length = 0;
    globalThis.BroadcastChannel = BroadcastChannelFalso as unknown as typeof BroadcastChannel;
  });

  afterEach(() => {
    vi.useRealTimers();
    __resetSessaoParaTestes();
    globalThis.fetch = fetchOriginal;
    globalThis.BroadcastChannel = canalOriginal;
    if (locksDescriptor) {
      Object.defineProperty(navigator, "locks", locksDescriptor);
    } else {
      Reflect.deleteProperty(navigator, "locks");
    }
    vi.restoreAllMocks();
  });

  function definirLocks(locks: unknown): void {
    Object.defineProperty(navigator, "locks", { value: locks, configurable: true });
  }

  describe("sem navigator.locks", () => {
    beforeEach(() => definirLocks(undefined));

    it("aguarda o refresh inicial antes de enviar o login", async () => {
      let resolver!: (resposta: Response) => void;
      vi.mocked(globalThis.fetch)
        .mockImplementationOnce(() => new Promise<Response>((resolve) => { resolver = resolve; }))
        .mockResolvedValueOnce(resposta(sessaoValida("login", QUINZE_MIN)));
      const refresh = refreshSession();
      const entrada = login("admin@example.com", "senha");
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      resolver(resposta({ code: "AUTHENTICATION_FAILED" }, 401));
      await refresh;
      await entrada;
      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
      expect(getAccessToken()).toBe("login");
    });

    it("duas chamadas concorrentes de refreshSession geram um único fetch (single-flight)", async () => {
      vi.mocked(globalThis.fetch).mockResolvedValue(resposta(sessaoValida("a1", QUINZE_MIN)));

      const [a, b] = await Promise.all([refreshSession(), refreshSession()]);

      expect(a).toBe(true);
      expect(b).toBe(true);
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      expect(getAccessToken()).toBe("a1");
      expect(getEstadoSessao()).toEqual({ status: "autenticado", usuario: USUARIO });
    });

    it("permite novo refresh depois que o anterior termina", async () => {
      vi.mocked(globalThis.fetch).mockResolvedValue(resposta(sessaoValida("a1", QUINZE_MIN)));

      await refreshSession();
      await refreshSession();

      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    });

    it("chama /auth/refresh com cookie e cabeçalho CSRF", async () => {
      vi.mocked(globalThis.fetch).mockResolvedValue(resposta(sessaoValida("a1", QUINZE_MIN)));

      await refreshSession();

      const [url, init] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];
      expect(url).toBe(`${getBaseApiUrl()}/auth/refresh`);
      expect(init?.credentials).toBe("include");
      expect((init?.headers as Record<string, string>)["X-Arqueatec-Csrf"]).toBe("1");
    });
  });

  describe("com navigator.locks", () => {
    it("executa o refresh dentro do lock arq-refresh", async () => {
      const request = vi.fn(async (_nome: string, tarefa: () => Promise<boolean>) => tarefa());
      definirLocks({ request });
      vi.mocked(globalThis.fetch).mockResolvedValue(resposta(sessaoValida("a1", QUINZE_MIN)));

      const [a, b] = await Promise.all([refreshSession(), refreshSession()]);

      expect(a && b).toBe(true);
      expect(request).toHaveBeenCalledTimes(1);
      expect(request).toHaveBeenCalledWith("arq-refresh", expect.any(Function));
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    it("propaga false quando o refresh dentro do lock falha com 401", async () => {
      definirLocks({ request: async (_nome: string, tarefa: () => Promise<boolean>) => tarefa() });
      vi.mocked(globalThis.fetch).mockResolvedValue(resposta({ code: "AUTHENTICATION_FAILED" }, 401));

      await expect(refreshSession()).resolves.toBe(false);
      expect(getEstadoSessao().status).toBe("anonimo");
    });
  });

  describe("renovação agendada", () => {
    beforeEach(() => definirLocks(undefined));

    it("renova 60 s antes de o access token expirar", async () => {
      vi.mocked(globalThis.fetch)
        .mockResolvedValueOnce(resposta(sessaoValida("a1", QUINZE_MIN)))
        .mockImplementationOnce(async () => resposta(sessaoValida("a2", QUINZE_MIN)));

      await refreshSession();
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);

      await vi.advanceTimersByTimeAsync(14 * 60_000 - 1);
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);

      await vi.advanceTimersByTimeAsync(2);
      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
      expect(getAccessToken()).toBe("a2");
    });
  });

  describe("falhas", () => {
    beforeEach(() => definirLocks(undefined));

    it("401 no refresh leva ao estado anônimo e descarta o access token", async () => {
      vi.mocked(globalThis.fetch)
        .mockResolvedValueOnce(resposta(sessaoValida("a1", QUINZE_MIN)))
        .mockResolvedValueOnce(resposta({ code: "AUTHENTICATION_FAILED" }, 401));

      await refreshSession();
      expect(getEstadoSessao().status).toBe("autenticado");

      await expect(refreshSession()).resolves.toBe(false);

      expect(getEstadoSessao()).toEqual({ status: "anonimo" });
      expect(getAccessToken()).toBeNull();
    });

    it("falha de rede sem sessão prévia resulta em anônimo", async () => {
      vi.mocked(globalThis.fetch).mockRejectedValue(new TypeError("Failed to fetch"));

      await expect(refreshSession()).resolves.toBe(false);

      expect(getEstadoSessao().status).toBe("anonimo");
    });

    it("falha de rede com sessão ativa mantém o estado para nova tentativa", async () => {
      vi.mocked(globalThis.fetch)
        .mockResolvedValueOnce(resposta(sessaoValida("a1", QUINZE_MIN)))
        .mockRejectedValueOnce(new TypeError("Failed to fetch"));

      await refreshSession();
      await expect(refreshSession()).resolves.toBe(false);

      expect(getEstadoSessao().status).toBe("autenticado");
      expect(getAccessToken()).toBe("a1");
    });
  });

  describe("login e logout", () => {
    beforeEach(() => definirLocks(undefined));

    it("login guarda o access token em memória e marca autenticado", async () => {
      vi.mocked(globalThis.fetch).mockResolvedValueOnce(resposta(sessaoValida("login-1", QUINZE_MIN)));

      await login("ana@example.com", "segredo");

      const [url, init] = vi.mocked(globalThis.fetch).mock.calls[0] ?? [];
      expect(url).toBe(`${getBaseApiUrl()}/auth/login`);
      expect(init?.body).toBe(JSON.stringify({ email: "ana@example.com", senha: "segredo" }));
      expect(getAccessToken()).toBe("login-1");
      expect(getEstadoSessao().status).toBe("autenticado");
    });

    it("logout encerra a sessão local e avisa as outras abas", async () => {
      vi.mocked(globalThis.fetch)
        .mockResolvedValueOnce(resposta(sessaoValida("a1", QUINZE_MIN)))
        .mockResolvedValueOnce(semConteudo());
      await refreshSession();

      await logout();

      expect(vi.mocked(globalThis.fetch).mock.calls[1]?.[0]).toBe(`${getBaseApiUrl()}/auth/logout`);
      expect(getEstadoSessao()).toEqual({ status: "anonimo" });
      expect(getAccessToken()).toBeNull();
      expect(mensagensCanal).toEqual([{ canal: CANAL_ADMIN, dados: { tipo: "logout" } }]);
    });

    it("logout encerra a sessão local mesmo quando a requisição falha", async () => {
      vi.mocked(globalThis.fetch)
        .mockResolvedValueOnce(resposta(sessaoValida("a1", QUINZE_MIN)))
        .mockRejectedValueOnce(new TypeError("Failed to fetch"));
      await refreshSession();

      await expect(logout()).resolves.toBeUndefined();

      expect(getEstadoSessao()).toEqual({ status: "anonimo" });
      expect(getAccessToken()).toBeNull();
      expect(mensagensCanal).toHaveLength(1);
    });

    it("logout cancela a renovação agendada", async () => {
      vi.mocked(globalThis.fetch)
        .mockResolvedValueOnce(resposta(sessaoValida("a1", QUINZE_MIN)))
        .mockResolvedValueOnce(semConteudo());
      await refreshSession();
      await logout();

      await vi.advanceTimersByTimeAsync(20 * 60_000);

      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    });
  });

  it("refresh que termina depois do logout não ressuscita a sessão (review N-025-1)", async () => {
    let responderRefresh: (r: Response) => void = () => undefined;
    vi.mocked(globalThis.fetch).mockImplementation((url) => {
      if (String(url).endsWith("/auth/refresh")) {
        return new Promise<Response>((resolver) => {
          responderRefresh = resolver;
        });
      }
      return Promise.resolve(semConteudo());
    });

    const renovacao = refreshSession();
    const saida = logout();
    responderRefresh(resposta(sessaoValida("token-atrasado", QUINZE_MIN)));
    await renovacao;
    await saida;

    expect(getAccessToken()).toBeNull();
    expect(getEstadoSessao().status).toBe("anonimo");
  });
});
