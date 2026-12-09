import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../../lib/api";
import type { EstadoSessao } from "../auth/session";
import AdminLogin from "./AdminLogin";

let sessaoAtual: EstadoSessao = { status: "anonimo" };
const loginMock = vi.fn<(email: string, senha: string) => Promise<void>>();

vi.mock("../auth/useAuth", () => ({
  useAuth: () => ({ sessao: sessaoAtual, login: loginMock, logout: vi.fn() }),
}));

function Destino() {
  const { pathname, search } = useLocation();
  return <p data-testid="destino">{`${pathname}${search}`}</p>;
}

function renderizar(rota = "/admin/login") {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/*" element={<Destino />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function preencher(user: ReturnType<typeof userEvent.setup>, email = "ana@example.com", senha = "segredo") {
  await user.type(screen.getByLabelText(/e-mail/i), email);
  await user.type(screen.getByLabelText(/^senha/i), senha);
}

describe("AdminLogin", () => {
  beforeEach(() => {
    sessaoAtual = { status: "anonimo" };
    loginMock.mockReset();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("renderiza título, campos rotulados e botão em PT-BR", () => {
    renderizar();

    expect(screen.getByRole("heading", { level: 1, name: "Entrar no painel" })).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toBeRequired();
    expect(screen.getByLabelText(/^senha/i)).toBeRequired();
    expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument();
  });

  it("mostra erros junto aos campos sem chamar a API quando há campos vazios", async () => {
    const user = userEvent.setup();
    renderizar();

    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(screen.getByText("Informe o e-mail.")).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toHaveFocus();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it("navega para /admin após login bem-sucedido", async () => {
    const user = userEvent.setup();
    loginMock.mockResolvedValueOnce(undefined);
    renderizar();

    await preencher(user);
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(loginMock).toHaveBeenCalledWith("ana@example.com", "segredo");
    expect(await screen.findByTestId("destino")).toHaveTextContent("/admin");
  });

  it("navega ao destino seguro informado na URL", async () => {
    const user = userEvent.setup();
    loginMock.mockResolvedValueOnce(undefined);
    renderizar(`/admin/login?destino=${encodeURIComponent("/admin/contatos?status=RECEBIDA")}`);

    await preencher(user);
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByTestId("destino")).toHaveTextContent("/admin/contatos?status=RECEBIDA");
  });

  it("ignora destino externo e vai para /admin", async () => {
    const user = userEvent.setup();
    loginMock.mockResolvedValueOnce(undefined);
    renderizar(`/admin/login?destino=${encodeURIComponent("//evil.example")}`);

    await preencher(user);
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByTestId("destino")).toHaveTextContent(/^\/admin$/);
  });

  it("exibe mensagem genérica única em 401 e devolve o foco à senha", async () => {
    const user = userEvent.setup();
    loginMock.mockRejectedValueOnce(new ApiClientError(401, "AUTHENTICATION_FAILED", "Credenciais inválidas"));
    renderizar();

    await preencher(user);
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos.");
    expect(screen.getByLabelText(/^senha/i)).toHaveValue("");
    expect(screen.getByLabelText(/^senha/i)).toHaveFocus();
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue("ana@example.com");
  });

  it("exibe mensagem de bloqueio temporário em 429", async () => {
    const user = userEvent.setup();
    loginMock.mockRejectedValueOnce(new ApiClientError(429, "RATE_LIMIT_EXCEEDED", "Limite excedido"));
    renderizar();

    await preencher(user);
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
    );
  });

  it("exibe orientação para falha de rede", async () => {
    const user = userEvent.setup();
    loginMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    renderizar();

    await preencher(user);
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível entrar agora");
  });

  it("indica carregamento no botão (aria-busy) e impede envio duplicado", async () => {
    const user = userEvent.setup();
    let concluir: () => void = () => undefined;
    loginMock.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        concluir = resolve;
      }),
    );
    renderizar();

    await preencher(user);
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    const botao = await screen.findByRole("button", { name: /entrando/i });
    expect(botao).toHaveAttribute("aria-busy", "true");
    await user.click(botao);
    expect(loginMock).toHaveBeenCalledTimes(1);

    concluir();
    await waitFor(() => expect(screen.getByTestId("destino")).toBeInTheDocument());
  });

  it("alterna a visibilidade da senha com rótulo acessível", async () => {
    const user = userEvent.setup();
    renderizar();

    expect(screen.getByLabelText(/^senha/i)).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Mostrar senha" }));

    expect(screen.getByLabelText(/^senha/i)).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Ocultar senha" })).toBeInTheDocument();
  });

  it("redireciona para o destino quando já está autenticado", () => {
    sessaoAtual = { status: "autenticado", usuario: { publicId: "u1", roles: ["ADMIN"] } };

    renderizar("/admin/login?destino=%2Fadmin%2Fnoticias");

    expect(screen.getByTestId("destino")).toHaveTextContent("/admin/noticias");
  });

  it("não persiste o e-mail em storage nem o registra no console", async () => {
    const user = userEvent.setup();
    const consoleSpies = (["log", "info", "warn", "error", "debug"] as const).map((metodo) =>
      vi.spyOn(console, metodo).mockImplementation(() => undefined),
    );
    loginMock.mockRejectedValueOnce(new ApiClientError(401, "AUTHENTICATION_FAILED", "x"));
    renderizar();

    await preencher(user, "ana@example.com");
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    await screen.findByRole("alert");

    expect(JSON.stringify({ ...window.localStorage })).not.toContain("ana@example.com");
    expect(JSON.stringify({ ...window.sessionStorage })).not.toContain("ana@example.com");
    consoleSpies.forEach((spy) => {
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    });
  });
});
