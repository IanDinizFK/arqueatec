package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.ImageStorageProperties;
import br.com.arqueatec.backend.exception.ImageCorruptedException;
import br.com.arqueatec.backend.exception.ImageDimensionsExceededException;
import br.com.arqueatec.backend.exception.ImageTooLargeException;
import br.com.arqueatec.backend.exception.ImageTypeUnsupportedException;
import org.springframework.stereotype.Component;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Iterator;
import java.util.Locale;
import java.util.Objects;

/** Valida conteúdo real de imagens, sem confiar no MIME ou no nome enviados pelo cliente. */
@Component
public class ImageContentValidator {
	private static final byte[] PNG_SIGNATURE = {
			(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A
	};
	private static final byte[] PNG_IEND = {0, 0, 0, 0, 'I', 'E', 'N', 'D', (byte) 0xAE, 0x42, 0x60, (byte) 0x82};
	private static final byte[] JPEG_SIGNATURE = {(byte) 0xFF, (byte) 0xD8};
	private static final byte[] JPEG_END = {(byte) 0xFF, (byte) 0xD9};
	private static final byte[] WEBP_RIFF = {'R', 'I', 'F', 'F'};
	private static final byte[] WEBP_MARKER = {'W', 'E', 'B', 'P'};

	private final long maxBytes;
	private final int maxWidth;
	private final int maxHeight;

	public ImageContentValidator(ImageStorageProperties properties) {
		ImageStorageProperties safeProperties = Objects.requireNonNull(properties, "properties");
		this.maxBytes = safeProperties.maxFileSize().toBytes();
		this.maxWidth = safeProperties.maxWidth();
		this.maxHeight = safeProperties.maxHeight();
	}

	/**
	 * Valida e materializa o conteúdo limitado para que o service possa armazená-lo depois.
	 *
	 * @param content stream dos bytes recebidos
	 * @return bytes defensivos e metadados detectados do conteúdo
	 * @throws IOException quando o stream não puder ser lido
	 */
	public ValidatedImage validate(InputStream content) throws IOException {
		Objects.requireNonNull(content, "content");
		ReadResult readResult = readLimited(content);
		String contentType = detectContentType(readResult.bytes());
		BufferedImage decoded = inspect(readResult.bytes(), contentType);
		// Armazena-se apenas a versão recodificada: sem metadados (GPS/EXIF) nem conteúdo embutido.
		ImagemSanitizer.Saneada saneada = ImagemSanitizer.sanear(readResult.bytes(), contentType, decoded, maxBytes);
		byte[] bytes = saneada.bytes();
		return new ValidatedImage(bytes, saneada.contentType(), extensionFor(saneada.contentType()), bytes.length,
				saneada.largura(), saneada.altura(), sha256Hex(bytes));
	}

	private ReadResult readLimited(InputStream content) throws IOException {
		ByteArrayOutputStream bytes = new ByteArrayOutputStream((int) Math.min(maxBytes, 8192));
		MessageDigest digest = sha256();
		byte[] buffer = new byte[8192];
		long total = 0;

		while (total <= maxBytes) {
			int requested = (int) Math.min(buffer.length, maxBytes + 1 - total);
			int read = content.read(buffer, 0, requested);
			if (read == -1) {
				break;
			}
			if (read == 0) {
				int single = content.read();
				if (single == -1) {
					break;
				}
				buffer[0] = (byte) single;
				read = 1;
			}
			total += read;
			if (total > maxBytes) {
				throw new ImageTooLargeException();
			}
			bytes.write(buffer, 0, read);
			digest.update(buffer, 0, read);
		}
		return new ReadResult(bytes.toByteArray(), HexFormat.of().formatHex(digest.digest()));
	}

	private BufferedImage inspect(byte[] bytes, String expectedContentType) {
		validateContainer(bytes, expectedContentType);
		try (ImageInputStream imageInput = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
			if (imageInput == null) {
				throw new ImageCorruptedException();
			}
			Iterator<ImageReader> readers = ImageIO.getImageReaders(imageInput);
			if (!readers.hasNext()) {
				throw new ImageCorruptedException();
			}
			ImageReader reader = readers.next();
			try {
				reader.setInput(imageInput, true, true);
				String readerContentType = contentTypeForReader(reader.getFormatName());
				if (!expectedContentType.equals(readerContentType)) {
					throw new ImageCorruptedException();
				}
				int width = reader.getWidth(0);
				int height = reader.getHeight(0);
				validateDimensions(width, height);

				BufferedImage decoded = reader.read(0);
				if (decoded == null || decoded.getWidth() != width || decoded.getHeight() != height) {
					throw new ImageCorruptedException();
				}
				return decoded;
			} finally {
				reader.dispose();
			}
		} catch (ImageDimensionsExceededException | ImageCorruptedException exception) {
			throw exception;
		} catch (IOException | RuntimeException exception) {
			throw new ImageCorruptedException(exception);
		}
	}

	private void validateDimensions(int width, int height) {
		if (width < 1 || height < 1) {
			throw new ImageCorruptedException();
		}
		if (width > maxWidth || height > maxHeight) {
			throw new ImageDimensionsExceededException();
		}
	}

	private static String detectContentType(byte[] bytes) {
		if (bytes.length == 0) {
			throw new ImageCorruptedException();
		}
		if (startsWith(bytes, JPEG_SIGNATURE)) {
			return "image/jpeg";
		}
		if (startsWith(bytes, PNG_SIGNATURE)) {
			return "image/png";
		}
		if (bytes.length >= 12 && startsWith(bytes, WEBP_RIFF) && startsWith(bytes, WEBP_MARKER, 8)) {
			return "image/webp";
		}
		throw new ImageTypeUnsupportedException();
	}

	private static void validateContainer(byte[] bytes, String contentType) {
		switch (contentType) {
			case "image/jpeg" -> {
				if (!endsWith(bytes, JPEG_END)) {
					throw new ImageCorruptedException();
				}
			}
			case "image/png" -> {
				if (!endsWith(bytes, PNG_IEND)) {
					throw new ImageCorruptedException();
				}
			}
			case "image/webp" -> {
				if (bytes.length < 12 || littleEndianInt(bytes, 4) + 8L != bytes.length) {
					throw new ImageCorruptedException();
				}
			}
			default -> throw new ImageTypeUnsupportedException();
		}
	}

	private static boolean endsWith(byte[] value, byte[] suffix) {
		return value.length >= suffix.length && startsWith(value, suffix, value.length - suffix.length);
	}

	private static long littleEndianInt(byte[] value, int offset) {
		return (value[offset] & 0xFFL)
				| ((value[offset + 1] & 0xFFL) << 8)
				| ((value[offset + 2] & 0xFFL) << 16)
				| ((value[offset + 3] & 0xFFL) << 24);
	}

	private static boolean startsWith(byte[] value, byte[] prefix) {
		return startsWith(value, prefix, 0);
	}

	private static boolean startsWith(byte[] value, byte[] prefix, int offset) {
		if (offset < 0 || value.length - offset < prefix.length) {
			return false;
		}
		for (int index = 0; index < prefix.length; index++) {
			if (value[offset + index] != prefix[index]) {
				return false;
			}
		}
		return true;
	}

	private static String contentTypeForReader(String formatName) {
		if (formatName == null) {
			return null;
		}
		return switch (formatName.toLowerCase(Locale.ROOT)) {
			case "jpeg", "jpg" -> "image/jpeg";
			case "png" -> "image/png";
			case "webp" -> "image/webp";
			default -> null;
		};
	}

	private static String extensionFor(String contentType) {
		return switch (contentType) {
			case "image/jpeg" -> "jpg";
			case "image/png" -> "png";
			case "image/webp" -> "webp";
			default -> throw new IllegalArgumentException("contentType de imagem inválido");
		};
	}

	private static String sha256Hex(byte[] bytes) {
		MessageDigest digest = sha256();
		return HexFormat.of().formatHex(digest.digest(bytes));
	}

	private static MessageDigest sha256() {
		try {
			return MessageDigest.getInstance("SHA-256");
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException("SHA-256 não disponível na JVM", exception);
		}
	}

	/** Resultado imutável da validação; o conteúdo pode ser reaberto pelo service para persistência. */
	public record ValidatedImage(byte[] bytes, String contentType, String extension, long sizeBytes,
			int width, int height, String sha256) {
		public ValidatedImage {
			Objects.requireNonNull(bytes, "bytes");
			Objects.requireNonNull(contentType, "contentType");
			Objects.requireNonNull(extension, "extension");
			Objects.requireNonNull(sha256, "sha256");
			if (sizeBytes != bytes.length) {
				throw new IllegalArgumentException("sizeBytes inconsistente");
			}
			bytes = bytes.clone();
		}

		@Override
		public byte[] bytes() {
			return bytes.clone();
		}

		public String detectedContentType() {
			return contentType;
		}

		public InputStream openStream() {
			return new ByteArrayInputStream(bytes);
		}
	}

	private record ReadResult(byte[] bytes, String sha256) {
	}

}
