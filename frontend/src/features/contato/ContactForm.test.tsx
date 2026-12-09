import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactForm from "./ContactForm";
import { criarSolicitacaoContato } from "./contact-api";

vi.mock("./contact-api", async (importOriginal) => {
  const original = await importOriginal<typeof import("./contact-api")>();
  return { ...original, criarSolicitacaoContato: vi.fn() };
});

async function preencherObrigatorios() {
  fireEvent.change(screen.getByRole("textbox", { name: /^nome/i }), { target: { value: "Ana" } });
  fireEvent.change(screen.getByRole("textbox", { name: /sobrenome/i }), { target: { value: "Silva" } });
  fireEvent.change(screen.getByRole("textbox", { name: /e-mail/i }), { target: { value: "ana@example.com" } });
  fireEvent.change(screen.getByRole("textbox", { name: /telefone/i }), { target: { value: "81999999999" } });
  fireEvent.click(screen.getByRole("checkbox", { name: /eu dou meu consentimento/i }));
}

describe("ContactForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue("2e70f87e-c421-4bd1-a512-4615819b1959");
  });

  it("registra o contato e apresenta o protocolo devolvido pela API", async () => {
    vi.mocked(criarSolicitacaoContato).mockResolvedValue({
      protocolo: "9515cbcd-0046-471f-aa75-1e25834de21f",
      status: "RECEBIDA",
      recebidoEm: "2026-09-14T12:00:00Z",
      prazoResposta: "Até 2 dias úteis",
    });
    render(<ContactForm />);
    await preencherObrigatorios();

    fireEvent.click(screen.getByRole("button", { name: /registrar solicitação/i }));

    await waitFor(() => expect(criarSolicitacaoContato).toHaveBeenCalledTimes(1));
    expect(criarSolicitacaoContato).toHaveBeenCalledWith(
      expect.objectContaining({
        nome: "Ana",
        sobrenome: "Silva",
        perfil: "PRODUTOR",
        motivo: "COMPRA",
        consentimento: true,
        versaoAviso: "contato-v1-2026-09-14",
        website: "",
      }),
      "2e70f87e-c421-4bd1-a512-4615819b1959",
    );
    expect(await screen.findByText(/9515cbcd-0046-471f-aa75-1e25834de21f/i)).toBeInTheDocument();
    expect(screen.getByText(/não envia confirmação automática por e-mail/i)).toBeInTheDocument();
  });

  it("reutiliza a chave ao repetir os mesmos dados após falha incerta", async () => {
    vi.mocked(criarSolicitacaoContato).mockRejectedValue(new TypeError("Failed to fetch"));
    render(<ContactForm />);
    await preencherObrigatorios();
    const submit = screen.getByRole("button", { name: /registrar solicitação/i });

    fireEvent.click(submit);
    expect(await screen.findByRole("alert")).toHaveTextContent(/não foi possível confirmar o registro/i);
    fireEvent.click(submit);

    await waitFor(() => expect(criarSolicitacaoContato).toHaveBeenCalledTimes(2));
    expect(vi.mocked(criarSolicitacaoContato).mock.calls[0][1]).toBe(
      vi.mocked(criarSolicitacaoContato).mock.calls[1][1],
    );
  });
});
