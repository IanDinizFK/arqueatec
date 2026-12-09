package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.exception.ImageCorruptedException;
import br.com.arqueatec.backend.exception.ImageTooLargeException;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Objects;

/**
 * Recodifica imagens enviadas a partir dos pixels decodificados.
 *
 * <p>Nada do arquivo original chega ao disco: metadados EXIF/XMP/IPTC (incluindo GPS de fotos de
 * campo — dado pessoal), perfis, comentários, chunks auxiliares e qualquer conteúdo embutido ou
 * anexado (arquivos poliglotas) são descartados. A orientação EXIF é aplicada antes, para que fotos
 * de celular não fiquem giradas. WebP (sem codificador no JDK) vira PNG quando tem transparência e
 * JPEG caso contrário.</p>
 */
final class ImagemSanitizer {

	static final float QUALIDADE_JPEG = 0.9f;
	private static final int FATOR_TAMANHO_MAXIMO = 3;

	private ImagemSanitizer() {
	}

	/** Imagem limpa pronta para armazenamento. */
	record Saneada(byte[] bytes, String contentType, int largura, int altura) {
		Saneada {
			Objects.requireNonNull(bytes, "bytes");
			Objects.requireNonNull(contentType, "contentType");
		}
	}

	/**
	 * @param original     bytes recebidos (apenas para ler a orientação EXIF de JPEG)
	 * @param contentType  tipo detectado pelo conteúdo
	 * @param decodificada pixels já validados
	 * @param maxBytes     limite de upload; o resultado pode ter até 3× (PNG gerado a partir de WebP)
	 */
	static Saneada sanear(byte[] original, String contentType, BufferedImage decodificada, long maxBytes) {
		Objects.requireNonNull(decodificada, "decodificada");
		int orientacao = "image/jpeg".equals(contentType) ? orientacaoExif(original) : 1;
		BufferedImage orientada = aplicarOrientacao(decodificada, orientacao);
		boolean transparencia = orientada.getColorModel().hasAlpha();
		String destino = switch (contentType) {
			case "image/jpeg" -> "image/jpeg";
			case "image/png" -> "image/png";
			case "image/webp" -> transparencia ? "image/png" : "image/jpeg";
			default -> throw new ImageCorruptedException();
		};
		byte[] bytes;
		try {
			bytes = "image/jpeg".equals(destino) ? codificarJpeg(orientada) : codificarPng(orientada);
		} catch (IOException | RuntimeException exception) {
			throw new ImageCorruptedException(exception);
		}
		if (bytes.length == 0) {
			throw new ImageCorruptedException();
		}
		if (bytes.length > maxBytes * FATOR_TAMANHO_MAXIMO) {
			throw new ImageTooLargeException();
		}
		return new Saneada(bytes, destino, orientada.getWidth(), orientada.getHeight());
	}

	private static byte[] codificarJpeg(BufferedImage imagem) throws IOException {
		BufferedImage rgb = new BufferedImage(imagem.getWidth(), imagem.getHeight(), BufferedImage.TYPE_INT_RGB);
		Graphics2D grafico = rgb.createGraphics();
		try {
			// Transparência (WebP) vira fundo branco, como o site exibe.
			grafico.setColor(Color.WHITE);
			grafico.fillRect(0, 0, rgb.getWidth(), rgb.getHeight());
			grafico.drawImage(imagem, 0, 0, null);
		} finally {
			grafico.dispose();
		}
		Iterator<ImageWriter> escritores = ImageIO.getImageWritersByFormatName("jpeg");
		if (!escritores.hasNext()) {
			throw new IOException("codificador JPEG indisponível");
		}
		ImageWriter escritor = escritores.next();
		ByteArrayOutputStream saida = new ByteArrayOutputStream();
		try (ImageOutputStream stream = ImageIO.createImageOutputStream(saida)) {
			escritor.setOutput(stream);
			ImageWriteParam parametros = escritor.getDefaultWriteParam();
			parametros.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
			parametros.setCompressionQuality(QUALIDADE_JPEG);
			// Metadados nulos: nenhum segmento APPn do original é copiado.
			escritor.write(null, new IIOImage(rgb, null, null), parametros);
		} finally {
			escritor.dispose();
		}
		return saida.toByteArray();
	}

	private static byte[] codificarPng(BufferedImage imagem) throws IOException {
		ByteArrayOutputStream saida = new ByteArrayOutputStream();
		if (!ImageIO.write(imagem, "png", saida)) {
			throw new IOException("codificador PNG indisponível");
		}
		return saida.toByteArray();
	}

