export type NavigationStatus = "published" | "comingSoon";

export interface NavigationItem {
  label: string;
  path: string;
  status: NavigationStatus;
  description?: string;
}

export const MAIN_NAVIGATION_ITEMS: readonly NavigationItem[] = [
  {
    label: "Início",
    path: "/home",
    status: "published",
    description: "Página principal institucional da Arqueatec",
  },
  {
    label: "Quem Somos",
    path: "/quem-somos",
    status: "published",
    description: "História, propósito e equipe da Arqueatec",
  },
  {
    label: "Tecnologia Exclusiva",
    path: "/tecnologia-exclusiva",
    status: "published",
    description: "Soluções e nanotecnologia NoFire antichamas",
  },
  {
    label: "Resultados em Campo",
    path: "/resultados-em-campo",
    status: "published",
    description: "Casos de sucesso, evidências e aplicações práticas",
  },
  {
    label: "QueimadasR",
    path: "/queimadas",
    status: "published",
    description: "Painel analítico e territorial de monitoramento de queimadas",
  },
  {
    label: "Fale com a Arqueatec",
    path: "/fale-com-a-arqueatec",
    status: "published",
    description: "Canais de contato direto e atendimento",
  },
] as const;

export const CONTACT_INFO = {
  email: "contato@arqueatec.com.br",
  instagram: "https://www.instagram.com/arqueatec/",
  linkedin: "https://linkedin.com/company/arqueatec",
} as const;
