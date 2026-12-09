/**
 * API falsa em memória para os testes E2E do painel administrativo (specs 025–028).
 *
 * Não há backend nos testes: tudo que o front chama em `**\/api/v1/**` é respondido aqui, com
 * estado mantido por teste, de modo que POST/PUT/PATCH apareçam nos GET seguintes (inclusive
 * nas rotas públicas de notícias).
 */
import { randomUUID } from "node:crypto";
import type { Page, Route } from "@playwright/test";

/* ----------------------------------------------------------------------------------------- */
/* Constantes                                                                                */
/* ----------------------------------------------------------------------------------------- */

export const ADMIN_EMAIL = "admin@arqueatec.com.br";
export const ADMIN_SENHA = "senha-correta-123";
export const ADMIN_PUBLIC_ID = "11111111-1111-4111-8111-111111111111";

/** PNG 1x1 (cinza) servido por `GET /public/imagens/{id}`. */
export const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8//8/AwAI/AL+XJ/PXQAAAABJRU5ErkJggg==",
  "base64",
);

/** Arquivo de imagem para `setInputFiles`. */
export function arquivoPng(nome: string) {
  return { name: nome, mimeType: "image/png", buffer: PNG_1X1 };
}

/* ----------------------------------------------------------------------------------------- */
/* Tipos                                                                                     */
/* ----------------------------------------------------------------------------------------- */

export interface ImagemFake {
  publicId: string;
  url: string;
  contentType: string;
  sizeBytes: number;
  width: number;
  height: number;
}

export interface NoticiaFake {
  publicId: string;
  slug: string;
  tag: string;
  titulo: string;
  resumo: string;
  conteudo: string;
  dataPublicacao: string | null;
  imagemPublicId: string | null;
  imagemUrl: string | null;
  imagemAlt: string | null;
  destino: string | null;
  estado: "RASCUNHO" | "PUBLICADO" | "ARQUIVADO";
  ordem: number;
  versao: number;
  formatoConteudo: "TEXTO" | "DOCUMENTO_V1";
}

export interface ContatoFake {
  protocolo: string;
  nome: string | null;
  sobrenome: string | null;
  localizacao: string | null;
  email: string | null;
  telefone: string | null;
  perfil: string;
  motivo: string;
  produtos: string[];
  mensagem: string | null;
  statusAtendimento: "RECEBIDA" | "EM_ATENDIMENTO" | "CONCLUIDA" | "CANCELADA";
  statusEmail: "PENDENTE" | "ENVIADO" | "FALHA";
  versaoAviso: string | null;
  consentimentoEm: string | null;
  recebidoEm: string;
  retencaoAte: string | null;
  anonimizadoEm: string | null;
  versao: number;
}

export interface RegistroRequisicao {
  method: string;
  /** Caminho sem o prefixo `/api/v1`. */
  path: string;
  search: string;
  headers: Record<string, string>;
  body: string | null;
}

export interface ApiFake {
  noticias: Map<string, NoticiaFake>;
  imagens: Map<string, ImagemFake>;
  contatos: Map<string, ContatoFake>;
  requisicoes: RegistroRequisicao[];
  /** Simula o cookie HttpOnly de refresh: `true` após login (e enquanto a sessão existir). */
  cookieRefresh: boolean;
  /** Último access token emitido (as rotas `/admin/**` exigem exatamente este). */
  tokenAtual: string | null;
  emissoesToken: number;
  /** Próximo PUT em notícia simula edição concorrente: altera o servidor e responde 409. */
  conflitoNoProximoPut: boolean;
  /** Próximo PATCH de estado de contato responde 409 (e o contato é alterado no servidor). */
  conflitoNoProximoPatchContato: boolean;
  /** Se definido, `GET /public/noticias*` responde com este status. */
  statusPublico: number | null;
  /** Atraso artificial (ms) para respostas de rotas administrativas de notícias. */
  atrasoMs: number;
  /** Simula perda de conexão: toda requisição à API falha na rede (o `setOffline` do contexto não afeta rotas simuladas). */
  semRede: boolean;
  /** Quantas vezes cada rota casou, por `METODO caminho`. */
  contagem(metodo: string, prefixoCaminho: string): number;
  requisicoesDe(metodo: string, prefixoCaminho: string): RegistroRequisicao[];
}

