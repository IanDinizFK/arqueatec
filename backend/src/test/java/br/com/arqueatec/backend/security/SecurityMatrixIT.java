package br.com.arqueatec.backend.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auth.Role;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.colaborador.Colaborador;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.repository.ColaboradorRepository;
import br.com.arqueatec.backend.repository.ImagemRepository;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.storage.ImageStorage;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.ByteArrayInputStream;
import java.time.Instant;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Matriz de autorização deny-by-default contra o contexto PostgreSQL real. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityMatrixIT extends PostgresIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private UsuarioRepository usuarioRepository;

	@Autowired
	private ImagemRepository imagemRepository;

	@Autowired
	private ColaboradorRepository colaboradorRepository;

	@Autowired
	private ImageStorage imageStorage;

	@Autowired
	private JwtService jwtService;

	@Autowired
	private PasswordEncoder passwordEncoder;

	private final ObjectMapper objectMapper = new ObjectMapper();

	private String adminToken;
	private String userToken;
	private String imageStorageKey;
	private UUID imagePublicId;

	@BeforeEach
	void prepararTokens() throws Exception {
		colaboradorRepository.deleteAll();
		imagemRepository.deleteAll();
		usuarioRepository.deleteAll();
		Instant agora = Instant.now().minusSeconds(1);
		Usuario admin = Usuario.criar("matrix-admin@example.com", passwordEncoder.encode("senha"));
		admin.adicionarRole(Role.ADMIN);
		admin = usuarioRepository.saveAndFlush(admin);
		Usuario semRole = usuarioRepository.saveAndFlush(
				Usuario.criar("matrix-user@example.com", passwordEncoder.encode("senha")));
		adminToken = jwtService.emitirAccessToken(admin, agora);
		userToken = jwtService.emitirAccessToken(semRole, agora);

		imagePublicId = UUID.randomUUID();
		imageStorageKey = imageStorage.generateStorageKey(imagePublicId, "png");
		ImageStorage.PreparedImage prepared = imageStorage.writeTemporary(imageStorageKey,
				new ByteArrayInputStream(new byte[] {1, 2, 3}));
		imageStorage.promote(prepared);
		imagemRepository.saveAndFlush(Imagem.criar(imagePublicId, imageStorageKey, "image/png", 3, 1, 1,
				"c".repeat(64), admin.getId()));
		Imagem imagem = imagemRepository.findByPublicIdAndExcluidoEmIsNull(imagePublicId).orElseThrow();
		colaboradorRepository.saveAndFlush(Colaborador.criar(UUID.randomUUID(), "perfil-visivel",
				"Perfil publico de teste", "Funcao de teste", null, null, imagem, "Imagem aprovada", null,
				null, true, EstadoEditorial.PUBLICADO, 1, admin.getId()));
		colaboradorRepository.saveAndFlush(Colaborador.criar(UUID.randomUUID(), "perfil-interno",
				"Perfil nao autorizado", "Funcao interna", null, null, null, null, null, null, false,
				EstadoEditorial.RASCUNHO, 2, admin.getId()));
	}

	@AfterEach
	void limparImagemFixture() throws Exception {
		if (imageStorageKey != null) {
			imageStorage.delete(imageStorageKey);
		}
	}

	@Test
	void devePermitirHealthEGruposPublicosSemBearer() throws Exception {
		mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
		mockMvc.perform(get("/api/v1/public/rota-inexistente")).andExpect(status().isNotFound());
		// POST público só existe em /contatos; qualquer outro cai no deny-by-default (401 para anônimo).
		mockMvc.perform(post("/api/v1/public/contact")
					.contentType(MediaType.APPLICATION_JSON).content("{}"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void deveRetornar401ParaBearerAusenteOuMetodoNaoLiberado() throws Exception {
		mockMvc.perform(get("/api/v1/admin/recurso")).andExpect(status().isUnauthorized());
		mockMvc.perform(get("/api/v1/auth/login")).andExpect(status().isUnauthorized());
		mockMvc.perform(post("/api/v1/public/contact/extra")
					.contentType(MediaType.APPLICATION_JSON).content("{}"))
				.andExpect(status().isUnauthorized());
		mockMvc.perform(get("/api/v1/qualquer-recurso")).andExpect(status().isUnauthorized());
	}

	@Test
	void devePermitirImagemPublicaEProtegerImagemAdministrativa() throws Exception {
		mockMvc.perform(get("/api/v1/public/imagens/{publicId}", imagePublicId))
				.andExpect(status().isOk())
				.andExpect(content().bytes(new byte[] {1, 2, 3}));

		mockMvc.perform(get("/api/v1/admin/imagens/{publicId}", imagePublicId))
				.andExpect(status().isUnauthorized());
		mockMvc.perform(get("/api/v1/admin/imagens/{publicId}", imagePublicId)
					.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isForbidden());
		mockMvc.perform(get("/api/v1/admin/imagens/{publicId}", imagePublicId)
					.header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.storageKey").doesNotExist());
	}

	@Test
	void devePermitirSomenteLeituraPublicaDeNoticiasEEvitarRascunhos() throws Exception {
		mockMvc.perform(get("/api/v1/public/noticias"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content").isArray());

		mockMvc.perform(get("/api/v1/public/noticias/{slug}", "rascunho-ou-futuro-inexistente"))
				.andExpect(status().isNotFound());

		mockMvc.perform(post("/api/v1/public/noticias")
					.contentType(MediaType.APPLICATION_JSON).content("{}"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void devePermitirSomenteLeituraPublicaDeColaboradoresEEvitarNaoAutorizados() throws Exception {
		mockMvc.perform(get("/api/v1/public/colaboradores"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content").isArray())
				.andExpect(jsonPath("$.content[*].slug").value(org.hamcrest.Matchers.hasItem("perfil-visivel")))
				.andExpect(jsonPath("$.content[*].slug").value(
						org.hamcrest.Matchers.not(org.hamcrest.Matchers.hasItem("perfil-interno"))));

		mockMvc.perform(get("/api/v1/public/colaboradores/{slug}", "perfil-interno"))
				.andExpect(status().isNotFound());
		mockMvc.perform(post("/api/v1/public/colaboradores")
					.contentType(MediaType.APPLICATION_JSON).content("{}"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void deveProtegerTodasAsOperacoesAdministrativasDeNoticias() throws Exception {
		UUID publicId = UUID.randomUUID();
		mockMvc.perform(get("/api/v1/admin/noticias/{publicId}", publicId))
				.andExpect(status().isUnauthorized());
		mockMvc.perform(get("/api/v1/admin/noticias/{publicId}", publicId)
					.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isForbidden());
		mockMvc.perform(get("/api/v1/admin/noticias/{publicId}", publicId)
					.header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isNotFound());
	}

	@Test
	void deveProtegerTodasAsOperacoesAdministrativasDeColaboradores() throws Exception {
		UUID inexistente = UUID.randomUUID();
		mockMvc.perform(get("/api/v1/admin/colaboradores/{publicId}", inexistente))
				.andExpect(status().isUnauthorized());
		mockMvc.perform(get("/api/v1/admin/colaboradores/{publicId}", inexistente)
					.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isForbidden());
		mockMvc.perform(get("/api/v1/admin/colaboradores/{publicId}", inexistente)
					.header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isNotFound());

		MvcResult criacao = mockMvc.perform(post("/api/v1/admin/colaboradores")
					.header("Authorization", "Bearer " + adminToken)
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"slug\":\"colaborador-novo\",\"nome\":\"Perfil novo\",\"funcao\":\"Funcao nova\"}"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.publicacaoAutorizada").value(false))
				.andReturn();
		String novoPublicId = objectMapper.readTree(criacao.getResponse().getContentAsString())
				.path("publicId").asText();

		mockMvc.perform(get("/api/v1/admin/colaboradores")
					.header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[*].slug").value(org.hamcrest.Matchers.hasItem("colaborador-novo")));

		mockMvc.perform(post("/api/v1/admin/colaboradores")
					.header("Authorization", "Bearer " + adminToken)
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"slug\":\"colaborador-novo\",\"nome\":\"Perfil novo\",\"funcao\":\"Funcao nova\"}"))
				.andExpect(status().isConflict());
		mockMvc.perform(post("/api/v1/admin/colaboradores")
					.header("Authorization", "Bearer " + adminToken)
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"slug\":\"Slug Invalido\",\"nome\":\"Perfil\",\"funcao\":\"Funcao\"}"))
				.andExpect(status().isBadRequest());
		mockMvc.perform(delete("/api/v1/admin/colaboradores/{publicId}", novoPublicId)
					.header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isNoContent());
	}

	@Test
	void deveRetornar403ParaUsuarioAutenticadoSemAdmin() throws Exception {
		mockMvc.perform(get("/api/v1/admin/recurso")
					.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isForbidden());
		mockMvc.perform(post("/api/v1/auth/logout")
					.header("Origin", "http://localhost:5173"))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.code").value("CSRF_REJECTED"));
		mockMvc.perform(post("/api/v1/auth/refresh")
					.header("X-Arqueatec-Csrf", "1")
					.header("Origin", "https://origem-maliciosa.example"))
				// Origem fora da allowlist: o próprio CORS recusa antes do filtro CSRF (duas camadas).
				.andExpect(status().isForbidden())
				.andExpect(header().doesNotExist("Set-Cookie"));
	}

	@Test
	void deveAceitarAdminEAplicarDenyAllAoRestante() throws Exception {
		mockMvc.perform(get("/api/v1/admin/recurso")
					.header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isNotFound());
		mockMvc.perform(post("/api/v1/auth/logout")
					.header("Origin", "http://localhost:5173")
					.header("X-Arqueatec-Csrf", "1"))
				.andExpect(status().isNoContent());
		mockMvc.perform(post("/api/v1/qualquer-recurso")
					.header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isForbidden());
	}
}
