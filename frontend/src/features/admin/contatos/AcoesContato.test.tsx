import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AcoesContato } from "./AcoesContato";
import { montarMailto } from "./links";

const PROTOCOLO = "3f2b8c1e-7a4d-4e9b-9c11-aaaaaaaaaaaa";

describe("AcoesContato", () => {
  it("monta mailto com assunto contendo o protocolo, sem texto da mensagem", () => {
    const href = montarMailto("ana@exemplo.test", PROTOCOLO);
    expect(href).toBe(`mailto:ana@exemplo.test?subject=${encodeURIComponent(`Arqueatec — protocolo ${PROTOCOLO}`)}`);
  });

  it("mostra e-mail e WhatsApp em nova aba com rel seguro", () => {
    render(<AcoesContato protocolo={PROTOCOLO} email="ana@exemplo.test" telefone="(83) 99876-5432" anonimizado={false} />);

    const email = screen.getByRole("link", { name: "Responder por e-mail" });
    expect(email).toHaveAttribute("href", expect.stringContaining(PROTOCOLO));
    expect(email).toHaveAttribute("target", "_blank");
    expect(email).toHaveAttribute("rel", "noopener noreferrer");

    const whatsapp = screen.getByRole("link", { name: "WhatsApp" });
    expect(whatsapp).toHaveAttribute("href", "https://wa.me/5583998765432");
    expect(whatsapp).toHaveAttribute("target", "_blank");
    expect(whatsapp).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("oculta o WhatsApp quando o telefone não é normalizável ou está ausente", () => {
    const { rerender } = render(
      <AcoesContato protocolo={PROTOCOLO} email="ana@exemplo.test" telefone="12345" anonimizado={false} />,
    );
    expect(screen.queryByRole("link", { name: "WhatsApp" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Responder por e-mail" })).toBeInTheDocument();

    rerender(<AcoesContato protocolo={PROTOCOLO} email="ana@exemplo.test" telefone={null} anonimizado={false} />);
    expect(screen.queryByRole("link", { name: "WhatsApp" })).not.toBeInTheDocument();
  });

  it("não renderiza nada para contato anonimizado", () => {
    const { container } = render(
      <AcoesContato protocolo={PROTOCOLO} email="ana@exemplo.test" telefone="(83) 99876-5432" anonimizado />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
