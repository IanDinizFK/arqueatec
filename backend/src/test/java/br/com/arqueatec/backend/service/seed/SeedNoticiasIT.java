package br.com.arqueatec.backend.service.seed;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.FormatoConteudo;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import br.com.arqueatec.backend.repository.ImagemRepository;
import br.com.arqueatec.backend.repository.NoticiaRepository;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.storage.ImageStorage;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** AC-017-006: seed rastreável e idempotente das notícias aprovadas, contra PostgreSQL real. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = "arqueatec.seed.noticias.enabled=true")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class SeedNoticiasIT extends PostgresIntegrationTest {

	private static final List<String> SLUGS = List.of("noticia-missao-espanha", "noticia-premio-fortec",
			"noticia-frontier-tech-hub", "noticia-certificacao-nbr17044");
	private static final List<String> DATAS = List.of("2026-08-12T15:00:00Z", "2026-07-21T15:00:00Z",
			"2026-05-29T15:00:00Z", "2025-07-11T15:00:00Z");

	@DynamicPropertySource
	static void registrarRaizDeImagens(DynamicPropertyRegistry registry) throws IOException {
		Path raiz = Files.createTempDirectory("arqueatec-seed-it-");
		registry.add("arqueatec.image-storage.root", raiz::toString);
	}

	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private SeedNoticiasRunner runner;
	@Autowired
	private NoticiaRepository noticiaRepository;
	@Autowired
	private ImagemRepository imagemRepository;
	@Autowired
	private UsuarioRepository usuarioRepository;
	@Autowired
	private ImageStorage storage;
	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Test
	@Order(1)
	void deveTerPublicadoAsQuatroNoticiasAprovadasNoStartup() throws Exception {
		mockMvc.perform(get("/api/v1/public/noticias").param("size", "50").param("sort", "publicacao,desc"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(4))
				.andExpect(jsonPath("$.content[0].slug").value("noticia-missao-espanha"))
				.andExpect(jsonPath("$.content[1].slug").value("noticia-premio-fortec"))
				.andExpect(jsonPath("$.content[2].slug").value("noticia-frontier-tech-hub"))
				.andExpect(jsonPath("$.content[3].slug").value("noticia-certificacao-nbr17044"));

		for (int indice = 0; indice < SLUGS.size(); indice++) {
			String slug = SLUGS.get(indice);
			MvcResult detalhe = mockMvc.perform(get("/api/v1/public/noticias/" + slug))
					.andExpect(status().isOk())
					.andExpect(jsonPath("$.slug").value(slug))
					.andExpect(jsonPath("$.formatoConteudo").value("TEXTO"))
					.andReturn();
			String json = detalhe.getResponse().getContentAsString(StandardCharsets.UTF_8);
			assertThat(json).contains(DATAS.get(indice));
			String imagemUrl = com.jayway.jsonpath.JsonPath.read(json, "$.imagemUrl");
			assertThat(imagemUrl).isEqualTo("/api/v1/public/imagens/" + uuid("arqueatec:seed:imagem:" + slug));

			MvcResult imagem = mockMvc.perform(get(imagemUrl))
					.andExpect(status().isOk())
					.andExpect(content().contentType("image/jpeg"))
					.andReturn();
			byte[] bytes = imagem.getResponse().getContentAsByteArray();
			assertThat(bytes).hasSizeGreaterThan(1000);
			assertThat(bytes[0]).isEqualTo((byte) 0xFF);
			assertThat(bytes[1]).isEqualTo((byte) 0xD8);

			Noticia noticia = noticiaRepository.findByPublicId(uuid("arqueatec:seed:noticia:" + slug)).orElseThrow();
			assertThat(noticia.getEstado()).isEqualTo(EstadoEditorial.PUBLICADO);
			assertThat(noticia.getFormatoConteudo()).isEqualTo(FormatoConteudo.TEXTO);
			assertThat(noticia.getOrdem()).isEqualTo(indice + 1);
			assertThat(noticia.getPublicacao()).isEqualTo(Instant.parse(DATAS.get(indice)));
			assertThat(noticia.getCriadoPor()).isNull();
			assertThat(noticia.getImagem().getCriadoPor()).isNull();
		}
	}

	@Test
	@Order(2)
	void segundaExecucaoNaoDeveCriarNada() {
		assertThat(runner.executar()).isZero();

		assertThat(contar("tb_noticias")).isEqualTo(4);
		assertThat(contar("tb_imagens")).isEqualTo(4);
	}

	@Test
	@Order(3)
	void deveRematerializarArquivoAusenteAoRecriarNoticiaSemDuplicarImagem() throws Exception {
		String slug = "noticia-premio-fortec";
		Imagem imagem = imagemRepository.findByPublicId(uuid("arqueatec:seed:imagem:" + slug)).orElseThrow();
		jdbcTemplate.update("delete from tb_noticias where ek_public_id = ?", uuid("arqueatec:seed:noticia:" + slug));
		storage.delete(imagem.getStorageKey());
		mockMvc.perform(get("/api/v1/public/imagens/" + imagem.getPublicId())).andExpect(status().isNotFound());

		assertThat(runner.executar()).isEqualTo(1);

		assertThat(contar("tb_noticias")).isEqualTo(4);
		assertThat(contar("tb_imagens")).isEqualTo(4);
		mockMvc.perform(get("/api/v1/public/imagens/" + imagem.getPublicId()))
				.andExpect(status().isOk())
				.andExpect(content().contentType("image/jpeg"));
		mockMvc.perform(get("/api/v1/public/noticias/" + slug)).andExpect(status().isOk());
	}

	@Test
	@Order(4)
	void noticiaExcluidaLogicamenteNaoDeveSerRecriada() throws Exception {
		Usuario admin = usuarioRepository.saveAndFlush(Usuario.criar("seed-it-" + UUID.randomUUID() + "@example.com", "hash"));
		String slug = "noticia-frontier-tech-hub";
		Noticia noticia = noticiaRepository.findByPublicId(uuid("arqueatec:seed:noticia:" + slug)).orElseThrow();
		noticia.excluir(admin.getId(), Instant.now());
		noticiaRepository.saveAndFlush(noticia);

		assertThat(runner.executar()).isZero();

		assertThat(contar("tb_noticias")).isEqualTo(4);
		mockMvc.perform(get("/api/v1/public/noticias/" + slug)).andExpect(status().isNotFound());
		mockMvc.perform(get("/api/v1/public/noticias").param("size", "50"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(3));
	}

	private long contar(String tabela) {
		Long total = jdbcTemplate.queryForObject("select count(*) from " + tabela, Long.class);
		return total == null ? 0 : total;
	}

	private static UUID uuid(String chave) {
		return UUID.nameUUIDFromBytes(chave.getBytes(StandardCharsets.UTF_8));
	}
}
