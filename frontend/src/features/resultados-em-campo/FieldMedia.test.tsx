import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { FieldMedia } from "./FieldMedia";
import type { FieldMediaConfig } from "./field-records";

describe("FieldMedia component", () => {
  const validMedia: FieldMediaConfig = {
    url: "https://www.youtube-nocookie.com/embed/valid123",
    title: "Demonstração em Aceiro",
    description: "Gravação documentando a barreira após passagem do fogo.",
    credit: "Registro Técnico — Arqueatec",
  };

  it("não deve renderizar nada se a mídia não for fornecida (AC-005)", () => {
    const { container } = render(<FieldMedia />);
    expect(container.firstChild).toBeNull();
  });

  it("não deve renderizar nada se approvalState não for 'approved' (AC-004, AC-005)", () => {
    const { container } = render(
      <FieldMedia media={validMedia} approvalState={undefined} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("não deve renderizar iframe se a URL contiver 'VIDEO_ID' ou 'placeholder' (AC-005)", () => {
    const dummyMedia: FieldMediaConfig = {
      ...validMedia,
      url: "https://www.youtube.com/embed/VIDEO_ID",
    };

    const { container } = render(
      <FieldMedia media={dummyMedia} approvalState="approved" />
    );
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.firstChild).toBeNull();
  });

  it("deve renderizar o título, crédito, iframe e alternativa textual quando os metadados estiverem completos e aprovados (AC-004, AC-006)", () => {
    const { container } = render(
      <FieldMedia media={validMedia} approvalState="approved" />
    );

    expect(screen.getByText("Demonstração em Aceiro")).toBeInTheDocument();
    expect(screen.getByText(/registro e crédito: registro técnico — arqueatec/i)).toBeInTheDocument();
    expect(screen.getByText(validMedia.description)).toBeInTheDocument();

    const iframe = container.querySelector("iframe");
    expect(iframe).toBeInTheDocument();
    expect(iframe).toHaveAttribute("src", validMedia.url);
    expect(iframe).toHaveAttribute("title", validMedia.title);
  });
});