	/**
	 * Lê a tag 0x0112 (Orientation) do IFD0 do segmento APP1/Exif. Retorna 1 quando ausente ou inválida.
	 * Leitura defensiva: todo acesso é limitado ao tamanho do segmento.
	 */
	static int orientacaoExif(byte[] jpeg) {
		if (jpeg == null || jpeg.length < 4) {
			return 1;
		}
		int i = 2;
		while (i + 4 <= jpeg.length) {
			if ((jpeg[i] & 0xFF) != 0xFF) {
				return 1;
			}
			int marcador = jpeg[i + 1] & 0xFF;
			if (marcador == 0xDA || marcador == 0xD9) {
				return 1;
			}
			int tamanho = ((jpeg[i + 2] & 0xFF) << 8) | (jpeg[i + 3] & 0xFF);
			if (tamanho < 2 || i + 2 + tamanho > jpeg.length) {
				return 1;
			}
			int inicio = i + 4;
			int fim = i + 2 + tamanho;
			if (marcador == 0xE1 && fim - inicio >= 14 && jpeg[inicio] == 'E' && jpeg[inicio + 1] == 'x'
					&& jpeg[inicio + 2] == 'i' && jpeg[inicio + 3] == 'f' && jpeg[inicio + 4] == 0
					&& jpeg[inicio + 5] == 0) {
				return orientacaoTiff(jpeg, inicio + 6, fim);
			}
			i = fim;
		}
		return 1;
	}

	private static int orientacaoTiff(byte[] dados, int tiff, int fim) {
		if (tiff + 8 > fim) {
			return 1;
		}
		boolean littleEndian;
		if (dados[tiff] == 'I' && dados[tiff + 1] == 'I') {
			littleEndian = true;
		} else if (dados[tiff] == 'M' && dados[tiff + 1] == 'M') {
			littleEndian = false;
		} else {
			return 1;
		}
		long offsetIfd = u32(dados, tiff + 4, littleEndian);
		if (offsetIfd < 8 || tiff + offsetIfd + 2 > fim) {
			return 1;
		}
		int ifd = (int) (tiff + offsetIfd);
		int entradas = u16(dados, ifd, littleEndian);
		for (int n = 0; n < entradas; n++) {
			int entrada = ifd + 2 + n * 12;
			if (entrada + 12 > fim) {
				return 1;
			}
			if (u16(dados, entrada, littleEndian) == 0x0112) {
				int valor = u16(dados, entrada + 8, littleEndian);
				return valor >= 1 && valor <= 8 ? valor : 1;
			}
		}
		return 1;
	}

	private static int u16(byte[] dados, int pos, boolean le) {
		int a = dados[pos] & 0xFF;
		int b = dados[pos + 1] & 0xFF;
		return le ? (b << 8) | a : (a << 8) | b;
	}

	private static long u32(byte[] dados, int pos, boolean le) {
		long resultado = 0;
		for (int k = 0; k < 4; k++) {
			int indice = le ? pos + 3 - k : pos + k;
			resultado = (resultado << 8) | (dados[indice] & 0xFFL);
		}
		return resultado;
	}

	/** Aplica a orientação EXIF (1–8) sobre os pixels; 1 devolve a própria imagem. */
	static BufferedImage aplicarOrientacao(BufferedImage origem, int orientacao) {
		if (orientacao <= 1 || orientacao > 8) {
			return origem;
		}
		int w = origem.getWidth();
		int h = origem.getHeight();
		boolean troca = orientacao >= 5;
		int dw = troca ? h : w;
		int dh = troca ? w : h;
		int tipo = origem.getColorModel().hasAlpha() ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB;
		int[] pixels = origem.getRGB(0, 0, w, h, null, 0, w);
		int[] destino = new int[dw * dh];
		for (int dy = 0; dy < dh; dy++) {
			for (int dx = 0; dx < dw; dx++) {
				int sx;
				int sy;
				switch (orientacao) {
					case 2 -> { sx = w - 1 - dx; sy = dy; }
					case 3 -> { sx = w - 1 - dx; sy = h - 1 - dy; }
					case 4 -> { sx = dx; sy = h - 1 - dy; }
					case 5 -> { sx = dy; sy = dx; }
					case 6 -> { sx = dy; sy = h - 1 - dx; }
					case 7 -> { sx = w - 1 - dy; sy = h - 1 - dx; }
					default -> { sx = w - 1 - dy; sy = dx; }
				}
				destino[dy * dw + dx] = pixels[sy * w + sx];
			}
		}
		BufferedImage resultado = new BufferedImage(dw, dh, tipo);
		resultado.setRGB(0, 0, dw, dh, destino, 0, dw);
		return resultado;
	}
}
