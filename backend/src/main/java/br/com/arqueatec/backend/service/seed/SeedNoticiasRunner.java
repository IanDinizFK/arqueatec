package br.com.arqueatec.backend.service.seed;

import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.FormatoConteudo;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import br.com.arqueatec.backend.repository.NoticiaRepository;
import br.com.arqueatec.backend.service.ImagemService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.HexFormat;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * Publica no startup as notícias aprovadas do manifesto da spec 017 (AC-017-006), com suas capas.
 *
 * <p>Idempotente e não destrutivo: uma notícia cujo {@code publicId} já exista em qualquer estado
 * (inclusive excluída logicamente) nunca é recriada nem alterada. Cada item roda em transação própria
 * e uma falha apenas gera um WARN, sem impedir a inicialização.
 */
@Component
@Order(100)
@EnableConfigurationProperties(SeedNoticiasProperties.class)
public class SeedNoticiasRunner implements ApplicationRunner {
	private static final Logger log = LoggerFactory.getLogger(SeedNoticiasRunner.class);
	private static final String DIRETORIO_RECURSOS = "seed/noticias/";
	private static final ZoneId FUSO_PUBLICACAO = ZoneId.of("America/Sao_Paulo");
	private static final LocalTime HORA_PUBLICACAO = LocalTime.NOON;

