import { describe, it, expect } from "vitest";
import type { TeamMember } from "./team-members";
import {
  APPROVED_TEAM_MEMBERS,
  isAuthorizedTeamMember,
} from "./team-members";
import { ABOUT_CONTENT } from "./about-content";

describe("team-members and about-content validation", () => {
  it("deve conter introdução institucional e blocos narrativos aprovados (AC-001)", () => {
    expect(ABOUT_CONTENT.intro.title).toBe("Quem Somos");
    expect(ABOUT_CONTENT.storyBlocks.length).toBeGreaterThanOrEqual(3);
    expect(ABOUT_CONTENT.pillars.length).toBe(3);
  });

  it("deve validar corretamente integrantes com todos os dados e publicação autorizada (AC-002)", () => {
    const validMember: TeamMember = {
      id: "m-01",
      name: "Dr. Roberto Silva",
      role: "Pesquisador Chefe",
      image: "/assets/roberto.jpg",
      alt: "Foto de Dr. Roberto Silva",
      publicationApproved: true,
    };

    expect(isAuthorizedTeamMember(validMember)).toBe(true);
  });

  it("deve rejeitar integrantes com autorização ausente ou falsa (AC-002)", () => {
    const unapprovedMember = {
      id: "m-02",
      name: "Maria Santos",
      role: "Química",
      image: "/assets/maria.jpg",
      alt: "Foto de Maria Santos",
      publicationApproved: false,
    };

    expect(isAuthorizedTeamMember(unapprovedMember)).toBe(false);
  });

  it("deve rejeitar integrantes com campos vazios ou nomes genéricos (AC-002, AC-003)", () => {
    const dummyMember = {
      id: "m-03",
      name: "Nome do CO-CEO",
      role: "Co-CEO",
      image: "/assets/dummy.jpg",
      alt: "Foto",
      publicationApproved: true,
    };

    expect(isAuthorizedTeamMember(dummyMember)).toBe(false);
  });

  it("deve assegurar que todos os itens em APPROVED_TEAM_MEMBERS sejam válidos (AC-002)", () => {
    for (const member of APPROVED_TEAM_MEMBERS) {
      expect(isAuthorizedTeamMember(member)).toBe(true);
    }
  });
});