/* ----------------------------------------------------------------------------------------- */
/* Dados iniciais                                                                            */
/* ----------------------------------------------------------------------------------------- */

export const IMAGEM_SEED_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
export const SLUG_DOCUMENTO = "fogo-no-cerrado-novas-regras";
export const URL_EXTERNA = "https://www.inpe.br/queimadas";

export function documentoSeed(): object {
  return {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Primeiro parágrafo da notícia estruturada." }] },
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Subtítulo da matéria" }] },
      {
        type: "bulletList",
        content: [
          { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Item alfa da lista" }] }] },
          { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Item beta da lista" }] }] },
        ],
      },
      {
        type: "blockquote",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Uma citação relevante do especialista." }] }],
      },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Veja o " },
          { type: "text", text: "painel do INPE", marks: [{ type: "link", attrs: { href: URL_EXTERNA } }] },
          { type: "text", text: " para detalhes." },
        ],
      },
      {
        type: "figura",
        attrs: { imagemPublicId: IMAGEM_SEED_ID, alt: "Mapa de focos de calor no Cerrado", legenda: "Focos detectados em setembro" },
      },
    ],
  };
}

function imagensDoConteudo(store: ApiFake, conteudo: string, formato: string) {
  if (formato !== "DOCUMENTO_V1") return [];
  let doc: { content?: Array<{ type: string; attrs?: { imagemPublicId?: string } }> };
  try {
    doc = JSON.parse(conteudo);
  } catch {
    return [];
  }
  const ids = (doc.content ?? [])
    .filter((no) => no.type === "figura" && no.attrs?.imagemPublicId)
    .map((no) => no.attrs!.imagemPublicId!);
  return ids.flatMap((id) => {
    const imagem = store.imagens.get(id);
    return imagem ? [{ publicId: id, url: imagem.url, largura: imagem.width, altura: imagem.height }] : [];
  });
}

function dtoAdmin(store: ApiFake, n: NoticiaFake) {
  return { ...n, imagensConteudo: imagensDoConteudo(store, n.conteudo, n.formatoConteudo) };
}

function dtoPublico(store: ApiFake, n: NoticiaFake) {
  const { estado: _estado, ordem: _ordem, versao: _versao, ...resto } = n;
  return {
    ...resto,
    imagensConteudo: imagensDoConteudo(store, n.conteudo, n.formatoConteudo),
  };
}

export function noticiaSeedDocumento(): NoticiaFake {
  return {
    publicId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    slug: SLUG_DOCUMENTO,
    tag: "Pesquisa",
    titulo: "Novas regras para o fogo no Cerrado",
    resumo: "Resumo da notícia estruturada vinda do backend de teste.",
    conteudo: JSON.stringify(documentoSeed()),
    dataPublicacao: "2026-09-01T12:00:00Z",
    imagemPublicId: null,
    imagemUrl: null,
    imagemAlt: null,
    destino: null,
    estado: "PUBLICADO",
    ordem: 0,
    versao: 3,
    formatoConteudo: "DOCUMENTO_V1",
  };
}

export function noticiaSeedTexto(): NoticiaFake {
  return {
    publicId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    slug: "noticia-em-texto-simples",
    tag: "Institucional",
    titulo: "Notícia legada em texto simples",
    resumo: "Resumo da notícia legada.",
    conteudo: "Corpo em texto simples da notícia legada.",
    dataPublicacao: "2026-08-15T12:00:00Z",
    imagemPublicId: null,
    imagemUrl: null,
    imagemAlt: null,
    destino: null,
    estado: "PUBLICADO",
    ordem: 0,
    versao: 1,
    formatoConteudo: "TEXTO",
  };
}

