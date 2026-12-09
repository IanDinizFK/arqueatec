package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.ImageStorageProperties;
import org.junit.jupiter.api.Test;
import org.springframework.util.unit.DataSize;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.zip.CRC32;

import static org.assertj.core.api.Assertions.assertThat;

/** Imagens armazenadas não carregam metadados nem conteúdo embutido do arquivo enviado. */
class ImagemSanitizerTest {

	private final ImageContentValidator validator = new ImageContentValidator(new ImageStorageProperties(
			Path.of(System.getProperty("java.io.tmpdir"), "arqueatec-sanitizer-test").toAbsolutePath(),
			DataSize.ofMegabytes(5), 4096, 4096));

	@Test
	void removeExifComGpsEAplicaOrientacao() throws IOException {
		byte[] jpeg = encode("jpeg", 2, 3);
		byte[] comExif = inserirSegmento(jpeg, 0xE1, exifOrientacao(6, "GPS-SEGREDO-LAT-LON"));

		ImageContentValidator.ValidatedImage resultado = validator.validate(new ByteArrayInputStream(comExif));

		String bytes = new String(resultado.bytes(), StandardCharsets.ISO_8859_1);
		assertThat(bytes).doesNotContain("GPS-SEGREDO").doesNotContain("Exif");
		// Orientação 6 (90° horário): 2×3 passa a 3×2.
		assertThat(resultado.width()).isEqualTo(3);
		assertThat(resultado.height()).isEqualTo(2);
		assertThat(resultado.contentType()).isEqualTo("image/jpeg");
	}

	@Test
	void removeComentarioJpegComConteudoEmbutido() throws IOException {
		byte[] jpeg = encode("jpeg", 4, 4);
		byte[] poliglota = inserirSegmento(jpeg, 0xFE,
				"<script>alert(1)</script><?php system($_GET[c]); ?>".getBytes(StandardCharsets.US_ASCII));

		byte[] armazenado = validator.validate(new ByteArrayInputStream(poliglota)).bytes();

		String texto = new String(armazenado, StandardCharsets.ISO_8859_1);
		assertThat(texto).doesNotContain("<script>").doesNotContain("<?php");
	}

	@Test
	void removeChunksDeTextoDoPng() throws IOException {
		byte[] png = encode("png", 3, 3);
		byte[] comTexto = inserirChunkPng(png, "tEXt", "Comment\0segredo-interno".getBytes(StandardCharsets.ISO_8859_1));

		byte[] armazenado = validator.validate(new ByteArrayInputStream(comTexto)).bytes();

		assertThat(new String(armazenado, StandardCharsets.ISO_8859_1)).doesNotContain("segredo-interno").doesNotContain("tEXt");
	}

	@Test
	void orientacoesMapeiamPixelsCorretamente() {
		BufferedImage origem = new BufferedImage(2, 1, BufferedImage.TYPE_INT_RGB);
		origem.setRGB(0, 0, 0xFF0000);
		origem.setRGB(1, 0, 0x00FF00);

		BufferedImage girada = ImagemSanitizer.aplicarOrientacao(origem, 6);
		assertThat(girada.getWidth()).isEqualTo(1);
		assertThat(girada.getHeight()).isEqualTo(2);
		assertThat(girada.getRGB(0, 0) & 0xFFFFFF).isEqualTo(0xFF0000);
		assertThat(girada.getRGB(0, 1) & 0xFFFFFF).isEqualTo(0x00FF00);

		BufferedImage espelhada = ImagemSanitizer.aplicarOrientacao(origem, 2);
		assertThat(espelhada.getRGB(0, 0) & 0xFFFFFF).isEqualTo(0x00FF00);
		assertThat(ImagemSanitizer.aplicarOrientacao(origem, 1)).isSameAs(origem);
	}

	@Test
	void leituraExifTolerantes() {
		assertThat(ImagemSanitizer.orientacaoExif(null)).isEqualTo(1);
		assertThat(ImagemSanitizer.orientacaoExif(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE1, 0x7F, 0x7F}))
				.isEqualTo(1);
	}

	private static byte[] encode(String formato, int w, int h) throws IOException {
		BufferedImage imagem = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
		ByteArrayOutputStream saida = new ByteArrayOutputStream();
		assertThat(ImageIO.write(imagem, formato, saida)).isTrue();
		return saida.toByteArray();
	}

	/** Insere um segmento APPn/COM logo após o SOI. */
	private static byte[] inserirSegmento(byte[] jpeg, int marcador, byte[] carga) {
		ByteArrayOutputStream saida = new ByteArrayOutputStream();
		saida.write(jpeg, 0, 2);
		saida.write(0xFF);
		saida.write(marcador);
		int tamanho = carga.length + 2;
		saida.write((tamanho >>> 8) & 0xFF);
		saida.write(tamanho & 0xFF);
		saida.writeBytes(carga);
		saida.write(jpeg, 2, jpeg.length - 2);
		return saida.toByteArray();
	}

	/** APP1 Exif big-endian com IFD0 contendo Orientation e um texto qualquer anexado. */
	private static byte[] exifOrientacao(int orientacao, String texto) {
		ByteArrayOutputStream saida = new ByteArrayOutputStream();
		saida.writeBytes(new byte[] {'E', 'x', 'i', 'f', 0, 0});
		saida.writeBytes(new byte[] {'M', 'M', 0, 42, 0, 0, 0, 8});
		saida.writeBytes(new byte[] {0, 1});
		saida.writeBytes(new byte[] {0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, (byte) orientacao, 0, 0});
		saida.writeBytes(new byte[] {0, 0, 0, 0});
		saida.writeBytes(texto.getBytes(StandardCharsets.US_ASCII));
		return saida.toByteArray();
	}

	/** Insere um chunk antes do IEND, com CRC válido. */
	private static byte[] inserirChunkPng(byte[] png, String tipo, byte[] dados) {
		int iend = png.length - 12;
		ByteArrayOutputStream saida = new ByteArrayOutputStream();
		saida.write(png, 0, iend);
		saida.writeBytes(new byte[] {(byte) (dados.length >>> 24), (byte) (dados.length >>> 16),
				(byte) (dados.length >>> 8), (byte) dados.length});
		byte[] tipoBytes = tipo.getBytes(StandardCharsets.US_ASCII);
		saida.writeBytes(tipoBytes);
		saida.writeBytes(dados);
		CRC32 crc = new CRC32();
		crc.update(tipoBytes);
		crc.update(dados);
		long valor = crc.getValue();
		saida.writeBytes(new byte[] {(byte) (valor >>> 24), (byte) (valor >>> 16), (byte) (valor >>> 8), (byte) valor});
		saida.write(png, iend, 12);
		return saida.toByteArray();
	}
}
