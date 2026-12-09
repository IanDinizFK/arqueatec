import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { TeamMemberCard } from "./TeamMemberCard";
import type { TeamMember } from "./team-members";

describe("TeamMemberCard component", () => {
  // O cartão resolve cargo/alt pelo catálogo i18n (messages.about.localized.members)
  // usando o id do integrante; por isso o fixture usa um id real.
  const localizedAlt =
    "Retrato profissional de Fernando Montenegro, diretor comercial da Arqueatec";
  const authorizedMember: TeamMember = {
    id: "fernando-montenegro",
    name: "Fernando Montenegro",
    role: "Diretor Comercial",
    image: "/assets/carlos.jpg",
    alt: "Retrato de Fernando Montenegro",
    publicationApproved: true,
  };

  it("deve renderizar o nome em H3, cargo e imagem com alt apropriado (AC-002, AC-004, AC-005)", () => {
    const { container } = render(<TeamMemberCard member={authorizedMember} />);

    const heading = screen.getByRole("heading", { level: 3 });
    expect(heading).toHaveTextContent("Fernando Montenegro");

    expect(screen.getByText("Diretor Comercial")).toBeInTheDocument();

    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "/assets/carlos.jpg");
    expect(img).toHaveAttribute("alt", localizedAlt);
  });

  it("não deve renderizar cartão se o integrante não tiver autorização expressa (AC-002)", () => {
    const unauthorizedMember = {
      ...authorizedMember,
      publicationApproved: false,
    } as unknown as TeamMember;

    const { container } = render(<TeamMemberCard member={unauthorizedMember} />);
    expect(container.firstChild).toBeNull();
  });

  it("deve preservar nome e cargo visíveis se a imagem falhar (AC-005)", () => {
    const { container } = render(<TeamMemberCard member={authorizedMember} />);

    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();

    // Simula evento de erro no carregamento da imagem
    if (img) {
      fireEvent.error(img);
    }

    // A imagem falhou, mas nome e cargo continuam legíveis
    expect(screen.getByText("Fernando Montenegro")).toBeInTheDocument();
    expect(screen.getByText("Diretor Comercial")).toBeInTheDocument();
    expect(screen.getByText(/foto em atualização técnica/i)).toBeInTheDocument();
  });

  it("deve renderizar botão do LinkedIn com atributos corretos quando socialUrl for do LinkedIn", () => {
    const memberWithLinkedIn: TeamMember = {
      ...authorizedMember,
      socialUrl: "https://www.linkedin.com/in/jose-yago-rodrigues-b39a224a/",
    };

    render(<TeamMemberCard member={memberWithLinkedIn} />);

    const link = screen.getByRole("link", {
      name: /perfil de fernando montenegro no linkedin/i,
    });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", memberWithLinkedIn.socialUrl);
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText("LinkedIn")).toBeInTheDocument();
  });

  it("deve renderizar botão de Currículo Lattes com atributos corretos quando socialUrl for do CNPq/Lattes", () => {
    const memberWithLattes: TeamMember = {
      ...authorizedMember,
      socialUrl: "http://lattes.cnpq.br/9789807777112287",
    };

    render(<TeamMemberCard member={memberWithLattes} />);

    const link = screen.getByRole("link", {
      name: /currículo lattes de fernando montenegro no cnpq/i,
    });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", memberWithLattes.socialUrl);
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText("Currículo Lattes")).toBeInTheDocument();
  });

  it("deve renderizar botão de ORCID e múltiplos links quando secondaryUrl for fornecido", () => {
    const memberWithBoth: TeamMember = {
      ...authorizedMember,
      socialUrl: "http://lattes.cnpq.br/9563158536061549",
      secondaryUrl: "https://orcid.org/0000-0002-8092-4224",
    };

    render(<TeamMemberCard member={memberWithBoth} />);

    const lattesLink = screen.getByRole("link", {
      name: /currículo lattes de fernando montenegro no cnpq/i,
    });
    expect(lattesLink).toBeInTheDocument();
    expect(lattesLink).toHaveAttribute("href", memberWithBoth.socialUrl);

    const orcidLink = screen.getByRole("link", {
      name: /perfil de fernando montenegro no orcid/i,
    });
    expect(orcidLink).toBeInTheDocument();
    expect(orcidLink).toHaveAttribute("href", memberWithBoth.secondaryUrl);
    expect(orcidLink).toHaveAttribute("target", "_blank");
    expect(screen.getByText("ORCID")).toBeInTheDocument();
  });
});
