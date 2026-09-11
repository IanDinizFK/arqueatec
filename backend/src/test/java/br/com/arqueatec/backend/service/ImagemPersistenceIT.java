package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.ImageStorageProperties;
import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.Auditoria;
import br.com.arqueatec.backend.domain.auth.Role;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.repository.AuditoriaRepository;
import br.com.arqueatec.backend.repository.ImagemRepository;
import br.com.arqueatec.backend.repository.RefreshTokenRepository;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.JwtService;
import br.com.arqueatec.backend.storage.ImageStorage;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.OptimisticLockException;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Persistência real de imagens, incluindo o contrato entre banco e volume temporário. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ImagemPersistenceIT extends PostgresIntegrationTest {

	private static final String SHA256 = "a".repeat(64);

	@Autowired
	private ImagemRepository imagemRepository;

	@Autowired
	private UsuarioRepository usuarioRepository;

	@Autowired
	private RefreshTokenRepository refreshTokenRepository;

	@Autowired
	private AuditoriaRepository auditoriaRepository;

	@Autowired
	private ImagemService imagemService;

	@Autowired
	private ImageStorage imageStorage;

	@Autowired
	private ImageStorageProperties imageStorageProperties;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private JwtService jwtService;

	@PersistenceContext
	private EntityManager entityManager;

	private final Set<String> keysCreatedByTest = new java.util.HashSet<>();

	@BeforeEach
	void limparEstadoAnterior() {
		limparBanco();
	}

	@AfterEach
	void limparEstadoDoTeste() throws IOException {
		for (Imagem imagem : imagemRepository.findAll()) {
			imageStorage.delete(imagem.getStorageKey());
		}
		for (String key : keysCreatedByTest) {
			imageStorage.delete(key);
		}
		limparBanco();
		keysCreatedByTest.clear();
	}

	@Test
	void deveComprovarChecksFksIndicesEColunasDeVersao() {
		Set<String> constraints = Set.copyOf(jdbcTemplate.queryForList(
				"select conname from pg_constraint where conrelid = 'tb_imagens'::regclass", String.class));
		Set<String> foreignKeys = Set.copyOf(jdbcTemplate.queryForList(
				"select constraint_name from information_schema.table_constraints "
						+ "where table_name = 'tb_imagens' and constraint_type = 'FOREIGN KEY'", String.class));
		Set<String> indexes = Set.copyOf(jdbcTemplate.queryForList(
				"select indexname from pg_indexes where tablename = 'tb_imagens'", String.class));

		assertThat(constraints).contains("pk_imagens", "uq_imagens_public_id", "uq_imagens_storage_key",
				"ck_imagens_content_type", "ck_imagens_tamanho", "ck_imagens_largura",
				"ck_imagens_altura", "ck_imagens_sha256");
		assertThat(foreignKeys).contains("fk_imagens_created_by", "fk_imagens_updated_by", "fk_imagens_deleted_by");
		assertThat(indexes).contains("idx_imagens_created_by", "idx_imagens_updated_by", "idx_imagens_deleted_by",
				"idx_imagens_deleted_at", "idx_imagens_sha256");
		assertThat(jdbcTemplate.queryForObject(
				"select data_type from information_schema.columns where table_name = 'tb_imagens' "
						+ "and column_name = 'nu_versao'", String.class)).isEqualTo("bigint");
	}

	@Test
	void deveRejeitarTipoEAutorForaDasConstraints() {
		assertThatThrownBy(() -> inserirImagemViaSql("image/tiff", null))
				.isInstanceOf(DataIntegrityViolationException.class);
		assertThatThrownBy(() -> inserirImagemViaSql("image/png", Long.MAX_VALUE))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void deveDiferenciarConsultaAtivaEAdministrativaComSoftDelete() {
		Usuario autor = salvarUsuario("repository-admin@example.com");
		UUID publicId = UUID.randomUUID();
		Imagem imagem = imagemRepository.saveAndFlush(Imagem.criar(publicId, publicId + ".png", "image/png",
				3, 1, 1, SHA256, autor.getId()));

		assertThat(imagemRepository.findByPublicIdAndExcluidoEmIsNull(publicId)).contains(imagem);
		assertThat(imagemRepository.findByPublicId(publicId)).contains(imagem);

		imagem.excluir(autor.getId(), Instant.parse("2026-09-07T06:00:00Z"));
		imagemRepository.saveAndFlush(imagem);

		assertThat(imagemRepository.findByPublicIdAndExcluidoEmIsNull(publicId)).isEmpty();
		assertThat(imagemRepository.findByPublicId(publicId)).contains(imagem);
	}

	@Test
	@Transactional
	void deveAplicarLockOtimistaEmAtualizacoesConcorrentes() {
		Usuario autor = salvarUsuario("optimistic-admin@example.com");
		Imagem persisted = imagemRepository.saveAndFlush(Imagem.criar(UUID.randomUUID(),
				UUID.randomUUID() + ".png", "image/png", 3, 1, 1, SHA256, autor.getId()));
		Long id = persisted.getId();

		entityManager.clear();
		Imagem first = entityManager.find(Imagem.class, id);
		entityManager.clear();
		Imagem second = entityManager.find(Imagem.class, id);
		entityManager.clear();

		first.excluir(autor.getId(), Instant.parse("2026-09-07T06:00:00Z"));
		entityManager.merge(first);
		entityManager.flush();
		entityManager.clear();

		second.excluir(autor.getId(), Instant.parse("2026-09-07T06:01:00Z"));
		assertThatThrownBy(() -> {
			entityManager.merge(second);
			entityManager.flush();
		})
				.isInstanceOfAny(OptimisticLockException.class, ObjectOptimisticLockingFailureException.class);
	}

	@Test
	void devePersistirUploadAuditoriaEExclusaoLogicaNaMesmaApi() throws Exception {
		Usuario autor = salvarUsuario("upload-admin@example.com");
		String token = jwtService.emitirAccessToken(autor, Instant.now().minusSeconds(1));
		MockMultipartFile arquivo = new MockMultipartFile("arquivo", "fixture.png", MediaType.IMAGE_PNG_VALUE,
				encodePng(2, 3));

		MvcResult upload = mockMvc.perform(multipart("/api/v1/admin/imagens")
				.file(arquivo)
				.header("Authorization", "Bearer " + token))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.storageKey").doesNotExist())
				.andReturn();

		UUID publicId = UUID.fromString(new ObjectMapper().readTree(upload.getResponse().getContentAsString())
				.get("publicId").asText());
		Imagem imagem = imagemRepository.findByPublicId(publicId).orElseThrow();
		keysCreatedByTest.add(imagem.getStorageKey());

		assertThat(imagemRepository.findByPublicIdAndExcluidoEmIsNull(publicId)).contains(imagem);
		assertThat(Files.exists(imageStorageProperties.root().resolve(imagem.getStorageKey()))).isTrue();
		assertThat(auditoriaRepository.findAll()).anySatisfy(auditoria -> auditoriaDaImagem(auditoria, imagem,
				AcaoAuditoria.CRIAR));

		mockMvc.perform(delete("/api/v1/admin/imagens/{publicId}", publicId)
				.header("Authorization", "Bearer " + token))
				.andExpect(status().isNoContent());

		assertThat(imagemRepository.findByPublicIdAndExcluidoEmIsNull(publicId)).isEmpty();
		Imagem excluida = imagemRepository.findByPublicId(publicId).orElseThrow();
		assertThat(excluida.isAtiva()).isFalse();
		assertThat(auditoriaRepository.findAll()).anySatisfy(auditoria -> auditoriaDaImagem(auditoria, imagem,
				AcaoAuditoria.REMOVER));
	}

	@Test
	void deveCompensarFalhaDeForeignKeySemOrfaosNoVolume() throws IOException {
		Set<String> antes = nomesDoVolume();
		assertThatThrownBy(() -> imagemService.armazenar(new ByteArrayInputStream(encodePng(1, 1)), Long.MAX_VALUE))
				.isInstanceOf(DataIntegrityViolationException.class);

		assertThat(imagemRepository.count()).isZero();
		assertThat(nomesDoVolume()).isEqualTo(antes);
	}

	private void inserirImagemViaSql(String contentType, Long autorId) {
		String storageKey = UUID.randomUUID() + ".png";
		jdbcTemplate.update("insert into tb_imagens (ek_public_id, ds_storage_key, ds_content_type, "
				+ "nu_tamanho_bytes, nu_largura, nu_altura, ek_sha256, created_by) values (?, ?, ?, ?, ?, ?, ?, ?)",
				UUID.randomUUID(), storageKey, contentType, 3, 1, 1, SHA256, autorId);
	}

	private Usuario salvarUsuario(String email) {
		Usuario usuario = Usuario.criar(email, "hash-de-fixture");
		usuario.adicionarRole(Role.ADMIN);
		return usuarioRepository.saveAndFlush(usuario);
	}

	private Set<String> nomesDoVolume() throws IOException {
		Path root = imageStorageProperties.root();
		if (!Files.exists(root)) {
			return Set.of();
		}
		try (var entries = Files.list(root)) {
			return entries.map(path -> path.getFileName().toString()).collect(java.util.stream.Collectors.toUnmodifiableSet());
		}
	}

	private void limparBanco() {
		auditoriaRepository.deleteAll();
		refreshTokenRepository.deleteAll();
		imagemRepository.deleteAll();
		usuarioRepository.deleteAll();
	}

	private static void auditoriaDaImagem(Auditoria auditoria, Imagem imagem, AcaoAuditoria acao) {
		assertThat(auditoria.getRecurso()).isEqualTo("imagem");
		assertThat(auditoria.getRecursoId()).isEqualTo(imagem.getId());
		assertThat(auditoria.getAcao()).isEqualTo(acao);
	}

	private static byte[] encodePng(int width, int height) throws IOException {
		BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
		ByteArrayOutputStream output = new ByteArrayOutputStream();
		assertThat(ImageIO.write(image, "PNG", output)).isTrue();
		return output.toByteArray();
	}
}
