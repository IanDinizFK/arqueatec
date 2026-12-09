import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FieldMedia } from "./FieldMedia";
import type { FieldMediaConfig } from "./field-records";

const availableMedia: FieldMediaConfig = {
  status: "available",
  youtubeId: "SmSEZIfDxSU",
  title: "NOFIRE durante o III ECIF, em Patos (PB)",
  description: "Registro audiovisual da atividade.",
  credit: "Arqueatec",
};

describe("FieldMedia", () => {
  it("não renderiza nada sem configuração", () => {
    const { container } = render(<FieldMedia />);
    expect(container.firstChild).toBeNull();
  });

  it("carrega o player com privacidade aprimorada somente após o clique", async () => {
    const user = userEvent.setup();
    const { container } = render(<FieldMedia media={availableMedia} />);

    expect(container.querySelector("iframe")).toBeNull();

    await user.click(screen.getByRole("button", { name: `Reproduzir registro audiovisual: ${availableMedia.title}` }));

    const iframe = container.querySelector("iframe");
    expect(iframe).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/SmSEZIfDxSU?autoplay=1&rel=0",
    );
    expect(iframe).toHaveAttribute("title", availableMedia.title);
  });

  it("mostra um estado editorial real para o vídeo ainda sem link", () => {
    render(
      <FieldMedia
        media={{
          status: "comingSoon",
          title: "NoFire — barreira de proteção contra incêndios",
          description: "Espaço reservado para o próximo registro.",
          credit: "Imagens e edição: CMCdigital",
        }}
      />,
    );

    expect(screen.getByText(/vídeo em preparação/i)).toBeInTheDocument();
    expect(screen.getByText(/cmcdigital/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /reproduzir/i })).toBeNull();
  });

  it("não incorpora um ID inválido", () => {
    const { container } = render(
      <FieldMedia media={{ ...availableMedia, youtubeId: "VIDEO_ID" }} />,
    );

    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.getByText(/vídeo em preparação/i)).toBeInTheDocument();
  });
});
