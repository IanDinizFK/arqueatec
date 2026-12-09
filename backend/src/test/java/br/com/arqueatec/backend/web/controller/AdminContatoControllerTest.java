package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.config.PropertiesConfig;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.contato.MotivoContato;
import br.com.arqueatec.backend.domain.contato.PerfilContato;
import br.com.arqueatec.backend.domain.contato.StatusAtendimento;
import br.com.arqueatec.backend.exception.ContatoExportacaoLimiteException;
import br.com.arqueatec.backend.observability.CorrelationContext;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.service.AdminContatoService;
import br.com.arqueatec.backend.service.ContatoPagePolicy;
import br.com.arqueatec.backend.service.contato.ContatoExportacaoPreparada;
import br.com.arqueatec.backend.service.contato.ContatoExportacaoService;
import br.com.arqueatec.backend.service.contato.FiltroContato;
import br.com.arqueatec.backend.web.dto.contato.ContatoMapper;
import br.com.arqueatec.backend.web.handler.GlobalExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AdminContatoController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({GlobalExceptionHandler.class, CorrelationContext.class, PropertiesConfig.class})
class AdminContatoControllerTest {
	private static final Long AUTOR_ID = 17L;
	private static final UUID AUTOR_PUBLIC_ID = UUID.randomUUID();
	private static final String URL = "/api/v1/admin/contatos/exportacao";

	@Autowired
	private MockMvc mockMvc;
	@MockitoBean
	private AdminContatoService service;
	@MockitoBean
	private ContatoExportacaoService exportacaoService;
	@MockitoBean
	private ContatoMapper mapper;
	@MockitoBean
	private ContatoPagePolicy pagePolicy;
	@MockitoBean
	private UsuarioRepository usuarioRepository;

	@BeforeEach
	void setUp() {
		Usuario usuario = Mockito.mock(Usuario.class);
		when(usuario.getId()).thenReturn(AUTOR_ID);
		when(usuarioRepository.findByPublicIdAndAtivoIsTrueAndExcluidoEmIsNull(AUTOR_PUBLIC_ID))
				.thenReturn(Optional.of(usuario));
	}

	@Test
	void deveListarRepassandoMotivoPerfilEPeriodo() throws Exception {
		var pageable = PageRequest.of(0, 20);
		when(pagePolicy.pageable(null, null)).thenReturn(pageable);
		var pagina = new PageImpl<br.com.arqueatec.backend.domain.contato.SolicitacaoContato>(List.of(), pageable, 0);
		when(service.listar(any(), any(), any(), any(), any(), any(), eq(pageable))).thenReturn(pagina);
		when(mapper.toPage(pagina)).thenReturn(new br.com.arqueatec.backend.web.dto.contato.ContatoPageResponse<>(
				List.of(), 0, 20, 0, 0, true, true));

		mockMvc.perform(get("/api/v1/admin/contatos")
					.param("motivo", "COMPRA").param("perfil", "PRODUTOR").param("status", "RECEBIDA")
					.param("inicio", "2026-11-01T00:00:00Z").param("fim", "2026-11-30T00:00:00Z"))
				.andExpect(status().isOk());

		verify(service).listar(StatusAtendimento.RECEBIDA, null, MotivoContato.COMPRA, PerfilContato.PRODUTOR,
				Instant.parse("2026-11-01T00:00:00Z"), Instant.parse("2026-11-30T00:00:00Z"), pageable);
	}

