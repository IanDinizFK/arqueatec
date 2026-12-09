export interface TeamMember {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly credentials?: string;
  readonly bio?: string;
  readonly image: string;
  readonly alt: string;
  readonly socialUrl?: string;
  readonly secondaryUrl?: string;
  readonly publicationApproved: true;
  readonly objectPosition?: string;
}

/**
 * Validador estrito de integridade e autorização de publicação de integrante.
 * Garante que nenhum registro com campos essenciais faltantes entre em produção.
 */
export function isAuthorizedTeamMember(member: unknown): member is TeamMember {
  if (!member || typeof member !== "object") return false;
  const m = member as Partial<TeamMember>;
  return (
    typeof m.id === "string" &&
    m.id.trim().length > 0 &&
    typeof m.name === "string" &&
    m.name.trim().length > 0 &&
    !m.name.toLowerCase().includes("nome do") &&
    !m.name.toLowerCase().includes("placeholder") &&
    typeof m.role === "string" &&
    m.role.trim().length > 0 &&
    typeof m.image === "string" &&
    m.image.trim().length > 0 &&
    typeof m.alt === "string" &&
    m.alt.trim().length > 0 &&
    m.publicationApproved === true
  );
}

/**
 * Lista de integrantes oficiais e liderança da Arqueatec.
 * Composta pelos pesquisadores e especialistas reais da empresa.
 */
export const APPROVED_TEAM_MEMBERS: readonly TeamMember[] = [
  {
    id: "jose-yago",
    name: "Dr. José Yago Rodrigues",
    role: "CEO & Fundador",
    credentials: "Doutor em Ciência de Materiais",
    bio: "Liderança científica à frente da formulação do nanobiogel NoFire, conduzindo o desenvolvimento de patentes e validação tecnológica junto à UFPE.",
    image: "/assets/team/jose-yago.jpg",
    alt: "Retrato profissional de Dr. José Yago Rodrigues, CEO da Arqueatec e Doutor em Ciência de Materiais",
    socialUrl: "https://www.linkedin.com/in/jose-yago-rodrigues-b39a224a/",
    publicationApproved: true,
    objectPosition: "top center",
  },
  {
    id: "severino-alves",
    name: "Prof. Dr. Severino Alves Júnior",
    role: "Cofundador & Conselheiro Científico",
    credentials: "Pesquisador 1A do CNPq • Doutor em Química (UFPE) • Membro Titular da ABC",
    bio: "Professor Associado do Departamento de Química Fundamental da UFPE, Pesquisador 1A do CNPq e Membro Titular da Academia Brasileira de Ciências e da APC. Com pós-doutorados na França e em Portugal, 41 patentes e mais de 280 artigos científicos, atua como cofundador e conselheiro científico da Arqueatec, liderando pesquisas em hidrogéis bioinspirados que originaram o NoFire — tecnologia laureada com o Prêmio Nacional FORTEC de Inovação 2026.",
    image: "/assets/team/severino-alves.jpg",
    alt: "Retrato profissional do Prof. Dr. Severino Alves Júnior no laboratório, Cofundador e Conselheiro Científico da Arqueatec",
    socialUrl: "http://lattes.cnpq.br/9563158536061549",
    secondaryUrl: "https://orcid.org/0000-0002-8092-4224",
    publicationApproved: true,
    objectPosition: "28% 20%",
  },
  {
    id: "fernando-montenegro",
    name: "Fernando Montenegro",
    role: "Diretor Comercial",
    credentials: "Mais de 30 anos de experiência executiva",
    bio: "Diretor Comercial com sólida trajetória executiva de mais de 30 anos em organizações de atuação nacional e internacional. Lidera a estratégia de penetração de mercado, o desenvolvimento de parcerias corporativas e a expansão comercial da Arqueatec.",
    image: "/assets/team/fernando-montenegro.jpg",
    alt: "Retrato profissional de Fernando Montenegro, Diretor Comercial da Arqueatec",
    socialUrl: "https://www.linkedin.com/in/fernando-montenegro-420047230/",
    publicationApproved: true,
    objectPosition: "top center",
  },
  {
    id: "ilaria-martina",
    name: "Dra. Ilária Martina",
    role: "Gestão de Projetos Internacionais & P&D",
    credentials: "Doutora em Química",
    bio: "Ilária Martina lidera a Gestão de Projetos Internacionais e de Pesquisa e Desenvolvimento da Arqueatec. Coordena a participação da empresa no Frontier Tech Hub (FTH), programa internacional de aceleração ligado ao Foreign, Commonwealth & Development Office (FCDO), além da área de P&D responsável pela evolução do NoFire.",
    image: "/assets/team/ilaria-martina.jpg",
    alt: "Retrato profissional de Dra. Ilária Martina, responsável pela Gestão de Projetos Internacionais e P&D da Arqueatec",
    socialUrl: "http://lattes.cnpq.br/9789807777112287",
    publicationApproved: true,
    objectPosition: "top center",
  },
  {
    id: "brenda-violane",
    name: "Brenda Violane",
    role: "Controle de Qualidade",
    credentials: "Técnica em Química Industrial & Graduanda em Eng. Química (UFPE)",
    bio: "Técnica em Química Industrial, atualmente cursando Engenharia Química na UFPE. Brenda é uma peça-chave da nossa startup, com atuação fundamental no controle de qualidade.",
    image: "/assets/team/brenda-violane.jpg",
    alt: "Retrato profissional de Brenda Violane, Controle de Qualidade da Arqueatec",
    socialUrl: "http://lattes.cnpq.br/6819005894179919",
    publicationApproved: true,
    objectPosition: "top center",
  },
];
