import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { AnimatedNumber } from "./AnimatedNumber";

describe("AnimatedNumber", () => {
  it("renderiza número inteiro formatado no padrão pt-BR", () => {
    render(<AnimatedNumber value={4520} />);
    expect(screen.getByText("4.520")).toBeInTheDocument();
  });

  it("renderiza número decimal com a quantidade de casas especificadas", () => {
    render(<AnimatedNumber value={150.67} decimals={2} />);
    expect(screen.getByText("150,67")).toBeInTheDocument();
  });

  it("suporta prefixo e sufixo textuais", () => {
    render(<AnimatedNumber value={125400} suffix=" ha" prefix="Área: " />);
    expect(screen.getByText("Área: 125.400 ha")).toBeInTheDocument();
  });

  it("exibe fallback padrão 'indisponível' para valores nulos ou indefinidos", () => {
    const { rerender } = render(<AnimatedNumber value={null} />);
    expect(screen.getByText("indisponível")).toBeInTheDocument();

    rerender(<AnimatedNumber value={undefined} />);
    expect(screen.getByText("indisponível")).toBeInTheDocument();
  });

  it("permite fallback customizado quando valor é nulo", () => {
    render(<AnimatedNumber value={null} fallback="Sem dados no período" />);
    expect(screen.getByText("Sem dados no período")).toBeInTheDocument();
  });

  it("suporta função de formatação customizada", () => {
    render(
      <AnimatedNumber
        value={45.2}
        formatFn={(val) => `${val.toFixed(1).replace(".", ",")} MW`}
      />
    );
    expect(screen.getByText("45,2 MW")).toBeInTheDocument();
  });
});