export function noticiaSeedRascunho(): NoticiaFake {
  return {
    publicId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    slug: "rascunho-em-andamento",
    tag: "Pesquisa",
    titulo: "Rascunho em andamento",
    resumo: "Resumo do rascunho que ainda será revisado.",
    conteudo: JSON.stringify({
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Texto original do rascunho salvo no servidor." }] }],
    }),
    dataPublicacao: null,
    imagemPublicId: null,
    imagemUrl: null,
    imagemAlt: null,
    destino: null,
    estado: "RASCUNHO",
    ordem: 0,
    versao: 1,
    formatoConteudo: "DOCUMENTO_V1",
  };
}

export const PROTOCOLO_RECEBIDA = "1a2b3c4d-0001-4000-8000-000000000001";
export const PROTOCOLO_RECEBIDA_2 = "2a2b3c4d-0002-4000-8000-000000000002";
export const PROTOCOLO_EM_ATENDIMENTO = "3a2b3c4d-0003-4000-8000-000000000003";
export const PROTOCOLO_FALHA = "4a2b3c4d-0004-4000-8000-000000000004";

function contato(parcial: Partial<ContatoFake> & Pick<ContatoFake, "protocolo">): ContatoFake {
  return {
    nome: "Maria",
    sobrenome: "Souza",
    localizacao: "Sorriso, MT",
    email: "maria.souza@example.com",
    telefone: "(65) 99999-1234",
    perfil: "PRODUTOR",
    motivo: "COMPRA",
    produtos: ["Arqueatec NoFire"],
    mensagem: "Gostaria de um orçamento para 500 hectares.",
    statusAtendimento: "RECEBIDA",
    statusEmail: "ENVIADO",
    versaoAviso: "2026-01",
    consentimentoEm: "2026-09-08T13:00:00Z",
    recebidoEm: "2026-09-08T13:00:00Z",
    retencaoAte: "2027-03-07T13:00:00Z",
    anonimizadoEm: null,
    versao: 0,
    ...parcial,
  };
}

export function contatosSeed(): ContatoFake[] {
  return [
    contato({ protocolo: PROTOCOLO_RECEBIDA, nome: "Maria", sobrenome: "Souza", recebidoEm: "2026-09-10T15:00:00Z" }),
    contato({
      protocolo: PROTOCOLO_RECEBIDA_2,
      nome: "João",
      sobrenome: "Pereira",
      email: "joao.pereira@example.com",
      telefone: "(11) 98888-7777",
      perfil: "COOPERATIVA_AGROINDUSTRIA",
      motivo: "REVENDA",
      recebidoEm: "2026-09-09T10:00:00Z",
    }),
    contato({
      protocolo: PROTOCOLO_EM_ATENDIMENTO,
      nome: "Ana",
      sobrenome: "Lima",
      email: "ana.lima@example.com",
      telefone: null,
      statusAtendimento: "EM_ATENDIMENTO",
      motivo: "DUVIDAS_PRODUTOS",
      recebidoEm: "2026-09-05T09:00:00Z",
      versao: 1,
    }),
    contato({
      protocolo: PROTOCOLO_FALHA,
      nome: "Carlos",
      sobrenome: "Nunes",
      email: "carlos.nunes@example.com",
      telefone: "(66) 3421-5566",
      statusAtendimento: "CONCLUIDA",
      statusEmail: "FALHA",
      motivo: "PESQUISA_ACADEMICA",
      perfil: "PESQUISA_UNIVERSIDADE",
      recebidoEm: "2026-09-01T09:00:00Z",
      versao: 2,
    }),
  ];
}

/* ----------------------------------------------------------------------------------------- */
/* Fábrica do armazenamento                                                                  */
/* ----------------------------------------------------------------------------------------- */

export interface OpcoesApiFake {
  noticias?: NoticiaFake[];
  contatos?: ContatoFake[];
  /** Começa com sessão ativa (cookie de refresh válido). */
  logado?: boolean;
}

