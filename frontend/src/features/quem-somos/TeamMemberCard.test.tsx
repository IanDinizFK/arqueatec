import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { TeamMemberCard } from "./TeamMemberCard";
import type { TeamMember } from "./team-members";

describe("TeamMemberCard component", () => {
  const authorizedMember: TeamMember = {
    id: "pesquisador-1",
    name: "Dr. Carlos Eduardo",
    role: "Diretor Científico",
    image: "/assets/carlos.jpg",
    alt: "Retrato de Dr. Carlos Eduardo em laboratório",
    publicationApproved: true,
  };

  it("deve renderizar o nome em H3, cargo e imagem com alt apropriado (AC-002, AC-004, AC-005)", () => {
    const { container } = render(<TeamMemberCard member={authorizedMember} />);

    const heading = screen.getByRole("heading", { level: 3 });
    expect(heading).toHaveTextContent("Dr. Carlos Eduardo");

    expect(screen.getByText("Diretor Científico")).toBeInTheDocument();

    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "/assets/carlos.jpg");
    expect(img).toHaveAttribute("alt", authorizedMember.alt);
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
    expect(screen.getByText("Dr. Carlos Eduardo")).toBeInTheDocument();
    expect(screen.getByText("Diretor Científico")).toBeInTheDocument();
    expect(screen.getByText(/foto em atualização técnica/i)).toBeInTheDocument();
  });

  it("deve renderizar botão do LinkedIn com atributos corretos quando socialUrl for do LinkedIn", () => {
    const memberWithLinkedIn: TeamMember = {
      ...authorizedMember,
      socialUrl: "https://www.linkedin.com/in/jose-yago-rodrigues-b39a224a/",
    };

    render(<TeamMemberCard member={memberWithLinkedIn} />);

    const link = screen.getByRole("link", {
      name: /perfil de dr\. carlos eduardo no linkedin/i,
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
      name: /currículo lattes de dr\. carlos eduardo no cnpq/i,
    });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", memberWithLattes.socialUrl);
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText("Currículo Lattes")).toBeInTheDocument();
  });
});