	@Test
	void deveRetornar400ParaMotivoInvalidoNaListagem() throws Exception {
		mockMvc.perform(get("/api/v1/admin/contatos").param("motivo", "INEXISTENTE"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("BAD_REQUEST"));
		verifyNoInteractions(service);
	}

	@Test
	void deveExportarCsvEmStreamingComCabecalhosSeguros() throws Exception {
		ContatoExportacaoPreparada preparada = new ContatoExportacaoPreparada(UUID.randomUUID(), 1,
				"contatos-2026-11-11.csv", new FiltroContato(null, null, MotivoContato.COMPRA, null, null, null));
		when(exportacaoService.preparar(any(), eq(AUTOR_ID))).thenReturn(preparada);
		org.mockito.Mockito.doAnswer(invocacao -> {
			OutputStream saida = invocacao.getArgument(1);
			saida.write("﻿Protocolo;Nome\r\n".getBytes(StandardCharsets.UTF_8));
			return null;
		}).when(exportacaoService).escrever(eq(preparada), any(OutputStream.class));

		MvcResult inicio = mockMvc.perform(get(URL).param("motivo", "COMPRA").principal(authenticationDoAtor()))
				.andExpect(request().asyncStarted())
				.andReturn();
		MvcResult resultado = mockMvc.perform(asyncDispatch(inicio))
				.andExpect(status().isOk())
				.andExpect(header().string("Content-Type", "text/csv; charset=UTF-8"))
				.andExpect(header().string("Content-Disposition", "attachment; filename=\"contatos-2026-11-11.csv\""))
				.andExpect(header().string("Cache-Control", "no-store"))
				.andExpect(header().string("X-Content-Type-Options", "nosniff"))
				.andReturn();

		byte[] corpo = resultado.getResponse().getContentAsByteArray();
		assertThat(corpo[0]).isEqualTo((byte) 0xEF);
		assertThat(new String(corpo, StandardCharsets.UTF_8)).isEqualTo("﻿Protocolo;Nome\r\n");
		ArgumentCaptor<FiltroContato> filtro = ArgumentCaptor.forClass(FiltroContato.class);
		verify(exportacaoService).preparar(filtro.capture(), eq(AUTOR_ID));
		assertThat(filtro.getValue().motivo()).isEqualTo(MotivoContato.COMPRA);
	}

	@Test
	void deveRetornar400ParaPeriodoInvertidoSemRegistrarExportacao() throws Exception {
		mockMvc.perform(get(URL).param("inicio", "2026-11-30T00:00:00Z").param("fim", "2026-11-01T00:00:00Z")
					.principal(authenticationDoAtor()))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("CONTACT_REJECTED"));
		verifyNoInteractions(exportacaoService);
	}

	@Test
	void deveRetornar400ParaPerfilInvalidoNaExportacao() throws Exception {
		mockMvc.perform(get(URL).param("perfil", "XPTO").principal(authenticationDoAtor()))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("BAD_REQUEST"));
		verifyNoInteractions(exportacaoService);
	}

	@Test
	void deveRetornar422ComLimiteEEncontradosQuandoExcedeOLimite() throws Exception {
		when(exportacaoService.preparar(any(), eq(AUTOR_ID))).thenThrow(new ContatoExportacaoLimiteException(5000, 7342));

		mockMvc.perform(get(URL).principal(authenticationDoAtor()))
				.andExpect(status().isUnprocessableEntity())
				.andExpect(header().string("Content-Type", "application/problem+json"))
				.andExpect(jsonPath("$.code").value("EXPORT_LIMIT_EXCEEDED"))
				.andExpect(jsonPath("$.limite").value(5000))
				.andExpect(jsonPath("$.encontrados").value(7342))
				.andExpect(jsonPath("$.status").value(422));
	}

	@Test
	void deveRetornar422MesmoQuandoClienteAceitaApenasCsv() throws Exception {
		when(exportacaoService.preparar(any(), eq(AUTOR_ID))).thenThrow(new ContatoExportacaoLimiteException(5000, 5001));

		mockMvc.perform(get(URL).accept("text/csv").principal(authenticationDoAtor()))
				.andExpect(status().isUnprocessableEntity())
				.andExpect(jsonPath("$.code").value("EXPORT_LIMIT_EXCEEDED"));
	}

	@Test
	void deveRetornar401SemAutorResolvivel() throws Exception {
		mockMvc.perform(get(URL))
				.andExpect(status().isUnauthorized());
		verifyNoInteractions(exportacaoService);
	}

	private static UsernamePasswordAuthenticationToken authenticationDoAtor() {
		return new UsernamePasswordAuthenticationToken(AUTOR_PUBLIC_ID.toString(), "jwt",
				List.of(() -> "ROLE_ADMIN"));
	}
}
