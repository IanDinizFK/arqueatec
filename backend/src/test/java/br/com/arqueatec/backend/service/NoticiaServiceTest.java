package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.ResultadoAuditoria;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.FormatoConteudo;
import br.com.arqueatec.backend.exception.ConteudoNoticiaInvalidoException;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import br.com.arqueatec.backend.exception.NoticiaEstadoInvalidoException;
import br.com.arqueatec.backend.exception.NoticiaImagemConflitoException;
import br.com.arqueatec.backend.exception.NoticiaImagemInvalidaException;
import br.com.arqueatec.backend.exception.NoticiaSlugConflictException;
import br.com.arqueatec.backend.exception.NoticiaVersionConflictException;
import br.com.arqueatec.backend.repository.ImagemRepository;
import br.com.arqueatec.backend.repository.NoticiaRepository;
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

import jakarta.persistence.OptimisticLockException;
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
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NoticiaServiceTest {
	private static final Instant AGORA = Instant.parse("2026-09-08T15:00:00Z");
	private static final Long AUTOR = 42L;

	@Mock
	private NoticiaRepository repository;

	@Mock
	private ImagemRepository imagemRepository;

	@Mock
	private AuditoriaService auditoriaService;

	private NoticiaService service;

	@BeforeEach
	void setUp() {
		service = new NoticiaService(repository, imagemRepository, auditoriaService,
				Clock.fixed(AGORA, ZoneOffset.UTC));
		lenient().when(repository.saveAndFlush(any(Noticia.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));
	}

	@Test
	void deveCriarRascunhoNormalizarSlugEAuditarSomenteNomesDeCampos() {
		when(repository.existsBySlugAndExcluidoEmIsNull("primeira-noticia")).thenReturn(false);

		Noticia noticia = service.criar(" Primeira-Noticia ", "tecnologia", "Título", "Resumo",
				"Conteúdo", null, null, null, "/noticias/primeira", 2,
				EstadoEditorial.RASCUNHO, AUTOR);

		assertThat(noticia.getSlug()).isEqualTo("primeira-noticia");
		assertThat(noticia.getEstado()).isEqualTo(EstadoEditorial.RASCUNHO);
		ArgumentCaptor<Collection<String>> campos = ArgumentCaptor.forClass(Collection.class);
		verify(auditoriaService).registrar(eq(AUTOR), eq("noticia"), isNull(), eq(AcaoAuditoria.CRIAR),
				eq(ResultadoAuditoria.SUCESSO), campos.capture());
		assertThat(campos.getValue()).contains("slug", "titulo", "conteudo")
				.doesNotContain("Título", "Conteúdo", "Resumo");
	}

	@Test
	void devePreencherDataAoCriarPublicada() {
		when(repository.existsBySlugAndExcluidoEmIsNull("noticia-publicada")).thenReturn(false);

		Noticia noticia = service.criar("noticia-publicada", "tag", "Título", "Resumo", "Conteúdo",
				null, null, null, null, 0, EstadoEditorial.PUBLICADO, AUTOR);

		assertThat(noticia.getEstado()).isEqualTo(EstadoEditorial.PUBLICADO);
		assertThat(noticia.getPublicacao()).isEqualTo(AGORA);
	}

	@Test
	void deveRecusarSlugDuplicadoImagemInvalidaEDataFutura() {
		when(repository.existsBySlugAndExcluidoEmIsNull("duplicada")).thenReturn(true);
		assertThatThrownBy(() -> service.criar("duplicada", "tag", "Título", "Resumo", "Conteúdo",
							 null, null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(NoticiaSlugConflictException.class);

		UUID imagemId = UUID.randomUUID();
		when(repository.existsBySlugAndExcluidoEmIsNull("com-imagem")).thenReturn(false);
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(imagemId)).thenReturn(Optional.empty());
		assertThatThrownBy(() -> service.criar("com-imagem", "tag", "Título", "Resumo", "Conteúdo",
							 null, imagemId, "Alt", null, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(NoticiaImagemConflitoException.class);

		when(repository.existsBySlugAndExcluidoEmIsNull("alt-sem-imagem")).thenReturn(false);
		assertThatThrownBy(() -> service.criar("alt-sem-imagem", "tag", "Título", "Resumo", "Conteúdo",
							 null, null, "Alt", null, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(NoticiaImagemInvalidaException.class);

		when(repository.existsBySlugAndExcluidoEmIsNull("futura")).thenReturn(false);
		assertThatThrownBy(() -> service.criar("futura", "tag", "Título", "Resumo", "Conteúdo",
							 AGORA.plusSeconds(1), null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(NoticiaEstadoInvalidoException.class);
		verify(repository, never()).saveAndFlush(any(Noticia.class));
	}

	@Test
	void deveAtualizarSomenteComVersaoEsperadaEAuditarSemValores() {
		UUID publicId = UUID.randomUUID();
		Noticia noticia = noticia(publicId, EstadoEditorial.RASCUNHO);
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(noticia));
		when(repository.existsBySlugAndExcluidoEmIsNullAndPublicIdNot("atualizada", publicId)).thenReturn(false);

		Noticia atualizada = service.atualizar(publicId, 0L, "atualizada", "tag-nova", "Título novo",
				"Resumo novo", "Conteúdo novo", null, null, null, "/destino", 3,
				EstadoEditorial.RASCUNHO, AUTOR);

		assertThat(atualizada.getSlug()).isEqualTo("atualizada");
		assertThat(atualizada.getAtualizadoPor()).isEqualTo(AUTOR);
		verify(auditoriaService).registrar(eq(AUTOR), eq("noticia"), isNull(), eq(AcaoAuditoria.ATUALIZAR),
				eq(ResultadoAuditoria.SUCESSO), any(Collection.class));
	}

	@Test
	void deveRecusarAtualizacaoComVersaoAntigaSemAlterarObjeto() {
		UUID publicId = UUID.randomUUID();
		Noticia noticia = noticia(publicId, EstadoEditorial.RASCUNHO);
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(noticia));

		assertThatThrownBy(() -> service.atualizar(publicId, 1L, "nova", "tag", "Título", "Resumo",
							 "Conteúdo", null, null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(NoticiaVersionConflictException.class);
		assertThat(noticia.getSlug()).isEqualTo("noticia-teste");
		verify(repository, never()).saveAndFlush(any(Noticia.class));
	}

	@Test
	void devePublicarArquivarERemoverLogicamente() {
		UUID publicId = UUID.randomUUID();
		Noticia noticia = noticia(publicId, EstadoEditorial.RASCUNHO);
		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(noticia));

		service.publicar(publicId, 0L, AUTOR);
		assertThat(noticia.getEstado()).isEqualTo(EstadoEditorial.PUBLICADO);
		assertThat(noticia.getPublicacao()).isEqualTo(AGORA);

		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(noticia));
		service.arquivar(publicId, 0L, AUTOR);
		assertThat(noticia.getEstado()).isEqualTo(EstadoEditorial.ARQUIVADO);

		when(repository.findByPublicId(publicId)).thenReturn(Optional.of(noticia));
		service.remover(publicId, 0L, AUTOR);
		assertThat(noticia.isAtiva()).isFalse();
		assertThat(noticia.getExcluidoPor()).isEqualTo(AUTOR);
	}

	@Test
	void deveTraduzirFalhaDeLockOuColisaoDeSlugParaConflitoEstavel() {
		when(repository.existsBySlugAndExcluidoEmIsNull("lock")).thenReturn(false);
		when(repository.saveAndFlush(any(Noticia.class))).thenThrow(new OptimisticLockException());
		assertThatThrownBy(() -> service.criar("lock", "tag", "Título", "Resumo", "Conteúdo",
							 null, null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(NoticiaVersionConflictException.class);

		when(repository.saveAndFlush(any(Noticia.class))).thenThrow(new DataIntegrityViolationException("unique"));
		assertThatThrownBy(() -> service.criar("race", "tag", "Título", "Resumo", "Conteúdo",
							 null, null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(NoticiaSlugConflictException.class);
	}

	@Test
	void deveDelegarListagensComRelogioEFiltros() {
		PageRequest pageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "publicacao"));
		when(repository.buscarPublicas(AGORA, "nofire", "tecnologia", pageable))
				.thenReturn(new PageImpl<>(List.of()));

		assertThat(service.listarPublicas(" nofire ", "tecnologia", pageable).getContent()).isEmpty();
		verify(repository).buscarPublicas(AGORA, "nofire", "tecnologia", pageable);
	}

	@Test
	void checkerDeImagemDeveConsultarSomenteVinculoAtivo() {
		when(repository.existeVinculoAtivoPorImagem(7L)).thenReturn(true);
		NoticiaImagemVinculoChecker checker = new NoticiaImagemVinculoChecker(repository);

		assertThat(checker.possuiVinculoAtivo(7L)).isTrue();
		assertThat(checker.possuiVinculoAtivo(null)).isFalse();
		verify(repository).existeVinculoAtivoPorImagem(7L);
	}

	private static Noticia noticia(UUID publicId, EstadoEditorial estado) {
		return Noticia.criar(publicId, "noticia-teste", "tag", "Título", "Resumo", "Conteúdo",
				estado == EstadoEditorial.PUBLICADO ? AGORA : null, null, null, null, estado, 0, AUTOR);
	}

	// ---- Spec 026: documento editorial v1 ----

	private static final UUID FIGURA_1 = UUID.fromString("11111111-1111-4111-8111-111111111111");
	private static final UUID FIGURA_2 = UUID.fromString("22222222-2222-4222-8222-222222222222");

	private static String documentoComFiguras(UUID... figuras) {
		StringBuilder blocos = new StringBuilder("{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"Abertura\"}]}");
		for (UUID figura : figuras) {
			blocos.append(",{\"type\":\"figura\",\"attrs\":{\"imagemPublicId\":\"").append(figura)
					.append("\",\"alt\":\"Foto\"}}");
		}
		return "{\"type\":\"doc\",\"content\":[" + blocos + "]}";
	}

	private static Imagem imagem(UUID publicId) {
		return Imagem.criar(publicId, publicId + ".png", "image/png", 10, 800, 600, "a".repeat(64), AUTOR);
	}

	@Test
	void deveCriarDocumentoEditorialEVincularFigurasNaOrdem() {
		when(repository.existsBySlugAndExcluidoEmIsNull("rica")).thenReturn(false);
		Imagem primeira = imagem(FIGURA_1);
		Imagem segunda = imagem(FIGURA_2);
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(FIGURA_1)).thenReturn(Optional.of(primeira));
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(FIGURA_2)).thenReturn(Optional.of(segunda));

		Noticia noticia = service.criar("rica", "tag", "Título", "Resumo", documentoComFiguras(FIGURA_2, FIGURA_1, FIGURA_2),
				FormatoConteudo.DOCUMENTO_V1, null, null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR);

		assertThat(noticia.getFormatoConteudo()).isEqualTo(FormatoConteudo.DOCUMENTO_V1);
		assertThat(noticia.getImagensConteudo()).extracting(vinculo -> vinculo.getImagem())
				.containsExactly(segunda, primeira, segunda);
		ArgumentCaptor<Collection<String>> campos = ArgumentCaptor.forClass(Collection.class);
		verify(auditoriaService).registrar(eq(AUTOR), eq("noticia"), isNull(), eq(AcaoAuditoria.CRIAR),
				eq(ResultadoAuditoria.SUCESSO), campos.capture());
		assertThat(campos.getValue()).contains("conteudo", "formato_conteudo").doesNotContain("Abertura");
	}

	@Test
	void deveRejeitarDocumentoInvalidoSemGravar() {
		when(repository.existsBySlugAndExcluidoEmIsNull("invalida")).thenReturn(false);

		assertThatThrownBy(() -> service.criar("invalida", "tag", "Título", "Resumo",
				"{\"type\":\"doc\",\"content\":[{\"type\":\"iframe\"}]}", FormatoConteudo.DOCUMENTO_V1, null, null,
				null, null, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(ConteudoNoticiaInvalidoException.class);
		verify(repository, never()).saveAndFlush(any());
	}

	@Test
	void deveRecusarFiguraComImagemInexistente() {
		when(repository.existsBySlugAndExcluidoEmIsNull("sem-imagem")).thenReturn(false);
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(FIGURA_1)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.criar("sem-imagem", "tag", "Título", "Resumo", documentoComFiguras(FIGURA_1),
				FormatoConteudo.DOCUMENTO_V1, null, null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR))
				.isInstanceOf(NoticiaImagemConflitoException.class);
		verify(repository, never()).saveAndFlush(any());
	}

	@Test
	void atualizarSemFormatoMantemDocumentoEFiguras() {
		Imagem primeira = imagem(FIGURA_1);
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(FIGURA_1)).thenReturn(Optional.of(primeira));
		when(repository.existsBySlugAndExcluidoEmIsNull("mantem")).thenReturn(false);
		Noticia noticia = service.criar("mantem", "tag", "Título", "Resumo", documentoComFiguras(FIGURA_1),
				FormatoConteudo.DOCUMENTO_V1, null, null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR);
		when(repository.findByPublicId(noticia.getPublicId())).thenReturn(Optional.of(noticia));
		when(repository.existsBySlugAndExcluidoEmIsNullAndPublicIdNot("mantem", noticia.getPublicId())).thenReturn(false);

		service.atualizar(noticia.getPublicId(), 0L, "mantem", "tag", "Título novo", "Resumo",
				documentoComFiguras(FIGURA_1), null, null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR);

		assertThat(noticia.getFormatoConteudo()).isEqualTo(FormatoConteudo.DOCUMENTO_V1);
		assertThat(noticia.getImagensConteudo()).hasSize(1);
	}

	@Test
	void textoPuroNaoPassaPeloValidadorNemVinculaFiguras() {
		when(repository.existsBySlugAndExcluidoEmIsNull("texto")).thenReturn(false);

		Noticia noticia = service.criar("texto", "tag", "Título", "Resumo", "{\"type\":\"iframe\"}", null, null, null,
				null, null, 0, EstadoEditorial.RASCUNHO, AUTOR);

		assertThat(noticia.getFormatoConteudo()).isEqualTo(FormatoConteudo.TEXTO);
		assertThat(noticia.getImagensConteudo()).isEmpty();
	}

	@Test
	void atualizarParaTextoRemoveFigurasERedimensionaVinculos() {
		Imagem primeira = imagem(FIGURA_1);
		Imagem segunda = imagem(FIGURA_2);
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(FIGURA_1)).thenReturn(Optional.of(primeira));
		when(imagemRepository.findByPublicIdAndExcluidoEmIsNull(FIGURA_2)).thenReturn(Optional.of(segunda));
		when(repository.existsBySlugAndExcluidoEmIsNull("evolui")).thenReturn(false);
		Noticia noticia = service.criar("evolui", "tag", "Título", "Resumo", documentoComFiguras(FIGURA_1, FIGURA_2),
				FormatoConteudo.DOCUMENTO_V1, null, null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR);
		when(repository.findByPublicId(noticia.getPublicId())).thenReturn(Optional.of(noticia));
		when(repository.existsBySlugAndExcluidoEmIsNullAndPublicIdNot("evolui", noticia.getPublicId())).thenReturn(false);

		service.atualizar(noticia.getPublicId(), 0L, "evolui", "tag", "Título", "Resumo", documentoComFiguras(FIGURA_2),
				FormatoConteudo.DOCUMENTO_V1, null, null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR);
		assertThat(noticia.getImagensConteudo()).extracting(vinculo -> vinculo.getImagem()).containsExactly(segunda);
		assertThat(noticia.getImagensConteudo()).extracting(vinculo -> vinculo.getPosicao()).containsExactly(0);

		service.atualizar(noticia.getPublicId(), 0L, "evolui", "tag", "Título", "Resumo", "Texto simples",
				FormatoConteudo.TEXTO, null, null, null, null, 0, EstadoEditorial.RASCUNHO, AUTOR);
		assertThat(noticia.getFormatoConteudo()).isEqualTo(FormatoConteudo.TEXTO);
		assertThat(noticia.getImagensConteudo()).isEmpty();
	}
}
