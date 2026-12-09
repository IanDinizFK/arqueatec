package br.com.arqueatec.backend.service.noticia;

import br.com.arqueatec.backend.exception.ConteudoNoticiaInvalidoException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

/** AC-026-001 a 004: lista permitida estrita do documento editorial v1. */
class DocumentoEditorialValidatorTest {

	private static final String IMG_1 = "11111111-1111-4111-8111-111111111111";
	private static final String IMG_2 = "22222222-2222-4222-8222-222222222222";

	private final DocumentoEditorialValidator validator = DocumentoEditorialValidator.semMetricas();

	private static String doc(String... blocos) {
		return "{\"type\":\"doc\",\"content\":[" + String.join(",", blocos) + "]}";
	}

	private static String paragrafo(String inline) {
		return "{\"type\":\"paragraph\",\"content\":[" + inline + "]}";
	}

	private static String texto(String valor) {
		return "{\"type\":\"text\",\"text\":\"" + valor + "\"}";
	}

	private static String figura(String id, String alt, String legenda) {
		return "{\"type\":\"figura\",\"attrs\":{\"imagemPublicId\":\"" + id + "\",\"alt\":\"" + alt + "\""
				+ (legenda == null ? "" : ",\"legenda\":\"" + legenda + "\"") + "}}";
	}

	private List<String> campos(String json) {
		ConteudoNoticiaInvalidoException erro = catchThrowableOfType(ConteudoNoticiaInvalidoException.class,
				() -> validator.validar(json));
		assertThat(erro).as("documento deveria ser rejeitado: %s", json).isNotNull();
		return erro.getCampos().stream().map(ConteudoNoticiaInvalidoException.CampoInvalido::campo).toList();
	}

	@Test
	void deveAceitarTodosOsElementosPermitidosERetornarImagensNaOrdem() {
		String json = doc(
				"{\"type\":\"heading\",\"attrs\":{\"level\":2},\"content\":[" + texto("Subtítulo") + "]}",
				"{\"type\":\"heading\",\"attrs\":{\"level\":3},\"content\":[" + texto("Seção") + "]}",
				paragrafo(texto("Texto ") + ","
						+ "{\"type\":\"text\",\"text\":\"forte\",\"marks\":[{\"type\":\"bold\"},{\"type\":\"italic\"}]},"
						+ "{\"type\":\"hardBreak\"},"
						+ "{\"type\":\"text\",\"text\":\"externo\",\"marks\":[{\"type\":\"link\",\"attrs\":{\"href\":\"https://inpe.br/queimadas\"}}]},"
						+ "{\"type\":\"text\",\"text\":\"interno\",\"marks\":[{\"type\":\"link\",\"attrs\":{\"href\":\"/queimadas\"}}]}"),
				"{\"type\":\"bulletList\",\"content\":[{\"type\":\"listItem\",\"content\":[" + paragrafo(texto("item"))
						+ ",{\"type\":\"orderedList\",\"attrs\":{\"start\":3},\"content\":[{\"type\":\"listItem\",\"content\":["
						+ paragrafo(texto("sub")) + "]}]}]}]}",
				"{\"type\":\"blockquote\",\"content\":[" + paragrafo(texto("citação")) + "]}",
				figura(IMG_2, "Brigadista em campo", "Foto: Arqueatec"),
				figura(IMG_1, "Mapa", null),
				"{\"type\":\"paragraph\"}");

		DocumentoEditorialValidator.ResultadoValidacao resultado = validator.validar(json);

		assertThat(resultado.imagensFiguras()).containsExactly(UUID.fromString(IMG_2), UUID.fromString(IMG_1));
	}

	@Test
	void textoComMarcacaoHtmlEhAceitoComoTextoLiteral() {
		assertThat(validator.validar(doc(paragrafo(texto("<script>alert(1)</script>")))).imagensFiguras()).isEmpty();
	}

	@ParameterizedTest
	@ValueSource(strings = {
			"javascript:alert(1)",
			"JavaScript:alert(1)",
			"data:text/html;base64,PHNjcmlwdD4=",
			"vbscript:msgbox",
			"http://inseguro.example",
			"//evil.example/x",
			"https://user:senha@evil.example",
			"/\\\\evil.example",
			" https://espaco.example",
			"ftp://arquivo.example",
			"https://"
	})
	void deveRejeitarLinksForaDaListaPermitida(String href) {
		String json = doc(paragrafo("{\"type\":\"text\",\"text\":\"x\",\"marks\":[{\"type\":\"link\",\"attrs\":{\"href\":\""
				+ href.replace("\\", "\\\\") + "\"}}]}"));

		assertThat(campos(json)).containsExactly("conteudo.content[0].content[0].marks[0].attrs.href");
	}

