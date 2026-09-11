package br.com.arqueatec.backend.storage;

import br.com.arqueatec.backend.config.ImageStorageProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.util.unit.DataSize;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FileSystemImageStorageTest {
	private static final UUID PUBLIC_ID = UUID.fromString("123e4567-e89b-42d3-a456-426614174000");
	private static final String STORAGE_KEY = PUBLIC_ID + ".png";

	@TempDir
	Path root;

	private FileSystemImageStorage storage;

	@BeforeEach
	void setUp() {
		storage = new FileSystemImageStorage(new ImageStorageProperties(root,
				DataSize.ofMegabytes(5), 4096, 4096));
	}

	@Test
	void deveGerarChaveInternaSomenteComUuidEExtensaoPermitida() {
		assertThat(storage.generateStorageKey(PUBLIC_ID, " PNG ")).isEqualTo(STORAGE_KEY);
		assertThat(storage.generateStorageKey(PUBLIC_ID, "JpG")).isEqualTo(PUBLIC_ID + ".jpg");

		assertThatThrownBy(() -> storage.generateStorageKey(PUBLIC_ID, "gif"))
				.isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> storage.generateStorageKey(PUBLIC_ID, "../png"))
				.isInstanceOf(IllegalArgumentException.class);
	}

	@Test
	void deveEscreverPromoverLerRemoverEDescartarArquivosTemporarios() throws IOException {
		byte[] original = {1, 2, 3, 4};
		ImageStorage.PreparedImage prepared = storage.writeTemporary(STORAGE_KEY,
				new ByteArrayInputStream(original));
		Path temporary = root.resolve(prepared.temporaryKey());
		Path target = root.resolve(STORAGE_KEY);

		assertThat(temporary.getParent()).isEqualTo(root);
		assertThat(Files.exists(temporary)).isTrue();
		storage.promote(prepared);
		assertThat(Files.exists(temporary)).isFalse();
		assertThat(Files.readAllBytes(target)).containsExactly(original);

		try (InputStream input = storage.read(STORAGE_KEY)) {
			assertThat(input.readAllBytes()).containsExactly(original);
		}
		storage.delete(STORAGE_KEY);
		storage.delete(STORAGE_KEY);
		assertThat(Files.exists(target)).isFalse();

		ImageStorage.PreparedImage discarded = storage.writeTemporary(
				PUBLIC_ID + ".jpg", new ByteArrayInputStream(new byte[] {9}));
		Path discardedPath = root.resolve(discarded.temporaryKey());
		storage.discard(discarded);
		storage.discard(discarded);
		assertThat(Files.exists(discardedPath)).isFalse();
	}

	@Test
	void deveRejeitarChavesInvalidasETraversalSemAcessarForaDaRaiz() {
		assertThatThrownBy(() -> storage.read("../fora.png"))
				.isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> storage.delete("../../fora.png"))
				.isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> storage.read(root.resolve("fora.png").toString()))
				.isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> storage.discard(new ImageStorage.PreparedImage(
				"../fora.png", ".imagem-escape.tmp")))
				.isInstanceOf(IllegalArgumentException.class);
	}

	@Test
	void deveLimparTemporarioQuandoStreamFalha() {
		InputStream failing = new InputStream() {
			private boolean first = true;

			@Override
			public int read() throws IOException {
				if (first) {
					first = false;
					return 7;
				}
				throw new IOException("falha controlada");
			}

			@Override
			public int read(byte[] bytes, int offset, int length) throws IOException {
				if (first) {
					first = false;
					bytes[offset] = 7;
					return 1;
				}
				throw new IOException("falha controlada");
			}
		};

		assertThatThrownBy(() -> storage.writeTemporary(STORAGE_KEY, failing))
				.isInstanceOf(IOException.class);
		assertThat(listTemporaryFiles()).isEmpty();
	}

	@Test
	void deveFalharSemSobrescreverDestinoPreexistenteELimparTemporario() throws IOException {
		Path target = root.resolve(STORAGE_KEY);
		Files.write(target, new byte[] {8, 8}, StandardOpenOption.CREATE_NEW);

		assertThatThrownBy(() -> storage.writeTemporary(STORAGE_KEY,
				new ByteArrayInputStream(new byte[] {1, 1, 1})))
				.isInstanceOf(IOException.class);
		assertThat(Files.readAllBytes(target)).containsExactly(8, 8);
		assertThat(listTemporaryFiles()).isEmpty();
	}

	@Test
	void deveRecusarDestinoSimbolicoSemSeguirParaForaDaRaiz() throws IOException {
		Path outsideRoot = root.resolveSibling(root.getFileName() + "-outside");
		Files.createDirectories(outsideRoot);
		Path outsideFile = outsideRoot.resolve("secret.txt");
		Files.write(outsideFile, new byte[] {4, 2}, StandardOpenOption.CREATE_NEW);
		Path symbolicTarget = root.resolve(STORAGE_KEY);
		try {
			Files.createSymbolicLink(symbolicTarget, outsideFile);
		} catch (UnsupportedOperationException | SecurityException exception) {
			cleanup(outsideFile, outsideRoot, symbolicTarget);
			return;
		} catch (IOException exception) {
			cleanup(outsideFile, outsideRoot, symbolicTarget);
			return;
		}

		try {
			assertThatThrownBy(() -> storage.writeTemporary(STORAGE_KEY,
					new ByteArrayInputStream(new byte[] {1, 2, 3})))
					.isInstanceOf(IllegalArgumentException.class);
			assertThat(listTemporaryFiles()).isEmpty();
			assertThat(Files.readAllBytes(outsideFile)).containsExactly(4, 2);
			assertThatThrownBy(() -> storage.read(STORAGE_KEY))
					.isInstanceOf(IllegalArgumentException.class);
			assertThat(Files.isSymbolicLink(symbolicTarget)).isTrue();
		} finally {
			cleanup(symbolicTarget, outsideFile, outsideRoot);
		}
	}

	@Test
	void deveRecusarTemporarioSimbolicoSemApagarAlvoExterno() throws IOException {
		String temporaryKey = ".imagem-escape.tmp";
		Path outsideFile = root.resolveSibling(root.getFileName() + "-temporary-secret.txt");
		Files.write(outsideFile, new byte[] {6, 6}, StandardOpenOption.CREATE_NEW);
		Path symbolicTemporary = root.resolve(temporaryKey);
		try {
			Files.createSymbolicLink(symbolicTemporary, outsideFile);
		} catch (UnsupportedOperationException | SecurityException exception) {
			cleanup(outsideFile, symbolicTemporary);
			return;
		} catch (IOException exception) {
			cleanup(outsideFile, symbolicTemporary);
			return;
		}

		try {
			ImageStorage.PreparedImage prepared = new ImageStorage.PreparedImage(STORAGE_KEY, temporaryKey);
			assertThatThrownBy(() -> storage.promote(prepared))
					.isInstanceOf(IllegalArgumentException.class);
			assertThat(Files.readAllBytes(outsideFile)).containsExactly(6, 6);
			assertThat(Files.isSymbolicLink(symbolicTemporary)).isTrue();
		} finally {
			cleanup(symbolicTemporary, outsideFile);
		}
	}

	private java.util.List<Path> listTemporaryFiles() {
		try (var paths = Files.list(root)) {
			return paths.filter(path -> path.getFileName().toString().startsWith(".imagem-"))
					.toList();
		} catch (IOException exception) {
			throw new AssertionError(exception);
		}
	}

	private static void cleanup(Path... paths) throws IOException {
		for (Path path : paths) {
			Files.deleteIfExists(path);
		}
	}
}