export function criarApiFake(opcoes: OpcoesApiFake = {}): ApiFake {
  const store: ApiFake = {
    noticias: new Map(),
    imagens: new Map(),
    contatos: new Map(),
    requisicoes: [],
    cookieRefresh: Boolean(opcoes.logado),
    tokenAtual: null,
    emissoesToken: 0,
    conflitoNoProximoPut: false,
    conflitoNoProximoPatchContato: false,
    statusPublico: null,
    atrasoMs: 0,
    semRede: false,
    contagem(metodo, prefixo) {
      return store.requisicoesDe(metodo, prefixo).length;
    },
    requisicoesDe(metodo, prefixo) {
      return store.requisicoes.filter((r) => r.method === metodo && r.path.startsWith(prefixo));
    },
  };
  // Cópias: os testes alteram o armazenamento sem contaminar as sementes compartilhadas.
  for (const n of opcoes.noticias ?? [noticiaSeedDocumento(), noticiaSeedTexto()]) store.noticias.set(n.publicId, { ...n });
  for (const c of opcoes.contatos ?? contatosSeed()) store.contatos.set(c.protocolo, { ...c, produtos: [...c.produtos] });
  store.imagens.set(IMAGEM_SEED_ID, {
    publicId: IMAGEM_SEED_ID,
    url: `/api/v1/public/imagens/${IMAGEM_SEED_ID}`,
    contentType: "image/png",
    sizeBytes: PNG_1X1.length,
    width: 800,
    height: 450,
  });
  return store;
}

/* ----------------------------------------------------------------------------------------- */
/* Roteador                                                                                  */
/* ----------------------------------------------------------------------------------------- */

const ORIGEM_PADRAO = "http://localhost:5173";

function cabecalhosCors(origem: string | undefined): Record<string, string> {
  return {
    "access-control-allow-origin": origem ?? ORIGEM_PADRAO,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "authorization, content-type, accept, x-arqueatec-csrf",
    "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "access-control-expose-headers": "content-disposition",
    vary: "Origin",
  };
}

function json(route: Route, status: number, corpo: unknown, extra: Record<string, string> = {}, origem?: string) {
  return route.fulfill({
    status,
    contentType: "application/json",
    headers: { ...cabecalhosCors(origem), ...extra },
    body: JSON.stringify(corpo),
  });
}

function problema(route: Route, status: number, code: string, message: string, extra: object = {}, origem?: string) {
  return json(route, status, { status, code, message, ...extra }, {}, origem);
}

function pagina<T>(itens: T[], page: number, size: number) {
  const totalElements = itens.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / size));
  return {
    content: itens.slice(page * size, page * size + size),
    page,
    size,
    totalElements,
    totalPages,
    first: page === 0,
    last: page >= totalPages - 1,
  };
}

function emitirToken(store: ApiFake) {
  store.emissoesToken += 1;
  store.tokenAtual = `tok-${store.emissoesToken}-${randomUUID()}`;
  return {
    accessToken: store.tokenAtual,
    accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    usuario: { publicId: ADMIN_PUBLIC_ID, roles: ["ADMIN"] },
  };
}

function csvDe(contatos: ContatoFake[]): string {
  const cab = "protocolo,nome,email,telefone,perfil,motivo,statusAtendimento,statusEmail,recebidoEm";
  const linhas = contatos.map((c) =>
    [c.protocolo, `${c.nome} ${c.sobrenome}`, c.email, c.telefone, c.perfil, c.motivo, c.statusAtendimento, c.statusEmail, c.recebidoEm]
      .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
      .join(","),
  );
  return [cab, ...linhas].join("\n");
}

function filtrarContatos(store: ApiFake, q: URLSearchParams): ContatoFake[] {
  const status = q.get("status");
  const emailStatus = q.get("emailStatus");
  const motivo = q.get("motivo");
  const perfil = q.get("perfil");
  const inicio = q.get("inicio");
  const fim = q.get("fim");
  return [...store.contatos.values()]
    .filter((c) => c.anonimizadoEm === null)
    .filter((c) => !status || c.statusAtendimento === status)
    .filter((c) => !emailStatus || c.statusEmail === emailStatus)
    .filter((c) => !motivo || c.motivo === motivo)
    .filter((c) => !perfil || c.perfil === perfil)
    .filter((c) => !inicio || Date.parse(c.recebidoEm) >= Date.parse(inicio))
    .filter((c) => !fim || Date.parse(c.recebidoEm) < Date.parse(fim))
    .sort((a, b) => Date.parse(b.recebidoEm) - Date.parse(a.recebidoEm));
}