	@Test
	void deveRejeitarChavesDuplicadas() {
		String json = doc(paragrafo("{\"type\":\"text\",\"text\":\"x\",\"marks\":[{\"type\":\"link\",\"attrs\":"
				+ "{\"href\":\"javascript:alert(1)\",\"href\":\"https://a.com\"}}]}"));

		assertThat(campos(json)).containsExactly("conteudo");
		assertThat(campos("{\"type\":\"evil\",\"type\":\"doc\",\"content\":[" + paragrafo(texto("a")) + "]}"))
				.containsExactly("conteudo");
	}

	@Test
	void deveRejeitarAtributosExtrasNoLinkComoTargetEEventos() {
		String json = doc(paragrafo("{\"type\":\"text\",\"text\":\"x\",\"marks\":[{\"type\":\"link\",\"attrs\":"
				+ "{\"href\":\"https://ok.example\",\"target\":\"_blank\",\"onclick\":\"alert(1)\"}}]}"));

		assertThat(campos(json)).contains("conteudo.content[0].content[0].marks[0].attrs.target",
				"conteudo.content[0].content[0].marks[0].attrs.onclick");
	}

	@ParameterizedTest
	@ValueSource(strings = {
			"{\"type\":\"script\",\"content\":[]}",
			"{\"type\":\"iframe\",\"attrs\":{\"src\":\"https://evil.example\"}}",
			"{\"type\":\"image\",\"attrs\":{\"src\":\"https://evil.example/x.png\"}}",
			"{\"type\":\"html\",\"text\":\"<img src=x onerror=alert(1)>\"}",
			"{\"type\":\"codeBlock\",\"content\":[]}",
			"{\"type\":\"table\",\"content\":[]}"
	})
	void deveRejeitarNosDesconhecidos(String bloco) {
		assertThat(campos(doc(paragrafo(texto("ok")), bloco))).contains("conteudo.content[1].type");
	}

	@Test
	void deveRejeitarAtributosDeEventoEEstiloEmBlocos() {
		String json = doc("{\"type\":\"paragraph\",\"attrs\":{\"style\":\"x\"},\"onmouseover\":\"alert(1)\",\"content\":["
				+ texto("a") + "]}");

		assertThat(campos(json)).contains("conteudo.content[0].attrs", "conteudo.content[0].onmouseover");
	}

	@Test
	void deveRejeitarMarcasNaoPermitidasERepetidas() {
		String json = doc(paragrafo("{\"type\":\"text\",\"text\":\"x\",\"marks\":[{\"type\":\"bold\"},{\"type\":\"bold\"},"
				+ "{\"type\":\"textStyle\",\"attrs\":{\"color\":\"red\"}}]}"));

		assertThat(campos(json)).contains("conteudo.content[0].content[0].marks[1]",
				"conteudo.content[0].content[0].marks[2].type");
	}

	@ParameterizedTest
	@ValueSource(ints = {1, 4, 6})
	void deveRejeitarNiveisDeSubtituloForaDe2e3(int nivel) {
		String json = doc("{\"type\":\"heading\",\"attrs\":{\"level\":" + nivel + "},\"content\":[" + texto("t") + "]}");

		assertThat(campos(json)).containsExactly("conteudo.content[0].attrs.level");
	}

	@Test
	void figuraExigeAltEImagemValida() {
		assertThat(campos(doc(figura(IMG_1, " ", null)))).contains("conteudo.content[0].attrs.alt");
		assertThat(campos(doc(figura("nao-e-uuid", "alt", null)))).contains("conteudo.content[0].attrs.imagemPublicId");
		assertThat(campos(doc("{\"type\":\"figura\",\"attrs\":{\"imagemPublicId\":\"" + IMG_1
				+ "\",\"alt\":\"a\",\"src\":\"https://evil.example\"}}")))
				.contains("conteudo.content[0].attrs.src");
		assertThat(campos(doc(figura(IMG_1, "a".repeat(301), null)))).contains("conteudo.content[0].attrs.alt");
		assertThat(campos(doc(figura(IMG_1, "alt", "l".repeat(301))))).contains("conteudo.content[0].attrs.legenda");
	}