	/** Itens aprovados, transcritos de {@code .specs/017-gestao-noticias/seed-manifest.md}. */
	static final List<Item> ITENS = List.of(
			new Item("noticia-missao-espanha", "news-missao-espanha.jpg",
					"137e2bbec7a8bd97c4b020ac9ff20dfce026f37f55b8de7fcae643db0cd2f65d",
					"Expansão Global",
					"Missão Global.PE Espanha: Arqueatec Leva NoFire à Europa",
					"Aprovada no Edital FACEPE 22/2026, a Arqueatec embarca em setembro para missão na Andaluzia (Málaga, Sevilha e Granada) contra incêndios florestais.",
					"Em julho de 2026, a Espanha decretou, pela primeira vez na história, estado de emergência nacional por incêndios florestais. Mais de 100 mil hectares queimados. Milhares de pessoas evacuadas." +
							"\n\n" +
							"Do outro lado do Atlântico, em Recife, passamos os últimos anos desenvolvendo uma resposta: o NOFIRE, um nanobiogel retardante de chamas que cria uma barreira protetora sobre a vegetação, ativa por até 24h e que apaga fogo em menos tempo, usando menos água." +
							"\n\n" +
							"Agora essas duas histórias se cruzam: a Arqueatec foi aprovada no Edital nº 22/2026 da FACEPE — Global.PE: Espanha. Em setembro, embarcamos para uma missão de imersão na Andaluzia: Málaga, Sevilla e Granada, com participação na Feira AI – Andalus Innovation Venture e reuniões com parques tecnológicos, universidades e potenciais parceiros de distribuição.",
					LocalDate.of(2026, 8, 12),
					"Missão Global.PE Espanha - NoFire aprovado FACEPE 22/2026",
					"/fale-com-a-arqueatec", 1),
			new Item("noticia-premio-fortec", "news-premio-fortec.jpg",
					"5651b24569132df10409e510548ab23624961032839d947741f46b014693faee",
					"Premiação Nacional",
					"UFPE Vence o Prêmio Fortec de Inovação 2026 com o Caso NoFire",
					"Premiação nacional reconhece a patente do NoFire, desenvolvida no BSTR/UFPE pelo prof. Severino Alves Jr. e transferida para a startup Arqueatec.",
					"A UFPE venceu o Prêmio Fortec de Inovação 2026 com o caso “NoFire: retardantes de chamas à base de biogel”. A premiação, na categoria Patente Concedida ou Pedido de Patente, foi entregue durante o XX Encontro Nacional do Fórum Nacional de Gestores de Inovação e Transferência de Tecnologia (Fortec), principal fórum brasileiro voltado à gestão da inovação, propriedade intelectual e transferência de tecnologia." +
							"\n\n" +
							"O NoFire é resultado dos estudos conduzidos pelo professor Severino Alves Júnior, líder do Laboratório de Terras Raras (BSTR), do Departamento de Química Fundamental (DQF), do Centro de Ciências Exatas e da Natureza (CCEN). O desenvolvimento da tecnologia é fruto da produção científica realizada na UFPE, apoiada pelas ações da Pró-Reitoria de Pesquisa e Inovação (Propesqi) voltadas ao fortalecimento da pesquisa e ao suporte aos pesquisadores. Após o desenvolvimento da tecnologia, o passo seguinte foi transformar o conhecimento em oportunidade de inovação." +
							"\n\n" +
							"Foi nesse contexto que José Yago Rodrigues, egresso do doutorado no DQF, fundou a Arqueatec, startup criada para levar a tecnologia desenvolvida na UFPE para o mercado. O crescimento da empresa ocorreu dentro do ecossistema de inovação da Universidade, uma vez que a Arqueatec participou do programa de pré-incubação, foi incubada pelo Parque Tecnológico e Científico da UFPE (Parque.TeC) e, após consolidar seu modelo de negócio e alcançar maturidade empresarial e financeira, tornou-se empresa associada ao Parque.TeC." +
							"\n\n" +
							"O processo para levar a inovação para o mercado contou com o apoio da Diretoria de Inovação (Dine) da Universidade. A unidade foi responsável pela proteção da propriedade intelectual da tecnologia, pela gestão do ativo tecnológico e pela negociação e formalização do contrato de licenciamento para a Arqueatec, viabilizando a transferência da tecnologia desenvolvida na UFPE para o setor produtivo. Para Giovannia Pereira, diretora de Inovação da UFPE, a escolha do NoFire refletiu a força desse percurso.",
					LocalDate.of(2026, 7, 21),
					"Premiação Fortec 2026 - Política de Inovação da UFPE e Arqueatec com o NoFire",
					"/quem-somos", 2),
			new Item("noticia-frontier-tech-hub", "news-frontier-tech-hub.jpg",
					"79a576b216730dd4e760cda3a28280e6451f65cdae9cb08ccf17c33e662aceeb",
					"Escala & Inovação",
					"Arqueatec Selecionada para a Fase de Scale-Up do Frontier Tech Hub",
					"Fomos selecionados para a fase de scale-up do conceituado programa internacional de inovação tecnológica da FCDO / UK Government.",
					"Estamos entusiasmados em anunciar que fomos selecionados para a fase de scale-up do Frontier Tech Hub, programa da FCDO / UK Government." +
							"\n" +
							"Parabéns a todo o time da Arqueatec e seus apoiadores!",
					LocalDate.of(2026, 5, 29),
					"Aprovados Frontier Tech Hub Scale-Up Phase Maio a Dezembro 2026",
					"/quem-somos", 3),
			new Item("noticia-certificacao-nbr17044", "news-nbr-17044.jpg",
					"f58da5ed123f9ee8c1898c4fa91f9cd016a8628c8b19598f147dc627bf76c6a3",
					"Certificação",
					"NoFire Conquista Certificação ABNT NBR 17044:2022",
					"Nosso nanobiogel antichamas acaba de conquistar a certificação NBR 17044:2022, atestando eficácia, biodegradabilidade e segurança técnica na prevenção de incêndios.",
					"É com grande orgulho que anunciamos que o NoFire, nosso nanobiogel antichamas, acaba de conquistar a certificação NBR 17044:2022! 🔥" +
							"\n" +
							"Essa norma brasileira atesta a eficácia e segurança de produtos para prevenção de incêndios, reforçando o compromisso da ArqueaTEC com soluções sustentáveis, inovadoras e de alta performance." +
							"\n" +
							"Comprovadamente eficaz, biodegradável e seguro para o meio ambiente, o NoFire avança mais um passo em direção ao mercado com credibilidade e respaldo técnico.",
					LocalDate.of(2025, 7, 11),
					"NoFire Conquista Certificação NBR 17044/2022",
					"/tecnologia-exclusiva", 4)
	);

