export type NavigationStatus = "published" | "comingSoon";

export interface NavigationItem {
  label: string;
  path: string;
  status: NavigationStatus;
  description?: string;
  translationKey: "home" | "about" | "technology" | "field" | "fires" | "contact";
}

export const MAIN_NAVIGATION_ITEMS: readonly NavigationItem[] = [
  {
    label: "Início",
    path: "/home",
    status: "published",
    description: "Página principal institucional da Arqueatec",
    translationKey: "home",
  },
  {
    label: "Quem Somos",
    path: "/quem-somos",
    status: "published",
    description: "História, propósito e equipe da Arqueatec",
    translationKey: "about",
  },
  {
    label: "Tecnologia Exclusiva",
    path: "/tecnologia-exclusiva",
    status: "published",
    description: "Soluções e nanotecnologia NoFire antichamas",
    translationKey: "technology",
  },
  {
    label: "Resultados em Campo",
    path: "/resultados-em-campo",
    status: "published",
    description: "Casos de sucesso, evidências e aplicações práticas",
    translationKey: "field",
  },
  {
    label: "Painel de Queimadas no Brasil",
    path: "/queimadas",
    status: "published",
    description: "Painel analítico e territorial de monitoramento de queimadas",
    translationKey: "fires",
  },
  {
    label: "Fale com a Arqueatec",
    path: "/fale-com-a-arqueatec",
    status: "published",
    description: "Canais de contato direto e atendimento",
    translationKey: "contact",
  },
] as const;

export const CONTACT_INFO = {
  email: "contato@arqueatec.com.br",
  instagram: "https://www.instagram.com/arqueatec/",
  linkedin: "https://linkedin.com/company/arqueatec",
} as const;