	@Test
	void deveLimitarDezFiguras() {
		List<String> blocos = new ArrayList<>();
		for (int i = 0; i < 11; i++) {
			blocos.add(figura(IMG_1, "alt " + i, null));
		}

		assertThat(campos(doc(blocos.toArray(String[]::new)))).containsExactly("conteudo.content[10]");
		assertThat(validator.validar(doc(blocos.subList(0, 10).toArray(String[]::new))).imagensFiguras()).hasSize(10);
	}

	@Test
	void deveLimitarProfundidade() {
		String item = paragrafo(texto("folha"));
		for (int i = 0; i < 4; i++) {
			item = "{\"type\":\"bulletList\",\"content\":[{\"type\":\"listItem\",\"content\":[" + paragrafo(texto("n"))
					+ "," + item + "]}]}";
		}
		String json = doc(item);

		assertThat(campos(json)).anyMatch(campo -> campo.startsWith("conteudo.content[0]"));
	}

	@Test
	void deveRejeitarDocumentoMaiorQue200KB() {
		String grande = "a".repeat(9_000);
		List<String> blocos = new ArrayList<>();
		for (int i = 0; i < 25; i++) {
			blocos.add(paragrafo(texto(grande)));
		}

		assertThat(campos(doc(blocos.toArray(String[]::new)))).containsExactly("conteudo");
	}

	@Test
	void deveRejeitarTrechoDeTextoMaiorQue10000() {
		assertThat(campos(doc(paragrafo(texto("a".repeat(10_001))))))
				.containsExactly("conteudo.content[0].content[0].text");
	}

	@Test
	void deveRejeitarCaracteresDeControleNoTexto() {
		assertThat(campos(doc(paragrafo(texto("a\\u0000b"))))).containsExactly("conteudo.content[0].content[0].text");
	}

	@ParameterizedTest
	@ValueSource(strings = {
			"",
			"   ",
			"não é json",
			"[]",
			"{\"type\":\"doc\"}",
			"{\"type\":\"doc\",\"content\":[]}",
			"{\"type\":\"paragraph\",\"content\":[]}",
			"{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\"}]}",
			"{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"   \"}]}]}"
	})
	void deveRejeitarDocumentosVaziosOuMalFormados(String json) {
		assertThatThrownBy(() -> validator.validar(json)).isInstanceOf(ConteudoNoticiaInvalidoException.class);
	}

	@Test
	void listaDeveComecarComParagrafoEAceitarSomenteItens() {
		assertThat(campos(doc("{\"type\":\"bulletList\",\"content\":[" + paragrafo(texto("x")) + "]}")))
				.contains("conteudo.content[0].content[0].type");
		assertThat(campos(doc("{\"type\":\"bulletList\",\"content\":[{\"type\":\"listItem\",\"content\":["
				+ figura(IMG_1, "a", null) + "]}]}")))
				.contains("conteudo.content[0].content[0].content[0].type");
	}

	@Test
	void naoDeveRefletirChavesArbitrariasNoCaminhoDoErro() {
		String json = doc("{\"type\":\"paragraph\",\"<img src=x>\":1,\"content\":[" + texto("a") + "]}");

		assertThat(campos(json)).containsExactly("conteudo.content[0].?");
	}

	@Test
	void deveLimitarQuantidadeDeErrosReportados() {
		List<String> blocos = new ArrayList<>();
		for (int i = 0; i < 40; i++) {
			blocos.add("{\"type\":\"iframe\"}");
		}

		assertThat(campos(doc(blocos.toArray(String[]::new)))).hasSize(20);
	}

	@Test
	void deveValidarDocumentoGrandeEmTempoCurto() {
		List<String> blocos = new ArrayList<>();
		for (int i = 0; i < 400; i++) {
			blocos.add(paragrafo(texto("Parágrafo de reportagem de campo número " + i + " ".repeat(300))));
		}
		String json = doc(blocos.toArray(String[]::new));
		validator.validar(json);

		long inicio = System.nanoTime();
		for (int i = 0; i < 20; i++) {
			validator.validar(json);
		}
		long mediaMs = (System.nanoTime() - inicio) / 20 / 1_000_000;

		assertThat(mediaMs).isLessThan(50);
	}
}
