package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.ImageStorageProperties;
import br.com.arqueatec.backend.exception.ImageCorruptedException;
import br.com.arqueatec.backend.exception.ImageDimensionsExceededException;
import br.com.arqueatec.backend.exception.ImageTooLargeException;
import br.com.arqueatec.backend.exception.ImageTypeUnsupportedException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.util.unit.DataSize;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Base64;
import java.util.zip.CRC32;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ImageContentValidatorTest {
	private static final String WEBP_1X1_BASE64 =
			"UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA";

	private ImageContentValidator validator;

	@BeforeEach
	void setUp() {
		ImageStorageProperties properties = new ImageStorageProperties(
				Path.of(System.getProperty("java.io.tmpdir"), "arqueatec-validator-test").toAbsolutePath(),
				DataSize.ofMegabytes(5), 4096, 4096);
		validator = new ImageContentValidator(properties);
	}

	@Test
	void deveDetectarJpegPngEWebpComMetadadosEHash() throws IOException {
		ImageContentValidator.ValidatedImage jpeg = validator.validate(new ByteArrayInputStream(encode("JPEG", 2, 3)));
		ImageContentValidator.ValidatedImage png = validator.validate(new ByteArrayInputStream(encode("PNG", 4, 5)));
		ImageContentValidator.ValidatedImage webp = validator.validate(new ByteArrayInputStream(
				Base64.getDecoder().decode(WEBP_1X1_BASE64)));

		assertThat(jpeg.contentType()).isEqualTo("image/jpeg");
		assertThat(jpeg.extension()).isEqualTo("jpg");
		assertThat(jpeg.width()).isEqualTo(2);
		assertThat(jpeg.height()).isEqualTo(3);
		assertThat(jpeg.sha256()).hasSize(64).matches("[0-9a-f]{64}");
		assertThat(png.contentType()).isEqualTo("image/png");
		assertThat(png.width()).isEqualTo(4);
		assertThat(png.height()).isEqualTo(5);
		// WebP é recodificado (o JDK não tem codificador WebP): PNG com transparência, JPEG sem.
		assertThat(webp.contentType()).isIn("image/png", "image/jpeg");
		assertThat(webp.width()).isEqualTo(1);
		assertThat(webp.height()).isEqualTo(1);
	}

	@Test
	void deveRejeitarConteudoSemFormatoReconhecido() {
		assertThatThrownBy(() -> validator.validate(new ByteArrayInputStream(new byte[] {1, 2, 3})))
				.isInstanceOf(ImageTypeUnsupportedException.class)
				.hasMessage("O formato da imagem não é suportado.");
	}

	@Test
	void deveRejeitarArquivoVazioComoCorrompido() {
		assertThatThrownBy(() -> validator.validate(new ByteArrayInputStream(new byte[0])))
				.isInstanceOf(ImageCorruptedException.class)
				.hasMessage("O arquivo de imagem está corrompido ou é inválido.");
	}

	@Test
	void deveDetectarTipoPeloConteudoIgnorandoNomeEMimeDoCliente() throws IOException {
		MockMultipartFile arquivo = new MockMultipartFile("arquivo", "imagem.png", "image/png",
				encode("JPEG", 2, 2));

		try (InputStream input = arquivo.getInputStream()) {
			ImageContentValidator.ValidatedImage imagem = validator.validate(input);
			assertThat(imagem.contentType()).isEqualTo("image/jpeg");
			assertThat(imagem.extension()).isEqualTo("jpg");
		}
	}

	@Test
	void deveRejeitarArquivoTruncado() throws IOException {
		byte[] png = encode("PNG", 2, 2);
		byte[] truncated = Arrays.copyOf(png, png.length - 2);

		assertThatThrownBy(() -> validator.validate(new ByteArrayInputStream(truncated)))
				.isInstanceOf(ImageCorruptedException.class)
				.hasMessage("O arquivo de imagem está corrompido ou é inválido.");
	}

	@Test
	void deveRejeitarArquivoAcimaDeCincoMebibytesAntesDaDecodificacao() {
		byte[] oversized = new byte[5 * 1024 * 1024 + 1];

		assertThatThrownBy(() -> validator.validate(new ByteArrayInputStream(oversized)))
				.isInstanceOf(ImageTooLargeException.class)
				.hasMessage("A imagem excede o limite permitido.");
	}

	@Test
	void deveAceitarLimiteExatoERejeitarByteSentinelaAcima() throws IOException {
		int limite = 5 * 1024 * 1024;
		byte[] exato = pngExato(limite);

		assertThat(exato).hasSize(limite);
		// Aceito no limite exato; o arquivo armazenado é a versão recodificada (sem o chunk de enchimento).
		assertThat(validator.validate(new ByteArrayInputStream(exato)).sizeBytes()).isLessThan(limite);

		byte[] acima = Arrays.copyOf(exato, limite + 1);
		assertThatThrownBy(() -> validator.validate(new ByteArrayInputStream(acima)))
				.isInstanceOf(ImageTooLargeException.class);
	}

	@Test
	void deveRejeitarDimensaoAcimaDoLimiteAntesDaLeituraIntegral() throws IOException {
		byte[] oversizedDimension = encode("PNG", 4097, 1);

		assertThatThrownBy(() -> validator.validate(new ByteArrayInputStream(oversizedDimension)))
				.isInstanceOf(ImageDimensionsExceededException.class)
				.hasMessage("As dimensões da imagem excedem o limite permitido.");
	}

	@Test
	void deveAceitarDimensao4096ERejeitar4097() throws IOException {
		ImageContentValidator.ValidatedImage limite = validator.validate(
				new ByteArrayInputStream(encode("PNG", 4096, 1)));
		assertThat(limite.width()).isEqualTo(4096);

		byte[] acima = encode("PNG", 4097, 1);
		assertThatThrownBy(() -> validator.validate(new ByteArrayInputStream(acima)))
				.isInstanceOf(ImageDimensionsExceededException.class);
	}

	@Test
	void deveRejeitarReaderInconsistenteComMagicBytes() throws IOException {
		byte[] jpeg = encode("JPEG", 2, 2);
		byte[] fakePng = jpeg.clone();
		byte[] pngSignature = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
		System.arraycopy(pngSignature, 0, fakePng, 0, pngSignature.length);

		assertThatThrownBy(() -> validator.validate(new ByteArrayInputStream(fakePng)))
				.isInstanceOf(ImageCorruptedException.class);
	}

	@Test
	void deveManterCopiaDefensivaDosBytesValidados() throws IOException {
		byte[] original = encode("PNG", 2, 2);
		ImageContentValidator.ValidatedImage imagem = validator.validate(
				new ByteArrayInputStream(original));

		byte[] primeira = imagem.bytes();
		byte[] copia = imagem.bytes();
		copia[0] = 0;
		assertThat(imagem.bytes()).containsExactly(primeira);
		assertThat(original).isNotEmpty();
	}

	private static byte[] encode(String format, int width, int height) throws IOException {
		BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
		ByteArrayOutputStream output = new ByteArrayOutputStream();
		assertThat(ImageIO.write(image, format, output)).isTrue();
		return output.toByteArray();
	}

	private static byte[] pngExato(int targetSize) throws IOException {
		byte[] original = encode("PNG", 1, 1);
		int chunkSize = targetSize - original.length;
		if (chunkSize < 12) {
			throw new IllegalArgumentException("tamanho insuficiente para padding PNG");
		}

		int dataSize = chunkSize - 12;
		byte[] type = {'z', 'z', 'Z', 'z'};
		byte[] data = new byte[dataSize];
		ByteArrayOutputStream output = new ByteArrayOutputStream(targetSize);
		output.write(original, 0, original.length - 12);
		writeInt(output, dataSize);
		output.write(type);
		output.write(data);
		CRC32 crc = new CRC32();
		crc.update(type);
		crc.update(data);
		writeInt(output, (int) crc.getValue());
		output.write(original, original.length - 12, 12);
		return output.toByteArray();
	}

	private static void writeInt(ByteArrayOutputStream output, int value) {
		output.write((value >>> 24) & 0xFF);
		output.write((value >>> 16) & 0xFF);
		output.write((value >>> 8) & 0xFF);
		output.write(value & 0xFF);
	}
}
