export interface AboutPageIntro {
  readonly eyebrow?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly description: string;
  readonly badge?: string;
}

export interface InstitutionalStoryBlock {
  readonly id: string;
  readonly title: string;
  readonly content: string;
  readonly highlight?: string;
}

export interface InstitutionalPillar {
  readonly id: string;
  readonly title: string;
  readonly description: string;
}

export interface AboutContent {
  readonly intro: AboutPageIntro;
  readonly storyBlocks: readonly InstitutionalStoryBlock[];
  readonly pillars: readonly InstitutionalPillar[];
}

export const ABOUT_CONTENT: AboutContent = {
  intro: {
    title: "Quem Somos",
    subtitle: "Ciência de Fronteira e Inovação para a Proteção para o Meio ambiente",
    description:
      "A Arqueatec nasceu da convergência entre nanotecnologia avançada, responsabilidade ambiental e segurança operacional para o agronegócio, desenvolvendo formulações ativas para preservar as florestas e ativos rurais",
  },
  storyBlocks: [
    {
      id: "origem-e-missao",
      title: "Origem e Propósito Institucional",
      content:
        "Fundada com o compromisso de enfrentar os impactos devastadores do fogo em lavouras, pastagens e biomas nativos, a Arqueatec direciona o poder da nanotecnologia para criar barreiras térmicas eficientes que resguardam a produção agrícola e o equilíbrio ambiental.",
      highlight:
        "Soluções ativas formuladas para agir preventivamente antes que o fogo tome proporções incontroláveis.",
    },
    {
      id: "pesquisa-e-inovacao",
      title: "Rigor Científico e Desenvolvimento Próprio",
      content:
        "Nossa atuação apoia-se em pesquisa contínua e química de precisão. Desenvolvemos compostos retardantes que aderem à matéria vegetal e atuam na cinética da combustão, proporcionando resistência térmica sem comprometer as propriedades do solo ou do ar.",
      highlight:
        "Formulação patenteada, estável em campo e compatível com sistemas convencionais de pulverização.",
    },
    {
      id: "sustentabilidade-ativa",
      title: "Responsabilidade Ecológica e Segurança Operacional",
      content:
        "Acreditamos que a proteção contra o fogo não pode gerar novos passivos. Por isso, a formulação NoFire é isenta de halogênios e metais pesados, possuindo perfil biodegradável que respeita a fauna, os mananciais hídricos e os operadores em campo.",
      highlight:
        "Compromisso inegociável com a segurança toxicológica e ambiental de toda a cadeia produtiva.",
    },
  ],
  pillars: [
    {
      id: "pilar-ciencia",
      title: "Excelência Científica",
      description:
        "Validação experimental fundamentada em ensaios controlados, métodos rastreáveis e parâmetros térmicos rigorosos.",
    },
    {
      id: "pilar-impacto",
      title: "Preservação no Campo",
      description:
        "Mitigação direta de perdas econômicas e ecológicas em culturas de alta densidade, florestas e reservas ambientais.",
    },
    {
      id: "pilar-governanca",
      title: "Transparência Institucional",
      description:
        "Comunicação técnica responsável, distinção clara entre testes e resultados, e respeito integral a normas de conformidade.",
    },
  ],
};