	private final SeedNoticiasProperties properties;
	private final NoticiaRepository noticiaRepository;
	private final ImagemService imagemService;
	private final TransactionTemplate transacao;

	public SeedNoticiasRunner(SeedNoticiasProperties properties, NoticiaRepository noticiaRepository,
			ImagemService imagemService, PlatformTransactionManager transactionManager) {
		this.properties = Objects.requireNonNull(properties, "properties");
		this.noticiaRepository = Objects.requireNonNull(noticiaRepository, "noticiaRepository");
		this.imagemService = Objects.requireNonNull(imagemService, "imagemService");
		this.transacao = new TransactionTemplate(Objects.requireNonNull(transactionManager, "transactionManager"));
	}

	@Override
	public void run(ApplicationArguments args) {
		executar();
	}

	/** Executa o seed; retorna a quantidade de notícias criadas nesta chamada. */
	public int executar() {
		if (!properties.enabled()) {
			log.info("Seed de notícias desabilitado");
			return 0;
		}
		int criadas = 0;
		for (Item item : ITENS) {
			try {
				if (Boolean.TRUE.equals(transacao.execute(status -> semear(item)))) {
					criadas++;
					log.info("Notícia de seed publicada: slug={}", item.slug());
				}
			} catch (Exception exception) {
				log.warn("Falha ao semear notícia: slug={} erro={}", item.slug(), exception.getClass().getName());
			}
		}
		return criadas;
	}

	private boolean semear(Item item) {
		UUID noticiaPublicId = item.noticiaPublicId();
		if (noticiaRepository.findByPublicId(noticiaPublicId).isPresent()) {
			return false;
		}
		Imagem imagem = importarImagem(item);
		Noticia noticia = Noticia.criar(noticiaPublicId, item.slug(), item.tag(), item.titulo(), item.resumo(),
				item.conteudo(), item.publicacao(), imagem, item.imagemAlt(), item.destino(),
				EstadoEditorial.PUBLICADO, item.ordem(), null);
		noticia.definirFormatoConteudo(FormatoConteudo.TEXTO, List.of());
		noticiaRepository.saveAndFlush(noticia);
		return true;
	}

	private Imagem importarImagem(Item item) {
		ClassPathResource recurso = new ClassPathResource(DIRETORIO_RECURSOS + item.arquivo());
		try {
			byte[] bytes;
			try (InputStream entrada = recurso.getInputStream()) {
				bytes = entrada.readAllBytes();
			}
			// O hash é do arquivo de origem; o storage pode normalizar os bytes ao validar a imagem.
			if (!item.sha256().equals(sha256(bytes))) {
				throw new IllegalStateException("Hash da imagem de seed diverge do manifesto");
			}
			return imagemService.importarSistema(item.imagemPublicId(),
					new ByteArrayInputStream(bytes), item.arquivo());
		} catch (IOException exception) {
			throw new IllegalStateException("Falha ao importar a imagem de seed", exception);
		}
	}

	private static String sha256(byte[] bytes) {
		try {
			return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException("SHA-256 não disponível na JVM", exception);
		}
	}

	/** UUID v3 determinístico a partir de um namespace textual. */
	static UUID uuidDeterministico(String chave) {
		return UUID.nameUUIDFromBytes(chave.getBytes(StandardCharsets.UTF_8));
	}

	/** Item aprovado do manifesto; a data exibida vira 12:00 em America/Sao_Paulo. */
	record Item(String slug, String arquivo, String sha256, String tag, String titulo, String resumo,
			String conteudo, LocalDate data, String imagemAlt, String destino, int ordem) {

		UUID noticiaPublicId() {
			return uuidDeterministico("arqueatec:seed:noticia:" + slug);
		}

		UUID imagemPublicId() {
			return uuidDeterministico("arqueatec:seed:imagem:" + slug);
		}

		Instant publicacao() {
			return data.atTime(HORA_PUBLICACAO).atZone(FUSO_PUBLICACAO).toInstant();
		}
	}
}
