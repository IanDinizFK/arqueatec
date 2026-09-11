package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.exception.ImageInUseException;
import br.com.arqueatec.backend.exception.ImageTypeUnsupportedException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.repository.ImagemRepository;
import br.com.arqueatec.backend.storage.ImageStorage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.NoSuchFileException;
import java.nio.file.FileAlreadyExistsException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ImagemServiceTest {
	private static final Instant AGORA = Instant.parse("2026-09-07T06:00:00Z");
	private static final String STORAGE_KEY = "1f2e3d4c-5b6a-4f8e-9d0c-1b2a3c4d5e6f.png";
	private static final String SHA256 = "a".repeat(64);

	@Mock
	private ImagemRepository repository;

	@Mock
	private ImageContentValidator contentValidator;

	@Mock
	private ImageStorage storage;

	@Mock
	private AuditoriaService auditoriaService;

	@Mock
	private OperationalMetrics metrics;

	private ImagemService service;

	@BeforeEach
	void setUp() {
		service = new ImagemService(repository, contentValidator, storage, List.of(), auditoriaService,
				metrics, Clock.fixed(AGORA, ZoneOffset.UTC));
	}

	@Test
	void deveValidarPersistirPromoverEAuditarNaCriacao() throws IOException {
		ImageContentValidator.ValidatedImage validada = validada();
		ImageStorage.PreparedImage prepared = new ImageStorage.PreparedImage(STORAGE_KEY, ".imagem-fixture.tmp");
		when(contentValidator.validate(any())).thenReturn(validada);
		when(storage.generateStorageKey(any(UUID.class), eq("png"))).thenReturn(STORAGE_KEY);
		when(storage.writeTemporary(eq(STORAGE_KEY), any())).thenReturn(prepared);
		when(repository.saveAndFlush(any(Imagem.class))).thenAnswer(invocation -> invocation.getArgument(0));

		Imagem result = service.armazenar(new ByteArrayInputStream(new byte[] {1}), 42L);

		assertThat(result.getPublicId()).isNotNull();
		assertThat(result.getStorageKey()).isEqualTo(STORAGE_KEY);
		verify(storage).promote(prepared);
		verify(auditoriaService).registrar(eq(42L), eq("imagem"), any(), any(), any(), any());
		verify(metrics).imageUploadAccepted(3);
	}

	@Test
	void deveValidarAntesDeTocarNoStorage() throws IOException {
		when(contentValidator.validate(any())).thenThrow(new ImageTypeUnsupportedException());

		assertThatThrownBy(() -> service.armazenar(new ByteArrayInputStream(new byte[] {1}), 42L))
				.isInstanceOf(ImageTypeUnsupportedException.class);
		verifyNoInteractions(storage, repository, auditoriaService);
		verify(metrics).imageUploadRejected();
	}

	@Test
	void deveCompensarTemporarioEArquivoFinalQuandoPersistenciaFalhar() throws IOException {
		ImageStorage.PreparedImage prepared = new ImageStorage.PreparedImage(STORAGE_KEY, ".imagem-fixture.tmp");
		when(contentValidator.validate(any())).thenReturn(validada());
		when(storage.generateStorageKey(any(UUID.class), eq("png"))).thenReturn(STORAGE_KEY);
		when(storage.writeTemporary(eq(STORAGE_KEY), any())).thenReturn(prepared);
		when(repository.saveAndFlush(any(Imagem.class)))
				.thenThrow(new DataIntegrityViolationException("falha de fixture"));

			assertThatThrownBy(() -> service.armazenar(new ByteArrayInputStream(new byte[] {1}), 42L))
				.isInstanceOf(DataIntegrityViolationException.class);
		verify(storage).discard(prepared);
		verify(storage, never()).delete(STORAGE_KEY);
		verify(storage, never()).promote(any());
		verify(metrics).imageUploadRejected();
	}

	@Test
	void devePreservarArquivoExistenteQuandoStorageSinalizaConflitoAntesDaPromocao() throws IOException {
		when(contentValidator.validate(any())).thenReturn(validada());
		when(storage.generateStorageKey(any(UUID.class), eq("png"))).thenReturn(STORAGE_KEY);
		when(storage.writeTemporary(eq(STORAGE_KEY), any()))
				.thenThrow(new FileAlreadyExistsException(STORAGE_KEY));

		assertThatThrownBy(() -> service.armazenar(new ByteArrayInputStream(new byte[] {1}), 42L))
				.isInstanceOf(FileAlreadyExistsException.class);
		verify(storage, never()).discard(any());
		verify(storage, never()).delete(any());
		verify(repository, never()).saveAndFlush(any());
	}

	@Test
	void deveCompensarArquivoPromovidoQuandoTransacaoFazRollback() throws IOException {
		prepararValidacaoNo(contentValidator, storage, repository);

		TransactionSynchronizationManager.initSynchronization();
		try {
			service.armazenar(new ByteArrayInputStream(new byte[] {1}), 42L);

			TransactionSynchronizationManager.getSynchronizations().forEach(sincronizacao ->
					sincronizacao.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));

			verify(storage).delete(STORAGE_KEY);
		} finally {
			TransactionSynchronizationManager.clearSynchronization();
		}
	}

	@Test
	void deveCompensarQuandoPromocaoFalhaAntesDeConcluir() throws IOException {
		ImageStorage.PreparedImage prepared = prepararValidacao();
		when(repository.saveAndFlush(any(Imagem.class))).thenAnswer(invocation -> invocation.getArgument(0));
		doThrow(new IOException("falha antes da promoção")).when(storage).promote(prepared);

		assertThatThrownBy(() -> service.armazenar(new ByteArrayInputStream(new byte[] {1}), 42L))
				.isInstanceOf(IOException.class);
		verify(storage).discard(prepared);
		verify(storage).delete(STORAGE_KEY);
		verify(auditoriaService, never()).registrar(any(), any(), any(), any(), any(), any());
	}

	@Test
	void deveCompensarQuandoPromocaoFalhaDepoisDeConcluir() throws IOException {
		ImageStorage.PreparedImage prepared = prepararValidacao();
		when(repository.saveAndFlush(any(Imagem.class))).thenAnswer(invocation -> invocation.getArgument(0));
		AtomicBoolean promovido = new AtomicBoolean();
		doAnswer(invocation -> {
			promovido.set(true);
			throw new IOException("falha após a promoção");
		}).when(storage).promote(prepared);

		assertThatThrownBy(() -> service.armazenar(new ByteArrayInputStream(new byte[] {1}), 42L))
				.isInstanceOf(IOException.class);
		assertThat(promovido).isTrue();
		verify(storage).discard(prepared);
		verify(storage).delete(STORAGE_KEY);
	}

	@Test
	void deveCompensarRollbackPosteriorQuandoAuditoriaFalha() throws IOException {
		prepararValidacao();
		when(repository.saveAndFlush(any(Imagem.class))).thenAnswer(invocation -> invocation.getArgument(0));
		doThrow(new IllegalStateException("falha de auditoria")).when(auditoriaService)
				.registrar(any(), any(), any(), any(), any(), any());

		TransactionSynchronizationManager.initSynchronization();
		try {
			assertThatThrownBy(() -> service.armazenar(new ByteArrayInputStream(new byte[] {1}), 42L))
					.isInstanceOf(IllegalStateException.class);
			verify(storage).discard(any());
			verify(storage).delete(STORAGE_KEY);

			TransactionSynchronizationManager.getSynchronizations().forEach(sincronizacao ->
					sincronizacao.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));
			verify(storage, times(2)).delete(STORAGE_KEY);
		} finally {
			TransactionSynchronizationManager.clearSynchronization();
		}
	}

	@Test
	void deveSuprimirFalhasDeCleanupSemPerderFalhaPrincipal() throws IOException {
		ImageStorage.PreparedImage prepared = prepararValidacao();
		when(repository.saveAndFlush(any(Imagem.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));
		doThrow(new IOException("falha principal")).when(storage).promote(prepared);
		doThrow(new IOException("falha descarte")).when(storage).discard(prepared);
		doThrow(new IOException("falha remoção")).when(storage).delete(STORAGE_KEY);

		Throwable failure = catchThrowable(() ->
				service.armazenar(new ByteArrayInputStream(new byte[] {1}), 42L));

		assertThat(failure).isInstanceOf(IOException.class).hasMessage("falha principal");
		assertThat(failure.getSuppressed())
				.extracting(Throwable::getMessage)
				.containsExactly("falha descarte", "falha remoção");
	}

	@Test
	void deveBuscarPublicaSomenteImagemAtiva() {
		UUID publicId = UUID.randomUUID();
		Imagem imagem = imagem(publicId);
		when(repository.findByPublicIdAndExcluidoEmIsNull(publicId)).thenReturn(Optional.of(imagem));

		assertThat(service.buscarPublica(publicId)).isSameAs(imagem);
		verify(repository).findByPublicIdAndExcluidoEmIsNull(publicId);
	}

	@Test
	void deveAbrirConteudoSomenteDaImagemAtiva() throws IOException {
		UUID publicId = UUID.randomUUID();
		Imagem imagem = imagem(publicId);
		when(repository.findByPublicIdAndExcluidoEmIsNull(publicId)).thenReturn(Optional.of(imagem));
		ByteArrayInputStream stream = new ByteArrayInputStream(new byte[] {1, 2, 3});
		when(storage.read(STORAGE_KEY)).thenReturn(stream);

		ImagemService.ImagemConteudo result = service.abrirConteudoPublico(publicId);

		assertThat(result.imagem()).isSameAs(imagem);
		assertThat(result.stream()).isSameAs(stream);
		verify(storage).read(STORAGE_KEY);
	}

	@Test
	void deveTratarArquivoAusenteComoNaoEncontradoSemExporDetalhesDoStorage() throws IOException {
		UUID publicId = UUID.randomUUID();
		Imagem imagem = imagem(publicId);
		when(repository.findByPublicIdAndExcluidoEmIsNull(publicId)).thenReturn(Optional.of(imagem));
		when(storage.read(STORAGE_KEY)).thenThrow(new NoSuchFileException("caminho-interno"));

		assertThatThrownBy(() -> service.abrirConteudoPublico(publicId))
				.isInstanceOf(ResourceNotFoundException.class)
				.hasMessage("Recurso Imagem não encontrado.")
				.hasMessageNotContaining("caminho-interno");
		verify(metrics).imageFileMissing();
	}

	@Test
	void deveImpedirRemocaoQuandoCheckerIndicaVinculoAtivo() {
		Imagem imagem = imagem(UUID.randomUUID());
		when(repository.findByPublicId(imagem.getPublicId())).thenReturn(Optional.of(imagem));
		ImagemVinculoAtivoChecker checker = imagemId -> true;
		service = new ImagemService(repository, contentValidator, storage, List.of(checker), auditoriaService,
				metrics, Clock.fixed(AGORA, ZoneOffset.UTC));

		assertThatThrownBy(() -> service.remover(imagem.getPublicId(), 42L))
				.isInstanceOf(ImageInUseException.class);
		verify(repository, never()).saveAndFlush(any());
		verifyNoInteractions(auditoriaService);
	}

	@Test
	void deveRemoverLogicamenteSemCheckerRegistradoEAuditar() {
		Imagem imagem = imagem(UUID.randomUUID());
		when(repository.findByPublicId(imagem.getPublicId())).thenReturn(Optional.of(imagem));

		service.remover(imagem.getPublicId(), 42L);

		assertThat(imagem.isAtiva()).isFalse();
		assertThat(imagem.getExcluidoPor()).isEqualTo(42L);
		verify(repository).saveAndFlush(imagem);
		verify(auditoriaService).registrar(eq(42L), eq("imagem"), any(), any(), any(), any());
	}

	private static ImageContentValidator.ValidatedImage validada() {
		return new ImageContentValidator.ValidatedImage(new byte[] {1, 2, 3}, "image/png", "png", 3, 1, 1, SHA256);
	}

	private ImageStorage.PreparedImage prepararValidacao() throws IOException {
		ImageStorage.PreparedImage prepared = new ImageStorage.PreparedImage(STORAGE_KEY, ".imagem-fixture.tmp");
		when(contentValidator.validate(any())).thenReturn(validada());
		when(storage.generateStorageKey(any(UUID.class), eq("png"))).thenReturn(STORAGE_KEY);
		when(storage.writeTemporary(eq(STORAGE_KEY), any())).thenReturn(prepared);
		return prepared;
	}

	private static void prepararValidacaoNo(ImageContentValidator contentValidator, ImageStorage storage,
			ImagemRepository repository) throws IOException {
		ImageStorage.PreparedImage prepared = new ImageStorage.PreparedImage(STORAGE_KEY, ".imagem-fixture.tmp");
		when(contentValidator.validate(any())).thenReturn(validada());
		when(storage.generateStorageKey(any(UUID.class), eq("png"))).thenReturn(STORAGE_KEY);
		when(storage.writeTemporary(eq(STORAGE_KEY), any())).thenReturn(prepared);
		when(repository.saveAndFlush(any(Imagem.class))).thenAnswer(invocation -> invocation.getArgument(0));
	}

	private static Imagem imagem(UUID publicId) {
		return Imagem.criar(publicId, STORAGE_KEY, "image/png", 3, 1, 1, SHA256, 42L);
	}
}
