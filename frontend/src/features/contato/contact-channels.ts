import { CONTACT_INFO } from "../../config/navigation";

export type ChannelId = "email" | "linkedin" | "instagram";

export interface ContactChannel {
  id: ChannelId;
  title: string;
  category: "corporativo" | "institucional" | "redes";
  value: string;
  href: string;
  isExternal: boolean;
  actionLabel: string;
  accessibleLabel: string;
  responseExpectation: string;
  description: string;
  highlights: readonly string[];
}

export interface EmailTopicPreset {
  id: string;
  label: string;
  subject: string;
  bodyTemplate: string;
}

export interface ContactGuidanceItem {
  id: string;
  topic: string;
  detail: string;
}

/**
 * Tópicos rápidos para pré-configurar o e-mail no cliente do usuário.
 * Agiliza o contato sem coletar NENHUM dado na SPA (AC-001, AC-002).
 */
export const EMAIL_TOPIC_PRESETS: readonly EmailTopicPreset[] = [
  {
    id: "aceiros",
    label: "Proteção de Aceiros & Canavial",
    subject: "[NoFire Consulta] Proteção de Aceiros e Cana-de-Açúcar",
    bodyTemplate:
      "Olá equipe Arqueatec,\n\nGostaria de informações técnicas e valores para aplicação preventiva de NoFire em aceiros e área de biomassa.\n\n- Região/Estado:\n- Área estimada (ha/km de aceiro):\n- Telefone para contato:\n",
  },
  {
    id: "silvicultura",
    label: "Silvicultura & Eucalipto",
    subject: "[NoFire Consulta] Aplicação em Silvicultura e Florestas Plantadas",
    bodyTemplate:
      "Olá equipe Arqueatec,\n\nTenho interesse em entender o protocolo de teste piloto do NoFire para proteção de floresta plantada/silvicultura.\n\n- Região:\n- Extensão da área:\n- Desafios atuais de combate:\n",
  },
  {
    id: "parceria",
    label: "Parceria Científica / Distribuição",
    subject: "[NoFire Parceria] Proposta Institucional ou Comercial",
    bodyTemplate:
      "Olá Dr. José Yago e time Arqueatec,\n\nGostaria de agendar uma reunião sobre oportunidade de parceria / distribuição / pesquisa conjunta com a Arqueatec.\n\n- Empresa/Instituição:\n- Escopo de interesse:\n",
  },
] as const;

/**
 * Catálogo centralizado e tipado de canais de contato direto da Arqueatec.
 * Segue estritamente a política de Zero Coleta de Dados Pessoais na SPA (AC-001, AC-002, AC-004).
 */
export const CONTACT_CHANNELS: readonly ContactChannel[] = [
  {
    id: "email",
    title: "E-mail Corporativo & Técnico",
    category: "corporativo",
    value: CONTACT_INFO.email,
    href: `mailto:${CONTACT_INFO.email}`,
    isExternal: false,
    actionLabel: "Abrir no seu E-mail",
    accessibleLabel: `Enviar e-mail para ${CONTACT_INFO.email}`,
    responseExpectation: "Retorno em até 24h úteis",
    description:
      "Canal prioritário para produtores rurais, usinas, distribuidores e parceiros técnicos. Sua mensagem chega diretamente aos fundadores e engenheiros.",
    highlights: [
      "Atendimento direto com Dr. José Yago e equipe técnica",
      "Envio de fichas técnicas e ensaios de ecotoxicologia",
      "Agendamento de testes de campo e laudos analíticos",
    ],
  },
  {
    id: "linkedin",
    title: "LinkedIn Institucional",
    category: "institucional",
    value: "linkedin.com/company/arqueatec",
    href: CONTACT_INFO.linkedin,
    isExternal: true,
    actionLabel: "Conectar no LinkedIn",
    accessibleLabel: "Perfil oficial da Arqueatec no LinkedIn (abre em nova aba)",
    responseExpectation: "Publicações & conexões corporativas",
    description:
      "Acompanhe comunicados oficiais, artigos técnicos, conquistas em editais de inovação e marcos da nanotecnologia brasileira antichamas.",
    highlights: [
      "Artigos e publicações do corpo científico",
      "Conexões B2B com o agronegócio e cooperativas",
      "Oportunidades de colaboração institucional",
    ],
  },
  {
    id: "instagram",
    title: "Instagram Oficial",
    category: "redes",
    value: "@arqueatec",
    href: CONTACT_INFO.instagram,
    isExternal: true,
    actionLabel: "Seguir no Instagram",
    accessibleLabel: "Perfil oficial da Arqueatec no Instagram (abre em nova aba)",
    responseExpectation: "Registros em campo & bastidores",
    description:
      "Veja vídeos reais de testes com queima de biomassa, demonstrações do gel NoFire, participação em feiras agro e o cotidiano da equipe.",
    highlights: [
      "Vídeos de demonstrações práticas com chamas",
      "Cobertura de eventos e rodadas de negócios",
      "Canal direto de mensagens rápidas (DM)",
    ],
  },
] as const;

/**
 * Guia de orientação para primeiro contato: ajuda o visitante a estruturar
 * a mensagem com agilidade, sem necessidade de formulário.
 */
export const CONTACT_GUIDANCE_ITEMS: readonly ContactGuidanceItem[] = [
  {
    id: "location",
    topic: "Região & Município",
    detail: "Informe a localização da fazenda ou polo industrial para alinhamento logístico e análise de relevo/clima.",
  },
  {
    id: "crop",
    topic: "Cultura ou Biomassa",
    detail: "Especifique o tipo de cultura (cana-de-açúcar, eucalipto, pastagem ou grãos) para cálculo de dosagem e viscosidade.",
  },
  {
    id: "objective",
    topic: "Objetivo do Contato",
    detail: "Indique se deseja proteção preventiva de aceiros, combate ativo de borda, teste piloto ou distribuição.",
  },
] as const;

/**
 * Declaração formal de transparência e privacidade por design (AC-001).
 */
export const PRIVACY_STATEMENT = {
  badge: "Privacidade por Padrão",
  title: "Contato Direto sem Intermediários ou Coleta Oculta",
  description:
    "A Arqueatec respeita sua privacidade: esta página não contém formulários de captura, scripts de rastreamento invasivos ou armazenamento de cookies analíticos no seu navegador. Sua comunicação acontece de forma autônoma e direta pelo canal de sua preferência.",
} as const;

/**
 * Protocolo de Atendimento Técnico em 3 etapas transparentes.
 */
export const PROTOCOL_STEPS = [
  {
    step: "01",
    title: "Triagem Técnica",
    description: "Análise da cultura, biomassa e extensão da propriedade pelos nossos especialistas.",
  },
  {
    step: "02",
    title: "Alinhamento com Pesquisadores",
    description: "Contato direto por e-mail ou videoconferência para dimensionar a solução NoFire.",
  },
  {
    step: "03",
    title: "Protocolo de Ensaio ou Piloto",
    description: "Definição do plano de aplicação em campo com acompanhamento dos parâmetros de segurança.",
  },
] as const;
