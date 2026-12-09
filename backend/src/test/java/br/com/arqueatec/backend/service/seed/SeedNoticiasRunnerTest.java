package br.com.arqueatec.backend.service.seed;

import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.FormatoConteudo;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import br.com.arqueatec.backend.repository.NoticiaRepository;
import br.com.arqueatec.backend.service.ImagemService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.PlatformTransactionManager;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SeedNoticiasRunnerTest {

	@Mock
	private NoticiaRepository noticiaRepository;
	@Mock
	private ImagemService imagemService;
	@Mock
	private PlatformTransactionManager transactionManager;

	private SeedNoticiasRunner runner;

	@BeforeEach
	void setUp() {
		runner = new SeedNoticiasRunner(new SeedNoticiasProperties(true), noticiaRepository, imagemService,
				transactionManager);
	}

	@Test
	void deveCriarAsQuatroNoticiasPublicadasComIdentificadoresDeterministicos() throws IOException {
		when(noticiaRepository.findByPublicId(any())).thenReturn(Optional.empty());
		when(imagemService.importarSistema(any(), any(), any())).thenAnswer(invocation -> imagem(invocation.getArgument(0)));
		when(noticiaRepository.saveAndFlush(any(Noticia.class))).thenAnswer(invocation -> invocation.getArgument(0));

		int criadas = runner.executar();

		assertThat(criadas).isEqualTo(4);
		ArgumentCaptor<Noticia> captor = ArgumentCaptor.forClass(Noticia.class);
		verify(noticiaRepository, times(4)).saveAndFlush(captor.capture());
		List<Noticia> noticias = captor.getAllValues();
		assertThat(noticias).extracting(Noticia::getSlug).containsExactly("noticia-missao-espanha",
				"noticia-premio-fortec", "noticia-frontier-tech-hub", "noticia-certificacao-nbr17044");
		assertThat(noticias).extracting(Noticia::getOrdem).containsExactly(1, 2, 3, 4);
		assertThat(noticias).extracting(Noticia::getEstado).containsOnly(EstadoEditorial.PUBLICADO);
		assertThat(noticias).extracting(Noticia::getFormatoConteudo).containsOnly(FormatoConteudo.TEXTO);
		assertThat(noticias).extracting(Noticia::getCriadoPor).containsOnlyNulls();
		assertThat(noticias).extracting(Noticia::getPublicacao).containsExactly(
				Instant.parse("2026-08-12T15:00:00Z"), Instant.parse("2026-07-21T15:00:00Z"),
				Instant.parse("2026-05-29T15:00:00Z"), Instant.parse("2025-07-11T15:00:00Z"));
		for (Noticia noticia : noticias) {
			assertThat(noticia.getPublicId()).isEqualTo(uuid("arqueatec:seed:noticia:" + noticia.getSlug()));
			assertThat(noticia.getPublicId().version()).isEqualTo(3);
			assertThat(noticia.getImagem().getPublicId()).isEqualTo(uuid("arqueatec:seed:imagem:" + noticia.getSlug()));
			assertThat(noticia.getImagemAlt()).isNotBlank();
		}
		assertThat(noticias.get(0).getConteudo()).contains("\n\n").doesNotContain("\n\n\n");
	}

	@Test
	void devePularNoticiaExistenteEmQualquerEstadoSemTocarNaImagem() throws IOException {
		Noticia rascunho = noticia("noticia-missao-espanha", EstadoEditorial.RASCUNHO);
		Noticia arquivada = noticia("noticia-premio-fortec", EstadoEditorial.ARQUIVADO);
		when(noticiaRepository.findByPublicId(uuid("arqueatec:seed:noticia:noticia-missao-espanha")))
				.thenReturn(Optional.of(rascunho));
		when(noticiaRepository.findByPublicId(uuid("arqueatec:seed:noticia:noticia-premio-fortec")))
				.thenReturn(Optional.of(arquivada));
		when(noticiaRepository.findByPublicId(uuid("arqueatec:seed:noticia:noticia-frontier-tech-hub")))
				.thenReturn(Optional.of(noticia("noticia-frontier-tech-hub", EstadoEditorial.PUBLICADO)));
		when(noticiaRepository.findByPublicId(uuid("arqueatec:seed:noticia:noticia-certificacao-nbr17044")))
				.thenReturn(Optional.of(noticia("noticia-certificacao-nbr17044", EstadoEditorial.PUBLICADO)));

		assertThat(runner.executar()).isZero();

		verifyNoInteractions(imagemService);
		verify(noticiaRepository, never()).saveAndFlush(any());
	}

	@Test
	void naoDeveRecriarNoticiaExcluidaLogicamente() throws IOException {
		Noticia excluida = noticia("noticia-missao-espanha", EstadoEditorial.PUBLICADO);
		excluida.excluir(7L, Instant.parse("2026-11-11T12:00:00Z"));
		when(noticiaRepository.findByPublicId(any())).thenReturn(Optional.empty());
		when(noticiaRepository.findByPublicId(uuid("arqueatec:seed:noticia:noticia-missao-espanha")))
				.thenReturn(Optional.of(excluida));
		when(imagemService.importarSistema(any(), any(), any())).thenAnswer(invocation -> imagem(invocation.getArgument(0)));
		when(noticiaRepository.saveAndFlush(any(Noticia.class))).thenAnswer(invocation -> invocation.getArgument(0));

		assertThat(runner.executar()).isEqualTo(3);

		ArgumentCaptor<Noticia> captor = ArgumentCaptor.forClass(Noticia.class);
		verify(noticiaRepository, times(3)).saveAndFlush(captor.capture());
		assertThat(captor.getAllValues()).extracting(Noticia::getSlug).doesNotContain("noticia-missao-espanha");
		verify(imagemService, never()).importarSistema(eq(uuid("arqueatec:seed:imagem:noticia-missao-espanha")),
				any(), any());
	}

	@Test
	void imagemJaExistenteDeveSerReaproveitadaPeloServiceIdempotente() throws IOException {
		Imagem existente = imagem(uuid("arqueatec:seed:imagem:noticia-missao-espanha"));
		when(noticiaRepository.findByPublicId(any())).thenReturn(Optional.empty());
		when(imagemService.importarSistema(any(), any(), any())).thenAnswer(invocation -> imagem(invocation.getArgument(0)));
		doReturn(existente).when(imagemService).importarSistema(eq(existente.getPublicId()), any(), eq("news-missao-espanha.jpg"));
		when(noticiaRepository.saveAndFlush(any(Noticia.class))).thenAnswer(invocation -> invocation.getArgument(0));

		runner.executar();

		ArgumentCaptor<Noticia> captor = ArgumentCaptor.forClass(Noticia.class);
		verify(noticiaRepository, times(4)).saveAndFlush(captor.capture());
		assertThat(captor.getAllValues().get(0).getImagem()).isSameAs(existente);
	}

	@Test
	void falhaEmUmItemNaoDeveImpedirOsDemais() throws IOException {
		when(noticiaRepository.findByPublicId(any())).thenReturn(Optional.empty());
		when(imagemService.importarSistema(any(), any(InputStream.class), any())).thenAnswer(invocation -> imagem(invocation.getArgument(0)));
		doThrow(new IOException("storage indisponível")).when(imagemService)
				.importarSistema(eq(uuid("arqueatec:seed:imagem:noticia-premio-fortec")), any(), any());
		when(noticiaRepository.saveAndFlush(any(Noticia.class))).thenAnswer(invocation -> invocation.getArgument(0));

		assertThat(runner.executar()).isEqualTo(3);

		ArgumentCaptor<Noticia> captor = ArgumentCaptor.forClass(Noticia.class);
		verify(noticiaRepository, times(3)).saveAndFlush(captor.capture());
		assertThat(captor.getAllValues()).extracting(Noticia::getSlug).containsExactly("noticia-missao-espanha",
				"noticia-frontier-tech-hub", "noticia-certificacao-nbr17044");
	}

	@Test
	void falhaDePersistenciaNaoDevePropagar() throws IOException {
		when(noticiaRepository.findByPublicId(any())).thenReturn(Optional.empty());
		when(imagemService.importarSistema(any(), any(), any())).thenAnswer(invocation -> imagem(invocation.getArgument(0)));
		when(noticiaRepository.saveAndFlush(any(Noticia.class)))
				.thenThrow(new org.springframework.dao.DataIntegrityViolationException("slug em uso"));

		assertThat(runner.executar()).isZero();
	}

	@Test
	void desabilitadoNaoDeveFazerNada() {
		SeedNoticiasRunner desabilitado = new SeedNoticiasRunner(new SeedNoticiasProperties(false), noticiaRepository,
				imagemService, transactionManager);

		assertThat(desabilitado.executar()).isZero();

		verifyNoInteractions(noticiaRepository, imagemService);
	}

	private static UUID uuid(String chave) {
		return UUID.nameUUIDFromBytes(chave.getBytes(StandardCharsets.UTF_8));
	}

	private static Imagem imagem(UUID publicId) {
		return Imagem.criar(publicId, publicId + ".jpg", "image/jpeg", 100, 10, 10, "a".repeat(64), null);
	}

	private static Noticia noticia(String slug, EstadoEditorial estado) {
		return Noticia.criar(uuid("arqueatec:seed:noticia:" + slug), slug, "Tag", "Título", "Resumo", "Conteúdo",
				Instant.parse("2026-01-01T15:00:00Z"), null, null, null, estado, 1, null);
	}
}
