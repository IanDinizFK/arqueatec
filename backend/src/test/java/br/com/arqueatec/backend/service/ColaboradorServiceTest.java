package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.ResultadoAuditoria;
import br.com.arqueatec.backend.domain.colaborador.Colaborador;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.exception.ColaboradorImagemConflitoException;
import br.com.arqueatec.backend.exception.ColaboradorImagemInvalidaException;
import br.com.arqueatec.backend.exception.ColaboradorPublicacaoInvalidaException;
import br.com.arqueatec.backend.exception.ColaboradorSlugConflictException;
import br.com.arqueatec.backend.exception.ColaboradorVersionConflictException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.repository.ColaboradorRepository;
import br.com.arqueatec.backend.repository.ImagemRepository;
import jakarta.persistence.OptimisticLockException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ColaboradorServiceTest {
	private static final Instant AGORA = Instant.parse("2026-09-08T15:00:00Z");
	private static final Long AUTOR = 42L;
	private static final Long OUTRO_AUTOR = 84L;
	private static final String NOME = "Ana de Tal";
	private static final String BIOGRAFIA = "Biografia profissional confidencial";
	private static final String URL_SOCIAL = "https://rede.example/ana";
	private static final String CREDENCIAIS = "CAU 12345-6";
	private static final String STORAGE_KEY = "1f2e3d4c-5b6a-4f8e-9d0c-1b2a3c4d5e6f.png";
	private static final String SHA256 = "a".repeat(64);

	@Mock
	private ColaboradorRepository repository;

	@Mock
	private ImagemRepository imagemRepository;

	@Mock
	private AuditoriaService auditoriaService;

	private ColaboradorService service;

	@BeforeEach
	void setUp() {
		service = new ColaboradorService(repository, imagemRepository, auditoriaService,
				Clock.fixed(AGORA, ZoneOffset.UTC));
		lenient().when(repository.saveAndFlush(any(Colaborador.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));
	}

	@Test
	void deveCriarRascunhoNormalizarSlugPreservarPerfilEAuditarSomenteMetadados() {
		when(repository.existsBySlugAndExcluidoEmIsNull("ana-de-tal")).thenReturn(false);

		Colaborador colaborador = service.criar(" Ana-De-Tal ", NOME, "Arquiteta", CREDENCIAIS,
				BIOGRAFIA, null, null, "center", URL_SOCIAL, false, 2,
				EstadoEditorial.RASCUNHO, AUTOR);

		assertThat(colaborador.getSlug()).isEqualTo("ana-de-tal");
		assertThat(colaborador.getNome()).isEqualTo(NOME);
		assertThat(colaborador.getCredenciais()).isEqualTo(CREDENCIAIS);
		assertThat(colaborador.getBiografia()).isEqualTo(BIOGRAFIA);
		assertThat(colaborador.getUrlSocial()).isEqualTo(URL_SOCIAL);
		assertThat(colaborador.getEstado()).isEqualTo(EstadoEditorial.RASCUNHO);
		assertThat(colaborador.getOrdem()).isEqualTo(2);

		ArgumentCaptor<Collection<String>> campos = ArgumentCaptor.forClass(Collection.class);
		verify(auditoriaService).registrar(eq(AUTOR), eq("colaborador"), isNull(), eq(AcaoAuditoria.CRIAR),
				eq(ResultadoAuditoria.SUCESSO), campos.capture());
		assertThat(campos.getValue()).contains("public_id", "slug", "estado", "ordem")
				.doesNotContain("nome", "biografia", "credenciais", "url_social")
				.doesNotContain(NOME, BIOGRAFIA, CREDENCIAIS, URL_SOCIAL);
	}

	@Test
	void deveCriarPublicadaComImagemAltEAutorizacao() {
		UUID imagemPublicId = UUID.randomUUID();
		Imagem imagem = imagem(imagemPublicId);
		when(repository.existsBySlugAndExcluidoEmIsNull("perfil-publicado")).thenReturn(false);
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(imagemPublicId))
				.thenReturn(Optional.of(imagem));

		Colaborador colaborador = service.criar("perfil-publicado", NOME, "Arquiteta", null, null,
				imagemPublicId, "Retrato de Ana", "center", null, true, 1,
				EstadoEditorial.PUBLICADO, AUTOR);

		assertThat(colaborador.getEstado()).isEqualTo(EstadoEditorial.PUBLICADO);
		assertThat(colaborador.isPublicacaoAutorizada()).isTrue();
		assertThat(colaborador.getImagem()).isSameAs(imagem);
		assertThat(colaborador.getImagemAlt()).isEqualTo("Retrato de Ana");
		assertThat(colaborador.isDisponivelPublicamente()).isTrue();
		verify(auditoriaService).registrar(eq(AUTOR), eq("colaborador"), isNull(),
				eq(AcaoAuditoria.CRIAR), eq(ResultadoAuditoria.SUCESSO), any(Collection.class));
	}

	@Test
	void deveRecusarCriacaoPublicadaSemAutorizacao() {
		UUID imagemPublicId = UUID.randomUUID();
		when(repository.existsBySlugAndExcluidoEmIsNull("sem-autorizacao")).thenReturn(false);
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(imagemPublicId))
				.thenReturn(Optional.of(imagem(imagemPublicId)));

		assertThatThrownBy(() -> service.criar("sem-autorizacao", NOME, "Arquiteta", null, null,
					imagemPublicId, "Retrato", null, null, false, 0, EstadoEditorial.PUBLICADO, AUTOR))
				.isInstanceOf(ColaboradorPublicacaoInvalidaException.class);
		verify(repository, never()).saveAndFlush(any(Colaborador.class));
		verifyNoInteractions(auditoriaService);
	}

	@Test
	void deveRecusarCriacaoPublicadaSemImagem() {
		when(repository.existsBySlugAndExcluidoEmIsNull("sem-imagem")).thenReturn(false);

		assertThatThrownBy(() -> service.criar("sem-imagem", NOME, "Arquiteta", null, null,
					null, null, null, null, true, 0, EstadoEditorial.PUBLICADO, AUTOR))
				.isInstanceOf(ColaboradorPublicacaoInvalidaException.class);
		verify(repository, never()).saveAndFlush(any(Colaborador.class));
		verifyNoInteractions(auditoriaService);
	}

	@Test
	void deveRecusarCriacaoComImagemSemAlt() {
		UUID imagemPublicId = UUID.randomUUID();
		when(repository.existsBySlugAndExcluidoEmIsNull("sem-alt")).thenReturn(false);
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(imagemPublicId))
				.thenReturn(Optional.of(imagem(imagemPublicId)));

		assertThatThrownBy(() -> service.criar("sem-alt", NOME, "Arquiteta", null, null,
					imagemPublicId, "  ", null, null, false, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(ColaboradorImagemInvalidaException.class);
		verify(repository, never()).saveAndFlush(any(Colaborador.class));
		verifyNoInteractions(auditoriaService);
	}

	@Test
	void deveRecusarImagemInexistenteOuAltSemImagem() {
		UUID imagemPublicId = UUID.randomUUID();
		when(repository.existsBySlugAndExcluidoEmIsNull("imagem-inexistente")).thenReturn(false);
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(imagemPublicId))
				.thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.criar("imagem-inexistente", NOME, "Arquiteta", null, null,
					imagemPublicId, "Retrato", null, null, false, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(ColaboradorImagemConflitoException.class);

		when(repository.existsBySlugAndExcluidoEmIsNull("alt-sem-imagem")).thenReturn(false);
		assertThatThrownBy(() -> service.criar("alt-sem-imagem", NOME, "Arquiteta", null, null,
					null, "Retrato", null, null, false, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(ColaboradorImagemInvalidaException.class);
		verify(repository, never()).saveAndFlush(any(Colaborador.class));
		verifyNoInteractions(auditoriaService);
	}

	@Test
	void deveRecusarSlugDuplicadoAntesDeResolverImagem() {
		when(repository.existsBySlugAndExcluidoEmIsNull("duplicado")).thenReturn(true);

		assertThatThrownBy(() -> service.criar("duplicado", NOME, "Arquiteta", null, null,
					UUID.randomUUID(), "Retrato", null, null, false, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(ColaboradorSlugConflictException.class);
		verifyNoInteractions(imagemRepository, auditoriaService);
		verify(repository, never()).saveAndFlush(any(Colaborador.class));
	}

	@Test
	void deveAtualizarPerfilComVersaoImagemEAuditarSemValoresPessoais() {
		UUID publicId = UUID.randomUUID();
		UUID imagemPublicId = UUID.randomUUID();
		Colaborador colaborador = colaborador(publicId, EstadoEditorial.RASCUNHO, null);
		Imagem imagem = imagem(imagemPublicId);
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(colaborador));
		when(repository.existsBySlugAndExcluidoEmIsNullAndPublicIdNot("perfil-atualizado", publicId))
				.thenReturn(false);
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(imagemPublicId))
				.thenReturn(Optional.of(imagem));

		Colaborador atualizado = service.atualizar(publicId, 0L, "Perfil-Atualizado", "Bruna de Tal",
				"Engenheira", "CREA 54321", "Nova biografia", imagemPublicId, "Retrato de Bruna",
				"top", "https://rede.example/bruna", true, 3, EstadoEditorial.RASCUNHO, OUTRO_AUTOR);

		assertThat(atualizado).isSameAs(colaborador);
		assertThat(atualizado.getSlug()).isEqualTo("perfil-atualizado");
		assertThat(atualizado.getNome()).isEqualTo("Bruna de Tal");
		assertThat(atualizado.getImagem()).isSameAs(imagem);
		assertThat(atualizado.getImagemAlt()).isEqualTo("Retrato de Bruna");
		assertThat(atualizado.getAtualizadoPor()).isEqualTo(OUTRO_AUTOR);
		verify(repository).saveAndFlush(colaborador);

		ArgumentCaptor<Collection<String>> campos = ArgumentCaptor.forClass(Collection.class);
		verify(auditoriaService).registrar(eq(OUTRO_AUTOR), eq("colaborador"), isNull(),
				eq(AcaoAuditoria.ATUALIZAR), eq(ResultadoAuditoria.SUCESSO), campos.capture());
		assertThat(campos.getValue()).contains("slug", "imagem_id", "imagem_alt", "estado")
				.doesNotContain("nome", "biografia", "credenciais", "url_social")
				.doesNotContain("Bruna de Tal", "Nova biografia", "CREA 54321", "https://rede.example/bruna");
	}

	@Test
	void deveRecusarAtualizacaoComVersaoDivergenteSemMutar() {
		UUID publicId = UUID.randomUUID();
		Colaborador colaborador = colaborador(publicId, EstadoEditorial.RASCUNHO, null);
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(colaborador));

		assertThatThrownBy(() -> service.atualizar(publicId, 1L, "novo-slug", NOME, "Arquiteta",
					null, null, null, null, null, null, false, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(ColaboradorVersionConflictException.class);
		assertThat(colaborador.getSlug()).isEqualTo("perfil-original");
		verify(repository, never()).saveAndFlush(any(Colaborador.class));
		verifyNoInteractions(imagemRepository, auditoriaService);
	}

	@Test
	void deveRecusarAtualizacaoComSlugOcupado() {
		UUID publicId = UUID.randomUUID();
		Colaborador colaborador = colaborador(publicId, EstadoEditorial.RASCUNHO, null);
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(colaborador));
		when(repository.existsBySlugAndExcluidoEmIsNullAndPublicIdNot("outro-perfil", publicId))
				.thenReturn(true);

		assertThatThrownBy(() -> service.atualizar(publicId, 0L, "outro-perfil", NOME, "Arquiteta",
					null, null, null, null, null, null, false, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(ColaboradorSlugConflictException.class);
		assertThat(colaborador.getSlug()).isEqualTo("perfil-original");
		verify(repository, never()).saveAndFlush(any(Colaborador.class));
		verifyNoInteractions(imagemRepository, auditoriaService);
	}

	@Test
	void deveListarPublicasNormalizandoConsultaEDelegandoPaginacao() {
		PageRequest pageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.ASC, "ordem"));
		Colaborador colaborador = colaborador(UUID.randomUUID(), EstadoEditorial.PUBLICADO,
				imagem(UUID.randomUUID()));
		when(repository.buscarPublicas("Ana", pageable)).thenReturn(new PageImpl<>(List.of(colaborador)));

		assertThat(service.listarPublicas(" Ana ", pageable).getContent()).containsExactly(colaborador);
		verify(repository).buscarPublicas("Ana", pageable);
	}

	@Test
	void deveListarAdministrativasComEstadoFiltroEExcluirRemovidos() {
		PageRequest pageable = PageRequest.of(1, 20, Sort.by(Sort.Direction.DESC, "nome"));
		when(repository.buscarAdministrativas(EstadoEditorial.RASCUNHO, "Arq", false, pageable))
				.thenReturn(new PageImpl<>(List.of()));

		assertThat(service.listarAdministrativas(EstadoEditorial.RASCUNHO, " Arq ", pageable).getContent())
				.isEmpty();
		verify(repository).buscarAdministrativas(EstadoEditorial.RASCUNHO, "Arq", false, pageable);
	}

	@Test
	void deveBuscarPorSlugUuidPublicoEAdministrativo() {
		UUID publicId = UUID.randomUUID();
		Colaborador colaborador = colaborador(publicId, EstadoEditorial.PUBLICADO, imagem(UUID.randomUUID()));
		when(repository.buscarPublicaPorSlug("perfil-publico")).thenReturn(Optional.of(colaborador));
		when(repository.buscarPublicaPorPublicId(publicId)).thenReturn(Optional.of(colaborador));
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(colaborador));

		assertThat(service.buscarPublica(" Perfil-Publico ")).isSameAs(colaborador);
		assertThat(service.buscarPublica(publicId)).isSameAs(colaborador);
		assertThat(service.buscarAdministrativa(publicId)).isSameAs(colaborador);
		verify(repository).buscarPublicaPorSlug("perfil-publico");
		verify(repository).buscarPublicaPorPublicId(publicId);
		verify(repository).findByPublicId(publicId);
	}

	@Test
	void deveLancarNaoEncontradoQuandoBuscaPublicaOuAdministrativaFalhar() {
		UUID publicId = UUID.randomUUID();
		when(repository.buscarPublicaPorSlug("inexistente")).thenReturn(Optional.empty());
		when(repository.buscarPublicaPorPublicId(publicId)).thenReturn(Optional.empty());
		when(repository.findByPublicId(publicId)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.buscarPublica("inexistente"))
				.isInstanceOf(ResourceNotFoundException.class);
		assertThatThrownBy(() -> service.buscarPublica(publicId))
				.isInstanceOf(ResourceNotFoundException.class);
		assertThatThrownBy(() -> service.buscarAdministrativa(publicId))
				.isInstanceOf(ResourceNotFoundException.class);
	}

	@Test
	void devePublicarArquivarEAuditarTransicoesSemDadosDePerfil() {
		UUID publicId = UUID.randomUUID();
		Colaborador colaborador = colaborador(publicId, EstadoEditorial.RASCUNHO, imagem(UUID.randomUUID()));
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(colaborador));

		service.publicar(publicId, 0L, AUTOR);
		assertThat(colaborador.getEstado()).isEqualTo(EstadoEditorial.PUBLICADO);
		assertThat(colaborador.isDisponivelPublicamente()).isTrue();

		service.arquivar(publicId, 0L, OUTRO_AUTOR);
		assertThat(colaborador.getEstado()).isEqualTo(EstadoEditorial.ARQUIVADO);
		assertThat(colaborador.getAtualizadoPor()).isEqualTo(OUTRO_AUTOR);

		ArgumentCaptor<AcaoAuditoria> acoes = ArgumentCaptor.forClass(AcaoAuditoria.class);
		ArgumentCaptor<Collection<String>> campos = ArgumentCaptor.forClass(Collection.class);
		verify(auditoriaService, times(2)).registrar(any(), eq("colaborador"), isNull(), acoes.capture(),
				eq(ResultadoAuditoria.SUCESSO), campos.capture());
		assertThat(acoes.getAllValues()).containsExactly(AcaoAuditoria.PUBLICAR, AcaoAuditoria.ALTERAR_STATUS);
		assertThat(campos.getAllValues()).allSatisfy(valor -> assertThat(valor)
				.contains("estado", "publicacao_autorizada")
				.doesNotContain("nome", "biografia", "url_social"));
	}

	@Test
	void deveRecusarPublicacaoSemRequisitosSemPersistir() {
		UUID publicId = UUID.randomUUID();
		Colaborador colaborador = colaborador(publicId, EstadoEditorial.RASCUNHO, null);
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(colaborador));

		assertThatThrownBy(() -> service.publicar(publicId, 0L, AUTOR))
				.isInstanceOf(ColaboradorPublicacaoInvalidaException.class);
		assertThat(colaborador.getEstado()).isEqualTo(EstadoEditorial.RASCUNHO);
		verify(repository, never()).saveAndFlush(any(Colaborador.class));
		verifyNoInteractions(auditoriaService);
	}

	@Test
	void deveAuditarAlteracaoDeEstadoSemMudancaSomenteComNomeTecnico() {
		UUID publicId = UUID.randomUUID();
		Colaborador colaborador = colaborador(publicId, EstadoEditorial.RASCUNHO, null);
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(colaborador));

		service.alterarEstado(publicId, EstadoEditorial.RASCUNHO, 0L, AUTOR);

		ArgumentCaptor<Collection<String>> campos = ArgumentCaptor.forClass(Collection.class);
		verify(auditoriaService).registrar(eq(AUTOR), eq("colaborador"), isNull(),
				eq(AcaoAuditoria.ALTERAR_STATUS), eq(ResultadoAuditoria.SUCESSO), campos.capture());
		assertThat(campos.getValue()).containsExactly("estado");
	}

	@Test
	void deveRemoverLogicamenteSerIdempotenteEAuditarSemDadosPessoais() {
		UUID publicId = UUID.randomUUID();
		Colaborador colaborador = colaborador(publicId, EstadoEditorial.RASCUNHO, null);
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(colaborador));

		service.remover(publicId, 0L, AUTOR);
		service.remover(publicId, 0L, OUTRO_AUTOR);

		assertThat(colaborador.isAtivo()).isFalse();
		assertThat(colaborador.getExcluidoEm()).isEqualTo(AGORA);
		assertThat(colaborador.getExcluidoPor()).isEqualTo(AUTOR);
		verify(repository, times(1)).saveAndFlush(colaborador);
		ArgumentCaptor<Collection<String>> campos = ArgumentCaptor.forClass(Collection.class);
		verify(auditoriaService).registrar(eq(AUTOR), eq("colaborador"), isNull(),
				eq(AcaoAuditoria.REMOVER), eq(ResultadoAuditoria.SUCESSO), campos.capture());
		assertThat(campos.getValue()).containsExactlyInAnyOrder("deleted_at", "deleted_by")
				.doesNotContain("nome", "biografia", "url_social");
	}

	@Test
	void deveRecusarRemocaoComVersaoInvalidaSemMutar() {
		UUID publicId = UUID.randomUUID();
		Colaborador colaborador = colaborador(publicId, EstadoEditorial.RASCUNHO, null);
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(colaborador));

		assertThatThrownBy(() -> service.remover(publicId, 1L, AUTOR))
				.isInstanceOf(ColaboradorVersionConflictException.class);
		assertThat(colaborador.isAtivo()).isTrue();
		verify(repository, never()).saveAndFlush(any(Colaborador.class));
		verifyNoInteractions(auditoriaService);
	}

	@Test
	void deveTraduzirLockEOcorrenciaDeSlugParaConflitosEstaveis() {
		when(repository.existsBySlugAndExcluidoEmIsNull("lock")).thenReturn(false);
		when(repository.saveAndFlush(any(Colaborador.class))).thenThrow(new OptimisticLockException());

		assertThatThrownBy(() -> service.criar("lock", NOME, "Arquiteta", null, null, null, null,
				null, null, false, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(ColaboradorVersionConflictException.class);

		when(repository.existsBySlugAndExcluidoEmIsNull("race")).thenReturn(false);
		when(repository.saveAndFlush(any(Colaborador.class)))
				.thenThrow(new DataIntegrityViolationException("unique"));
		assertThatThrownBy(() -> service.criar("race", NOME, "Arquiteta", null, null, null, null,
				null, null, false, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(ColaboradorSlugConflictException.class);
	}

	@Test
	void checkerDeImagemDeveConsultarSomenteVinculoAtivo() {
		when(repository.existeVinculoAtivoPorImagem(7L)).thenReturn(true);
		ColaboradorImagemVinculoChecker checker = new ColaboradorImagemVinculoChecker(repository);

		assertThat(checker.possuiVinculoAtivo(7L)).isTrue();
		assertThat(checker.possuiVinculoAtivo(null)).isFalse();
		verify(repository).existeVinculoAtivoPorImagem(7L);
	}

	private static Colaborador colaborador(UUID publicId, EstadoEditorial estado, Imagem imagem) {
		return Colaborador.criar(publicId, "perfil-original", NOME, "Arquiteta", CREDENCIAIS, BIOGRAFIA,
				imagem, imagem == null ? null : "Retrato", null, URL_SOCIAL,
				imagem != null, estado, 0, AUTOR);
	}

	private static Imagem imagem(UUID publicId) {
		return Imagem.criar(publicId, STORAGE_KEY, "image/png", 3, 1, 1, SHA256, AUTOR);
	}
}
