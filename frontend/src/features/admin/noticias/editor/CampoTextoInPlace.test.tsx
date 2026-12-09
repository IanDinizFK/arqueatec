import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CampoTextoInPlace, type CampoTextoInPlaceProps } from "./CampoTextoInPlace";

function Controlado(props: Partial<CampoTextoInPlaceProps> & { readonly inicial?: string }) {
  const [valor, setValor] = useState(props.inicial ?? "");
  return (
    <CampoTextoInPlace
      id="noticia-titulo"
      rotulo="Título"
      variante="titulo"
      limite={20}
      placeholder="Clique para escrever o título"
      {...props}
      valor={valor}
      onChange={(novo) => {
        setValor(novo);
        props.onChange?.(novo);
      }}
    />
  );
}

describe("CampoTextoInPlace", () => {
  it("expõe o campo com o rótulo como nome acessível e o placeholder visível", () => {
    render(<Controlado />);

    const campo = screen.getByRole("textbox", { name: "Título" });
    expect(campo).toHaveAttribute("id", "noticia-titulo");
    expect(campo).toHaveAttribute("placeholder", "Clique para escrever o título");
  });

  it("aplica o limite exato por maxLength, sem folga", () => {
    render(<Controlado limite={200} />);

    expect(screen.getByRole("textbox", { name: "Título" })).toHaveAttribute("maxlength", "200");
  });

  it("não deixa passar do limite nem ao colar texto maior", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlado limite={5} onChange={onChange} />);

    const campo = screen.getByRole("textbox", { name: "Título" });
    await user.click(campo);
    await user.paste("abcdefghij");

    expect(campo).toHaveValue("abcde");
    expect(onChange).toHaveBeenLastCalledWith("abcde");
  });

  it("não aceita quebra de linha: Enter é ignorado e quebras coladas viram espaço", async () => {
    const user = userEvent.setup();
    render(<Controlado limite={50} />);

    const campo = screen.getByRole("textbox", { name: "Título" });
    await user.click(campo);
    await user.type(campo, "Um{Enter}dois");
    expect(campo).toHaveValue("Umdois");

    await user.clear(campo);
    await user.paste("linha 1\nlinha 2");
    expect(campo).toHaveValue("linha 1 linha 2");
  });

  it("liga o contador ao campo por aria-describedby e o mostra ao focar", async () => {
    const user = userEvent.setup();
    render(<Controlado inicial="abc" />);

    const campo = screen.getByRole("textbox", { name: "Título" });
    expect(campo).toHaveAccessibleDescription(/3\/20/);

    await user.click(campo);
    expect(screen.getByText(/^3\/20/)).toBeVisible();
  });

  it("mostra o contador perto do limite mesmo sem foco", () => {
    render(<Controlado inicial={"x".repeat(19)} />);

    expect(screen.getByText(/^19\/20/)).toBeVisible();
  });

  it("mostra o erro junto ao campo, anuncia como alerta e inclui na descrição", () => {
    render(<Controlado erro="Informe o título." />);

    const campo = screen.getByRole("textbox", { name: "Título" });
    expect(screen.getByRole("alert")).toHaveTextContent("Informe o título.");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription(/Informe o título\./);
  });

  it("sem erro, não marca o campo como inválido", () => {
    render(<Controlado />);

    expect(screen.getByRole("textbox", { name: "Título" })).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("herda a tipografia do contêiner em vez de definir a sua", () => {
    render(
      <h1 style={{ fontSize: "48px", fontWeight: 800, lineHeight: "1.02", letterSpacing: "-0.045em" }}>
        <Controlado />
      </h1>,
    );

    const campo = screen.getByRole("textbox", { name: "Título" });
    const estilo = getComputedStyle(campo);
    expect(estilo.fontSize).toBe("48px");
    expect(estilo.fontWeight).toBe("800");
    expect(estilo.lineHeight).toBe("1.02");
    expect(estilo.letterSpacing).toBe("-0.045em");
  });

  it("não gera elementos de bloco dentro de h1 ou p", () => {
    const erros = vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(
      <p>
        <Controlado variante="resumo" erro="Informe o resumo." />
      </p>,
    );

    expect(erros).not.toHaveBeenCalled();
    erros.mockRestore();
  });
});
