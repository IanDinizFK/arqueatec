package br.com.arqueatec.backend.service.contato;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auth.Role;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.contato.MotivoContato;
import br.com.arqueatec.backend.domain.contato.PerfilContato;
import br.com.arqueatec.backend.domain.contato.SolicitacaoContato;
import br.com.arqueatec.backend.repository.SolicitacaoContatoRepository;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.JwtService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Exportação CSV real: streaming, auditoria sem PII, exclusão de anonimizados e neutralização de fórmulas. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ContatoExportacaoIT extends PostgresIntegrationTest {
	private static final String URL = "/api/v1/admin/contatos/exportacao";
	private static final Instant BASE = Instant.parse("2026-11-01T12:00:00Z");

	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private SolicitacaoContatoRepository contatoRepository;
	@Autowired
	private UsuarioRepository usuarioRepository;
	@Autowired
	private JwtService jwtService;
	@Autowired
	private PasswordEncoder passwordEncoder;
	@Autowired
	private JdbcTemplate jdbcTemplate;

	private Usuario admin;
	private String adminToken;

	@BeforeEach
	void preparar() {
		limpar();
		Usuario novo = Usuario.criar("export-admin-" + UUID.randomUUID() + "@example.com", passwordEncoder.encode("senha"));
		novo.adicionarRole(Role.ADMIN);
		admin = usuarioRepository.saveAndFlush(novo);
		adminToken = jwtService.emitirAccessToken(admin, Instant.now().minusSeconds(1));
	}

	@AfterEach
	void limpar() {
		jdbcTemplate.update("delete from tb_contato_exportacoes");
		jdbcTemplate.update("delete from tb_auditorias where ds_recurso = 'contato_exportacao'");
		jdbcTemplate.update("delete from tb_solicitacoes_contato");
		if (admin != null) {
			jdbcTemplate.update("delete from tb_auditorias where fk_usuario_id = ?", admin.getId());
			usuarioRepository.deleteById(admin.getId());
			admin = null;
		}
	}

	@Test
	void deveTransmitirCsvRegistrarExportacaoEAuditarSemPii() throws Exception {
		salvar("Maria", "maria@example.com", MotivoContato.COMPRA, BASE, false);
		salvar("=CMD()", "formula@example.com", MotivoContato.COMPRA, BASE.plusSeconds(60), false);
		salvar("Revenda", "revenda@example.com", MotivoContato.REVENDA, BASE.plusSeconds(120), false);
		salvar("Apagado", "apagado@example.com", MotivoContato.COMPRA, BASE.plusSeconds(180), true);

		MvcResult inicio = mockMvc.perform(get(URL).param("motivo", "COMPRA")
					.header("Authorization", "Bearer " + adminToken))
				.andExpect(request().asyncStarted())
				.andReturn();
		MvcResult resultado = mockMvc.perform(asyncDispatch(inicio))
				.andExpect(status().isOk())
				.andExpect(header().string("Content-Type", "text/csv; charset=UTF-8"))
				.andExpect(header().string("Cache-Control", "no-store"))
				.andExpect(header().string("X-Content-Type-Options", "nosniff"))
				.andReturn();

		byte[] bytes = resultado.getResponse().getContentAsByteArray();
		assertThat(bytes[0]).isEqualTo((byte) 0xEF);
		String csv = new String(bytes, StandardCharsets.UTF_8);
		assertThat(csv.split("\r\n")).hasSize(3);
		assertThat(csv).contains("maria@example.com").contains(";'=CMD();")
				.doesNotContain("revenda@example.com").doesNotContain("apagado@example.com");
		assertThat(resultado.getResponse().getHeader("Content-Disposition")).startsWith("attachment; filename=\"contatos-");

		var exportacao = jdbcTemplate.queryForMap(
				"select id_exportacao, fk_usuario_id, nu_linhas, ds_filtros::text as filtros from tb_contato_exportacoes");
		assertThat(((Number) exportacao.get("fk_usuario_id")).longValue()).isEqualTo(admin.getId());
		assertThat(((Number) exportacao.get("nu_linhas")).intValue()).isEqualTo(2);
		assertThat((String) exportacao.get("filtros")).contains("COMPRA").doesNotContain("@");

		var auditoria = jdbcTemplate.queryForMap(
				"select id_recurso, ds_acao, ds_resultado, ds_campos_alterados, fk_usuario_id from tb_auditorias "
						+ "where ds_recurso = 'contato_exportacao'");
		assertThat(((Number) auditoria.get("id_recurso")).longValue())
				.isEqualTo(((Number) exportacao.get("id_exportacao")).longValue());
		assertThat(auditoria.get("ds_acao")).isEqualTo("EXPORTAR");
		assertThat(auditoria.get("ds_resultado")).isEqualTo("SUCESSO");
		assertThat(auditoria.get("ds_campos_alterados")).isEqualTo("motivo");
		assertThat(auditoria.toString()).doesNotContain("@").doesNotContain("Maria");
	}

	@Test
	void deveRetornar422SemRegistrarQuandoExcedeOLimite() throws Exception {
		jdbcTemplate.update("""
				insert into tb_solicitacoes_contato (ek_idempotencia_hash, ek_payload_hash, ds_nome, ds_sobrenome, ds_email,
				  ds_telefone, ds_perfil, ds_motivo, dt_retencao_ate)
				select md5(i::text) || md5(i::text || 'a'), md5(i::text) || md5(i::text || 'b'), 'n', 's', 'e@example.com',
				  '8399', 'OUTRO', 'COMPRA', now() + interval '1 day'
				from generate_series(1, 5001) as i""");

		mockMvc.perform(get(URL).header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isUnprocessableEntity())
				.andExpect(jsonPath("$.code").value("EXPORT_LIMIT_EXCEEDED"))
				.andExpect(jsonPath("$.limite").value(5000))
				.andExpect(jsonPath("$.encontrados").value(5001));

		assertThat(jdbcTemplate.queryForObject("select count(*) from tb_contato_exportacoes", Integer.class)).isZero();
		assertThat(jdbcTemplate.queryForObject(
				"select count(*) from tb_auditorias where ds_recurso = 'contato_exportacao'", Integer.class)).isZero();
	}

	@Test
	void deveExigirAutenticacao() throws Exception {
		mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
	}

	private void salvar(String nome, String email, MotivoContato motivo, Instant criadoEm, boolean anonimizar) {
		String hashA = (UUID.randomUUID().toString() + UUID.randomUUID()).replace("-", "").substring(0, 64);
		String hashB = (UUID.randomUUID().toString() + UUID.randomUUID()).replace("-", "").substring(0, 64);
		SolicitacaoContato contato = SolicitacaoContato.criar(hashA, hashB, nome, "Sobrenome", null, email, "83999990000",
				PerfilContato.PRODUTOR, motivo, "mensagem", List.of("Mel"), "v1", "atendimento", criadoEm,
				criadoEm.plusSeconds(86_400), criadoEm.plusSeconds(86_400));
		if (anonimizar) contato.anonimizar(criadoEm.plusSeconds(1));
		contatoRepository.saveAndFlush(contato);
	}
}
