package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.repository.ImagemRepository;
import br.com.arqueatec.backend.storage.ImageStorage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.NoSuchFileException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Importação idempotente de imagens de sistema (seed) pelo mesmo pipeline do upload. */
@ExtendWith(MockitoExtension.class)
class ImagemServiceImportarSistemaTest {
	private static final UUID PUBLIC_ID = UUID.nameUUIDFromBytes("arqueatec:seed:imagem:fixture".getBytes());
	private static final String STORAGE_KEY = PUBLIC_ID + ".jpg";
	private static final String SHA256 = "a".repeat(64);
	/** SHA-256 dos bytes {1, 2, 3}, usados como conteúdo validado nos cenários de arquivo órfão. */
	private static final String SHA256_123 = "039058c6f2c0cb492c533b0a4d14ef77cc0f78abccced5287d84a1a2011cfb81";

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
		service = new ImagemService(repository, contentValidator, storage, List.of(), auditoriaService, metrics,
				Clock.fixed(Instant.parse("2026-11-11T12:00:00Z"), ZoneOffset.UTC));
	}

	@Test
	void deveValidarPersistirEPromoverComAutoriaNulaSemAuditoria() throws IOException {
		ImageStorage.PreparedImage prepared = new ImageStorage.PreparedImage(STORAGE_KEY, ".imagem-fixture.tmp");
		when(repository.findByPublicId(PUBLIC_ID)).thenReturn(Optional.empty());
		when(contentValidator.validate(any())).thenReturn(validada());
		when(storage.generateStorageKey(PUBLIC_ID, "jpg")).thenReturn(STORAGE_KEY);
		when(storage.read(STORAGE_KEY)).thenThrow(new NoSuchFileException(STORAGE_KEY));
		when(storage.writeTemporary(eq(STORAGE_KEY), any())).thenReturn(prepared);
		when(repository.saveAndFlush(any(Imagem.class))).thenAnswer(invocation -> invocation.getArgument(0));

		Imagem resultado = service.importarSistema(PUBLIC_ID, new ByteArrayInputStream(new byte[] {1}), "capa.jpg");

		assertThat(resultado.getPublicId()).isEqualTo(PUBLIC_ID);
		assertThat(resultado.getStorageKey()).isEqualTo(STORAGE_KEY);
		assertThat(resultado.getCriadoPor()).isNull();
		verify(storage).promote(prepared);
		verifyNoInteractions(auditoriaService, metrics);
	}

	@Test
	void deveSerNoOpQuandoImagemEArquivoJaExistem() throws IOException {
		Imagem existente = imagemExistente();
		when(repository.findByPublicId(PUBLIC_ID)).thenReturn(Optional.of(existente));
		when(storage.read(STORAGE_KEY)).thenReturn(new ByteArrayInputStream(new byte[] {1}));

		Imagem resultado = service.importarSistema(PUBLIC_ID, new ByteArrayInputStream(new byte[] {1}), "capa.jpg");

		assertThat(resultado).isSameAs(existente);
		verify(repository, never()).saveAndFlush(any());
		verify(storage, never()).writeTemporary(any(), any());
		verifyNoInteractions(contentValidator);
	}

	@Test
	void deveRematerializarArquivoAusenteSemRecriarORegistro() throws IOException {
		Imagem existente = imagemExistente();
		ImageStorage.PreparedImage prepared = new ImageStorage.PreparedImage(STORAGE_KEY, ".imagem-fixture.tmp");
		when(repository.findByPublicId(PUBLIC_ID)).thenReturn(Optional.of(existente));
		when(storage.read(STORAGE_KEY)).thenThrow(new NoSuchFileException(STORAGE_KEY));
		when(contentValidator.validate(any())).thenReturn(validada());
		when(storage.writeTemporary(eq(STORAGE_KEY), any())).thenReturn(prepared);

		Imagem resultado = service.importarSistema(PUBLIC_ID, new ByteArrayInputStream(new byte[] {1}), "capa.jpg");

		assertThat(resultado).isSameAs(existente);
		verify(storage).promote(prepared);
		verify(repository, never()).saveAndFlush(any());
	}

	@Test
	void deveAdotarArquivoOrfaoIdenticoSemSobrescreve() throws IOException {
		when(repository.findByPublicId(PUBLIC_ID)).thenReturn(Optional.empty());
		when(contentValidator.validate(any())).thenReturn(validada());
		when(storage.generateStorageKey(PUBLIC_ID, "jpg")).thenReturn(STORAGE_KEY);
		when(storage.read(STORAGE_KEY)).thenAnswer(invocation -> new ByteArrayInputStream(new byte[] {1, 2, 3}));
		when(repository.saveAndFlush(any(Imagem.class))).thenAnswer(invocation -> invocation.getArgument(0));

		Imagem resultado = service.importarSistema(PUBLIC_ID, new ByteArrayInputStream(new byte[] {1}), "capa.jpg");

		assertThat(resultado.getStorageKey()).isEqualTo(STORAGE_KEY);
		verify(storage, never()).writeTemporary(any(), any());
		verify(storage, never()).promote(any());
		verify(storage, never()).delete(any());
	}

	@Test
	void naoDeveSobrescreverArquivoOrfaoDivergente() throws IOException {
		when(repository.findByPublicId(PUBLIC_ID)).thenReturn(Optional.empty());
		when(contentValidator.validate(any())).thenReturn(validada());
		when(storage.generateStorageKey(PUBLIC_ID, "jpg")).thenReturn(STORAGE_KEY);
		when(storage.read(STORAGE_KEY)).thenAnswer(invocation -> new ByteArrayInputStream(new byte[] {9, 9}));

		assertThatThrownBy(() -> service.importarSistema(PUBLIC_ID, new ByteArrayInputStream(new byte[] {1}), "capa.jpg"))
				.isInstanceOf(IllegalStateException.class);
		verify(repository, never()).saveAndFlush(any());
		verify(storage, never()).writeTemporary(any(), any());
		verify(storage, never()).delete(any());
	}

	@Test
	void naoDeveRessuscitarImagemExcluidaLogicamente() throws IOException {
		Imagem excluida = imagemExistente();
		excluida.excluir(1L, Instant.parse("2026-11-11T12:00:00Z"));
		when(repository.findByPublicId(PUBLIC_ID)).thenReturn(Optional.of(excluida));

		assertThatThrownBy(() -> service.importarSistema(PUBLIC_ID, new ByteArrayInputStream(new byte[] {1}), "capa.jpg"))
				.isInstanceOf(IllegalStateException.class);
		verifyNoInteractions(storage, contentValidator);
	}

	private static Imagem imagemExistente() {
		return Imagem.criar(PUBLIC_ID, STORAGE_KEY, "image/jpeg", 3, 1, 1, SHA256, null);
	}

	private static ImageContentValidator.ValidatedImage validada() {
		return new ImageContentValidator.ValidatedImage(new byte[] {1, 2, 3}, "image/jpeg", "jpg", 3, 1, 1,
				SHA256_123);
	}
}