async function tratar(store: ApiFake, route: Route): Promise<void> {
  const req = route.request();
  const url = new URL(req.url());
  const origem = req.headers()["origin"];
  const metodo = req.method();
  const caminho = url.pathname.replace(/^.*\/api\/v1/, "");

  if (store.semRede) {
    await route.abort("internetdisconnected");
    return;
  }

  if (metodo === "OPTIONS") {
    await route.fulfill({ status: 204, headers: cabecalhosCors(origem) });
    return;
  }

  store.requisicoes.push({
    method: metodo,
    path: caminho,
    search: url.search,
    headers: req.headers(),
    body: req.postData() ?? (req.postDataBuffer() ? "<binary>" : null),
  });

  const q = url.searchParams;
  const corpo = () => (req.postData() ? (JSON.parse(req.postData() as string) as Record<string, unknown>) : {});

  /* ---------------------------------- autenticação ---------------------------------- */
  if (caminho === "/auth/login" && metodo === "POST") {
    const dados = corpo();
    if (dados.email === ADMIN_EMAIL && dados.senha === ADMIN_SENHA) {
      store.cookieRefresh = true;
      return json(route, 200, emitirToken(store), { "set-cookie": "arq_refresh=ok; Path=/api/v1/auth; HttpOnly; SameSite=Strict" }, origem);
    }
    return problema(route, 401, "INVALID_CREDENTIALS", "Credenciais inválidas", {}, origem);
  }
  if (caminho === "/auth/refresh" && metodo === "POST") {
    if (req.headers()["x-arqueatec-csrf"] !== "1") {
      return problema(route, 403, "CSRF", "Cabeçalho CSRF ausente", {}, origem);
    }
    if (!store.cookieRefresh) return problema(route, 401, "UNAUTHENTICATED", "Sem sessão", {}, origem);
    return json(route, 200, emitirToken(store), {}, origem);
  }
  if (caminho === "/auth/logout" && metodo === "POST") {
    store.cookieRefresh = false;
    store.tokenAtual = null;
    return route.fulfill({ status: 204, headers: cabecalhosCors(origem) });
  }

  /* ---------------------------------- público ---------------------------------- */
  if (caminho.startsWith("/public/imagens/") && metodo === "GET") {
    return route.fulfill({ status: 200, contentType: "image/png", headers: cabecalhosCors(origem), body: PNG_1X1 });
  }
  if (caminho.startsWith("/public/noticias")) {
    if (store.statusPublico) {
      return problema(route, store.statusPublico, "INTERNAL", "Erro interno simulado", {}, origem);
    }
    const publicadas = [...store.noticias.values()]
      .filter((n) => n.estado === "PUBLICADO")
      .sort((a, b) => Date.parse(b.dataPublicacao ?? "0") - Date.parse(a.dataPublicacao ?? "0"));
    if (caminho === "/public/noticias") {
      const tamanho = Number(q.get("size") ?? 20);
      const alvo = q.get("tag") ? publicadas.filter((n) => n.tag === q.get("tag")) : publicadas;
      return json(route, 200, pagina(alvo.map((n) => dtoPublico(store, n)), Number(q.get("page") ?? 0), tamanho), {}, origem);
    }
    const slug = decodeURIComponent(caminho.replace("/public/noticias/", ""));
    const achada = publicadas.find((n) => n.slug === slug);
    if (!achada) return problema(route, 404, "NOT_FOUND", "Notícia não encontrada", {}, origem);
    return json(route, 200, dtoPublico(store, achada), {}, origem);
  }

  /* ---------------------------------- administrativo ---------------------------------- */
  if (caminho.startsWith("/admin/")) {
    const autorizacao = req.headers()["authorization"];
    if (!store.tokenAtual || autorizacao !== `Bearer ${store.tokenAtual}`) {
      return problema(route, 401, "UNAUTHENTICATED", "Token ausente ou inválido", {}, origem);
    }
    if (store.atrasoMs > 0 && caminho.startsWith("/admin/noticias")) {
      await new Promise((resolver) => setTimeout(resolver, store.atrasoMs));
    }

    // Imagens
    if (caminho === "/admin/imagens" && metodo === "POST") {
      const publicId = randomUUID();
      const imagem: ImagemFake = {
        publicId,
        url: `/api/v1/public/imagens/${publicId}`,
        contentType: "image/png",
        sizeBytes: PNG_1X1.length,
        width: 800,
        height: 450,
      };
      store.imagens.set(publicId, imagem);
      return json(route, 201, imagem, {}, origem);
    }

    // Notícias
    if (caminho === "/admin/noticias" && metodo === "GET") {
      let itens = [...store.noticias.values()];
      if (q.get("estado")) itens = itens.filter((n) => n.estado === q.get("estado"));
      if (q.get("q")) itens = itens.filter((n) => n.titulo.toLowerCase().includes((q.get("q") as string).toLowerCase()));
      return json(route, 200, pagina(itens.map((n) => dtoAdmin(store, n)), Number(q.get("page") ?? 0), Number(q.get("size") ?? 20)), {}, origem);
    }
    if (caminho === "/admin/noticias" && metodo === "POST") {
      const d = corpo() as Partial<NoticiaFake>;
      if ([...store.noticias.values()].some((n) => n.slug === d.slug)) {
        return problema(route, 409, "NOTICIA_SLUG_CONFLICT", "Slug já usado", {}, origem);
      }
      const nova: NoticiaFake = {
        publicId: randomUUID(),
        slug: String(d.slug),
        tag: String(d.tag),
        titulo: String(d.titulo),
        resumo: String(d.resumo),
        conteudo: String(d.conteudo),
        dataPublicacao: d.dataPublicacao ?? (d.estado === "PUBLICADO" ? new Date().toISOString() : null),
        imagemPublicId: d.imagemPublicId ?? null,
        imagemUrl: d.imagemPublicId ? (store.imagens.get(d.imagemPublicId)?.url ?? null) : null,
        imagemAlt: d.imagemAlt ?? null,
        destino: d.destino ?? null,
        estado: (d.estado ?? "RASCUNHO") as NoticiaFake["estado"],
        ordem: d.ordem ?? 0,
        versao: 0,
        formatoConteudo: (d.formatoConteudo ?? "DOCUMENTO_V1") as NoticiaFake["formatoConteudo"],
      };
      store.noticias.set(nova.publicId, nova);
      return json(route, 201, dtoAdmin(store, nova), {}, origem);
    }
    const mNoticia = /^\/admin\/noticias\/([^/]+)(\/estado)?$/.exec(caminho);
    if (mNoticia) {
      const id = decodeURIComponent(mNoticia[1]);
      const atual = store.noticias.get(id);
      if (!atual) return problema(route, 404, "NOT_FOUND", "Notícia não encontrada", {}, origem);
      if (metodo === "GET") return json(route, 200, dtoAdmin(store, atual), {}, origem);
      if (metodo === "DELETE") {
        store.noticias.delete(id);
        return route.fulfill({ status: 204, headers: cabecalhosCors(origem) });
      }
      if (metodo === "PUT") {
        const d = corpo() as Partial<NoticiaFake> & { versao?: number };
        if (store.conflitoNoProximoPut) {
          store.conflitoNoProximoPut = false;
          atual.titulo = `${atual.titulo} (editado por outra pessoa)`;
          atual.resumo = "Resumo alterado por outra pessoa no servidor.";
          atual.versao += 1;
          return problema(route, 409, "OPTIMISTIC_LOCK", "Versão desatualizada", {}, origem);
        }
        if (d.versao !== atual.versao) return problema(route, 409, "OPTIMISTIC_LOCK", "Versão desatualizada", {}, origem);
        const atualizada: NoticiaFake = {
          ...atual,
          slug: String(d.slug),
          tag: String(d.tag),
          titulo: String(d.titulo),
          resumo: String(d.resumo),
          conteudo: String(d.conteudo),
          dataPublicacao:
            d.dataPublicacao ?? atual.dataPublicacao ?? (d.estado === "PUBLICADO" ? new Date().toISOString() : null),
          imagemPublicId: d.imagemPublicId ?? null,
          imagemUrl: d.imagemPublicId ? (store.imagens.get(d.imagemPublicId)?.url ?? null) : null,
          imagemAlt: d.imagemAlt ?? null,
          destino: d.destino ?? null,
          estado: (d.estado ?? atual.estado) as NoticiaFake["estado"],
          ordem: d.ordem ?? atual.ordem,
          formatoConteudo: (d.formatoConteudo ?? atual.formatoConteudo) as NoticiaFake["formatoConteudo"],
          versao: atual.versao + 1,
        };
        store.noticias.set(id, atualizada);
        return json(route, 200, dtoAdmin(store, atualizada), {}, origem);
      }
      if (metodo === "PATCH") {
        const d = corpo() as { estado: NoticiaFake["estado"]; versao: number };
        if (d.versao !== atual.versao) return problema(route, 409, "OPTIMISTIC_LOCK", "Versão desatualizada", {}, origem);
        const atualizada = { ...atual, estado: d.estado, versao: atual.versao + 1 };
        store.noticias.set(id, atualizada);
        return json(route, 200, dtoAdmin(store, atualizada), {}, origem);
      }
    }

    // Contatos
    if (caminho === "/admin/contatos" && metodo === "GET") {
      const itens = filtrarContatos(store, q);
      return json(route, 200, pagina(itens, Number(q.get("page") ?? 0), Number(q.get("size") ?? 20)), {}, origem);
    }
    if (caminho === "/admin/contatos/exportacao" && metodo === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "text/csv; charset=utf-8",
        headers: { ...cabecalhosCors(origem), "content-disposition": 'attachment; filename="contatos.csv"' },
        body: csvDe(filtrarContatos(store, q)),
      });
    }
    const mContato = /^\/admin\/contatos\/([^/]+)(\/status|\/reprocessar-email)?$/.exec(caminho);
    if (mContato) {
      const protocolo = decodeURIComponent(mContato[1]);
      const atual = store.contatos.get(protocolo);
      if (!atual || atual.anonimizadoEm) return problema(route, 404, "NOT_FOUND", "Contato não encontrado", {}, origem);
      if (!mContato[2] && metodo === "GET") return json(route, 200, atual, {}, origem);
      if (mContato[2] === "/status" && metodo === "PATCH") {
        const d = corpo() as { status: ContatoFake["statusAtendimento"]; versao: number };
        if (store.conflitoNoProximoPatchContato) {
          store.conflitoNoProximoPatchContato = false;
          atual.statusAtendimento = "CANCELADA";
          atual.versao += 1;
          return problema(route, 409, "OPTIMISTIC_LOCK", "Versão desatualizada", {}, origem);
        }
        if (d.versao !== atual.versao) return problema(route, 409, "OPTIMISTIC_LOCK", "Versão desatualizada", {}, origem);
        atual.statusAtendimento = d.status;
        atual.versao += 1;
        return json(route, 200, atual, {}, origem);
      }
      if (mContato[2] === "/reprocessar-email" && metodo === "POST") {
        atual.statusEmail = "ENVIADO";
        return route.fulfill({ status: 202, headers: { ...cabecalhosCors(origem), "content-length": "0" } });
      }
    }
  }

  return problema(route, 404, "NOT_FOUND", `Rota não simulada: ${metodo} ${caminho}`, {}, origem);
}

/**
 * Instala a API falsa na página e devolve o armazenamento para o teste inspecionar/manipular.
 * A correspondência é por caminho (`**\/api/v1/**`), independente do host em `VITE_API_BASE_URL`.
 */
export async function mockAdminApi(page: Page, opcoes: OpcoesApiFake = {}): Promise<ApiFake> {
  const store = criarApiFake(opcoes);
  await page.route("**/api/v1/**", (route) => tratar(store, route));
  return store;
}

/** Entra no painel pelo formulário de login e aguarda a navegação ao destino. */
export async function login(page: Page, destino = "/admin") {
  await page.goto(`/admin/login?destino=${encodeURIComponent(destino)}`);
  await page.locator("#login-email").fill(ADMIN_EMAIL);
  await page.locator("#login-senha").fill(ADMIN_SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/admin/login"));
}
