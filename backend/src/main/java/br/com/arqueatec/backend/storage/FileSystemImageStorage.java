package br.com.arqueatec.backend.storage;

import br.com.arqueatec.backend.config.ImageStorageProperties;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.nio.channels.FileChannel;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.FileAlreadyExistsException;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/** Adapter filesystem que mantém chaves internas e bytes confinados à raiz configurada. */
@Component
public class FileSystemImageStorage implements ImageStorage {
	private static final Set<String> EXTENSIONS = Set.of("jpg", "png", "webp");
	private static final Pattern STORAGE_KEY = Pattern.compile(
			"^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.(jpg|png|webp)$");
	private static final Pattern TEMPORARY_KEY = Pattern.compile("^\\.imagem-[A-Za-z0-9]+\\.tmp$");

	private final Path root;

	public FileSystemImageStorage(ImageStorageProperties properties) {
		this.root = Objects.requireNonNull(properties, "properties").root().toAbsolutePath().normalize();
	}

	@Override
	public String generateStorageKey(UUID publicId, String extension) {
		Objects.requireNonNull(publicId, "publicId");
		Objects.requireNonNull(extension, "extension");
		String normalizedExtension = extension.trim().toLowerCase(Locale.ROOT);
		if (!EXTENSIONS.contains(normalizedExtension)) {
			throw new IllegalArgumentException("extensão de imagem inválida");
		}
		return validateStorageKey(publicId + "." + normalizedExtension);
	}

	@Override
	public PreparedImage writeTemporary(String storageKey, InputStream content) throws IOException {
		String safeStorageKey = validateStorageKey(storageKey);
		Objects.requireNonNull(content, "content");
		ensureRoot();
		Path targetPath = resolveStorageKey(safeStorageKey);
		if (Files.exists(targetPath, LinkOption.NOFOLLOW_LINKS)) {
			throw new FileAlreadyExistsException("destino de imagem já existe");
		}
		Path temporaryPath = Files.createTempFile(root, ".imagem-", ".tmp");
		try {
			Files.copy(content, temporaryPath, StandardCopyOption.REPLACE_EXISTING);
			forceFile(temporaryPath);
			return new PreparedImage(safeStorageKey, temporaryPath.getFileName().toString());
		} catch (IOException | RuntimeException exception) {
			deleteAfterFailure(temporaryPath, exception);
			throw exception;
		}
	}

	@Override
	public void promote(PreparedImage prepared) throws IOException {
		Objects.requireNonNull(prepared, "prepared");
		Path temporaryPath = null;
		try {
			temporaryPath = resolveTemporary(prepared.temporaryKey());
			Path targetPath = resolveStorageKey(prepared.storageKey());
			ensureRoot();
			if (Files.exists(targetPath, LinkOption.NOFOLLOW_LINKS)) {
				throw new FileAlreadyExistsException("destino de imagem já existe");
			}
			try {
				Files.move(temporaryPath, targetPath, StandardCopyOption.ATOMIC_MOVE);
			} catch (AtomicMoveNotSupportedException exception) {
				/*
				 * O temporário e o destino estão na mesma raiz e não há REPLACE_EXISTING:
				 * o fallback mantém a operação como rename sem sobrescrever outra imagem.
				 * O provider continua responsável por concluir ou falhar a operação; em
				 * qualquer erro o temporário é removido abaixo.
				 */
				Files.move(temporaryPath, targetPath);
			}
		} catch (IOException | RuntimeException exception) {
			deleteAfterFailure(temporaryPath, exception);
			throw exception;
		}
	}

	@Override
	public InputStream read(String storageKey) throws IOException {
		return Files.newInputStream(resolveStorageKey(storageKey), LinkOption.NOFOLLOW_LINKS,
				StandardOpenOption.READ);
	}

	@Override
	public void delete(String storageKey) throws IOException {
		Files.deleteIfExists(resolveStorageKey(storageKey));
	}

	@Override
	public void discard(PreparedImage prepared) throws IOException {
		Objects.requireNonNull(prepared, "prepared");
		validateStorageKey(prepared.storageKey());
		Files.deleteIfExists(resolveTemporary(prepared.temporaryKey()));
	}

	private Path resolveStorageKey(String storageKey) {
		return resolveWithinRoot(validateStorageKey(storageKey));
	}

	private Path resolveTemporary(String temporaryKey) {
		Objects.requireNonNull(temporaryKey, "temporaryKey");
		if (!TEMPORARY_KEY.matcher(temporaryKey).matches()) {
			throw new IllegalArgumentException("temporaryKey inválida");
		}
		return resolveWithinRoot(temporaryKey);
	}

	private Path resolveWithinRoot(String key) {
		if (Files.isSymbolicLink(root)) {
			throw new IllegalArgumentException("raiz de armazenamento inválida");
		}
		Path resolved = root.resolve(key).normalize();
		if (!resolved.startsWith(root)) {
			throw new IllegalArgumentException("chave fora da raiz de armazenamento");
		}
		if (Files.isSymbolicLink(resolved)) {
			throw new IllegalArgumentException("entrada simbólica não permitida");
		}
		return resolved;
	}

	private String validateStorageKey(String storageKey) {
		Objects.requireNonNull(storageKey, "storageKey");
		if (!STORAGE_KEY.matcher(storageKey).matches()) {
			throw new IllegalArgumentException("storageKey inválida");
		}
		return storageKey;
	}

	private void ensureRoot() throws IOException {
		Files.createDirectories(root);
		if (Files.isSymbolicLink(root)) {
			throw new IOException("raiz de armazenamento inválida");
		}
	}

	private static void forceFile(Path path) throws IOException {
		try (FileChannel channel = FileChannel.open(path, StandardOpenOption.WRITE)) {
			try {
				channel.force(true);
			} catch (UnsupportedOperationException ignored) {
				// Alguns providers não suportam fsync; a escrita já foi concluída.
			}
		}
	}

	private static void deleteAfterFailure(Path path, Throwable failure) {
		if (path == null) {
			return;
		}
		try {
			Files.deleteIfExists(path);
		} catch (IOException cleanupFailure) {
			failure.addSuppressed(cleanupFailure);
		}
	}
}
