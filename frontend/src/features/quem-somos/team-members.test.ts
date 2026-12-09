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

  it("deve apresentar a atuação internacional e de P&D de Ilária Martina", () => {
    const ilaria = APPROVED_TEAM_MEMBERS.find((member) => member.id === "ilaria-martina");

    expect(ilaria?.role).toBe("Gestão de Projetos Internacionais & P&D");
    expect(ilaria?.bio).toContain("Frontier Tech Hub (FTH)");
    expect(ilaria?.bio).toContain("Foreign, Commonwealth & Development Office (FCDO)");
    expect(ilaria?.bio).toContain("NoFire");
  });

  it("deve apresentar o perfil científico e de cofundador do Prof. Dr. Severino Alves Júnior", () => {
    const severino = APPROVED_TEAM_MEMBERS.find((member) => member.id === "severino-alves");

    expect(severino).toBeDefined();
    expect(severino?.name).toBe("Prof. Dr. Severino Alves Júnior");
    expect(severino?.role).toBe("Cofundador & Conselheiro Científico");
    expect(severino?.credentials).toContain("Pesquisador 1A do CNPq");
    expect(severino?.credentials).toContain("Membro Titular da ABC");
    expect(severino?.bio).toContain("UFPE");
    expect(severino?.bio).toContain("NoFire");
    expect(severino?.bio).toContain("Prêmio Nacional FORTEC de Inovação 2026");
    expect(severino?.socialUrl).toBe("http://lattes.cnpq.br/9563158536061549");
    expect(severino?.secondaryUrl).toBe("https://orcid.org/0000-0002-8092-4224");
    expect(isAuthorizedTeamMember(severino)).toBe(true);
  });
});
