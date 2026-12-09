package br.com.arqueatec.backend.service.noticia;

import br.com.arqueatec.backend.exception.ConteudoNoticiaInvalidoException;
import br.com.arqueatec.backend.exception.ConteudoNoticiaInvalidoException.CampoInvalido;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Metrics;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.core.StreamReadConstraints;
import tools.jackson.core.StreamReadFeature;
import tools.jackson.core.json.JsonFactory;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.URISyntaxException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Valida o "documento editorial v1" (spec 026, plano §4) por lista permitida estrita.
 *
 * <p>O documento é um subconjunto JSON do esquema ProseMirror/Tiptap. Qualquer tipo de nó,
 * chave, atributo ou esquema de URL fora da tabela é rejeitado com o caminho do erro — nada é
 * sanitizado silenciosamente (AC-026-002). O conteúdo nunca é registrado em log.</p>
 */
@Component
public class DocumentoEditorialValidator {

	public static final int MAX_BYTES = 200_000;
	public static final int MAX_PROFUNDIDADE = 8;
	public static final int MAX_FIGURAS = 10;
	public static final int MAX_TEXTO = 10_000;
	public static final int MAX_ALT = 300;
	public static final int MAX_LEGENDA = 300;
	public static final int MAX_HREF = 500;
	private static final int MAX_ERROS = 20;

	private static final Set<String> BLOCOS = Set.of("paragraph", "heading", "bulletList", "orderedList",
			"blockquote", "figura");
	private static final Set<String> INLINE = Set.of("text", "hardBreak");
	private static final Set<String> MARCAS_SIMPLES = Set.of("bold", "italic");

	/** Resultado de um documento válido: imagens das figuras na ordem em que aparecem. */
	public record ResultadoValidacao(List<UUID> imagensFiguras) {
		public ResultadoValidacao {
			imagensFiguras = List.copyOf(imagensFiguras);
		}
	}

	private final ObjectMapper mapper;
	private final MeterRegistry meterRegistry;

	public DocumentoEditorialValidator(ObjectProvider<MeterRegistry> meterRegistry) {
		this.meterRegistry = meterRegistry.getIfAvailable(() -> Metrics.globalRegistry);
		JsonFactory factory = JsonFactory.builder()
				.streamReadConstraints(StreamReadConstraints.builder()
						.maxNestingDepth(64)
						.maxStringLength(MAX_BYTES)
						.build())
				// Chaves duplicadas são recusadas: evita divergência entre parsers (review N-026-2).
				.enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
				.build();
		this.mapper = JsonMapper.builder(factory).build();
	}

	/** Construtor para testes unitários sem contexto Spring. */
	public static DocumentoEditorialValidator semMetricas() {
		return new DocumentoEditorialValidator(new ObjectProvider<>() {
			@Override
			public MeterRegistry getObject() {
				return new io.micrometer.core.instrument.simple.SimpleMeterRegistry();
			}

			@Override
			public MeterRegistry getObject(Object... args) {
				return getObject();
			}

			@Override
			public MeterRegistry getIfAvailable() {
				return getObject();
			}

			@Override
			public MeterRegistry getIfUnique() {
				return getObject();
			}
		});
	}

	/**
	 * Valida o JSON serializado do documento.
	 *
	 * @throws ConteudoNoticiaInvalidoException com os caminhos inválidos
	 */
	public ResultadoValidacao validar(String json) {
		if (json == null || json.isBlank()) {
			throw rejeitar("limite", List.of(new CampoInvalido("conteudo", "O conteúdo é obrigatório.")));
		}
		if (json.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
			throw rejeitar("limite", List.of(new CampoInvalido("conteudo",
					"O conteúdo excede o tamanho máximo de 200 KB.")));
		}
		JsonNode raiz;
		try {
			raiz = mapper.readTree(json);
		} catch (JacksonException exception) {
			throw rejeitar("estrutura", List.of(new CampoInvalido("conteudo", "O documento editorial é inválido.")));
		}
		Contexto contexto = new Contexto();
		validarDocumento(raiz, contexto);
		if (contexto.erros.isEmpty() && !contexto.possuiConteudo) {
			contexto.erro("conteudo", "O conteúdo não pode ficar vazio.", "estrutura");
		}
		if (!contexto.erros.isEmpty()) {
			throw rejeitar(contexto.motivo, contexto.erros);
		}
		return new ResultadoValidacao(contexto.imagens);
	}

	private ConteudoNoticiaInvalidoException rejeitar(String motivo, List<CampoInvalido> erros) {
		meterRegistry.counter("arqueatec.noticia.conteudo_rejeitado", "motivo", motivo).increment();
		return new ConteudoNoticiaInvalidoException(erros);
	}

	private void validarDocumento(JsonNode raiz, Contexto contexto) {
		String caminho = "conteudo";
		if (raiz == null || !raiz.isObject()) {
			contexto.erro(caminho, "O documento editorial é inválido.", "estrutura");
			return;
		}
		if (!"doc".equals(texto(raiz.get("type")))) {
			contexto.erro(caminho + ".type", "O documento deve começar pelo nó doc.", "no_desconhecido");
		}
		somenteChaves(raiz, Set.of("type", "content"), caminho, contexto);
		JsonNode content = raiz.get("content");
		if (content == null || !content.isArray() || content.isEmpty()) {
			contexto.erro(caminho + ".content", "O documento deve ter ao menos um bloco.", "estrutura");
			return;
		}
		for (int i = 0; i < content.size(); i++) {
			validarBloco(content.get(i), caminho + ".content[" + i + "]", 2, contexto);
		}
	}

	private void validarBloco(JsonNode no, String caminho, int profundidade, Contexto contexto) {
		if (!objetoComTipo(no, caminho, contexto) || !dentroDaProfundidade(caminho, profundidade, contexto)) {
			return;
		}
		String tipo = texto(no.get("type"));
		if (!BLOCOS.contains(tipo)) {
			contexto.erro(caminho + ".type", "Tipo de bloco não permitido.", "no_desconhecido");
			return;
		}
		switch (tipo) {
			case "paragraph" -> {
				somenteChaves(no, Set.of("type", "content"), caminho, contexto);
				validarInlines(no.get("content"), caminho, profundidade, contexto, false);
			}
			case "heading" -> {
				somenteChaves(no, Set.of("type", "attrs", "content"), caminho, contexto);
				JsonNode attrs = atributos(no, Set.of("level"), caminho, contexto, true);
				if (attrs != null) {
					JsonNode level = attrs.get("level");
					if (level == null || !level.isIntegralNumber() || (level.asInt() != 2 && level.asInt() != 3)) {
						contexto.erro(caminho + ".attrs.level", "Subtítulos aceitam apenas os níveis 2 e 3.", "atributo");
					}
				}
				validarInlines(no.get("content"), caminho, profundidade, contexto, false);
			}
			case "bulletList" -> {
				somenteChaves(no, Set.of("type", "content"), caminho, contexto);
				validarItensLista(no.get("content"), caminho, profundidade, contexto);
			}
			case "orderedList" -> {
				somenteChaves(no, Set.of("type", "attrs", "content"), caminho, contexto);
				JsonNode attrs = atributos(no, Set.of("start"), caminho, contexto, false);
				if (attrs != null && attrs.has("start")) {
					JsonNode start = attrs.get("start");
					if (!start.isIntegralNumber() || start.asInt() < 1 || start.asInt() > 999) {
						contexto.erro(caminho + ".attrs.start", "O início da lista deve estar entre 1 e 999.", "atributo");
					}
				}
				validarItensLista(no.get("content"), caminho, profundidade, contexto);
			}
			case "blockquote" -> {
				somenteChaves(no, Set.of("type", "content"), caminho, contexto);
				JsonNode content = no.get("content");
				if (content == null || !content.isArray() || content.isEmpty()) {
					contexto.erro(caminho + ".content", "A citação deve ter ao menos um parágrafo.", "estrutura");
					return;
				}
				for (int i = 0; i < content.size(); i++) {
					validarParagrafo(content.get(i), caminho + ".content[" + i + "]", profundidade + 1, contexto);
				}
			}
			case "figura" -> validarFigura(no, caminho, contexto);
			default -> contexto.erro(caminho + ".type", "Tipo de bloco não permitido.", "no_desconhecido");
		}
	}

	private void validarItensLista(JsonNode content, String caminho, int profundidade, Contexto contexto) {
		if (content == null || !content.isArray() || content.isEmpty()) {
			contexto.erro(caminho + ".content", "A lista deve ter ao menos um item.", "estrutura");
			return;
		}
		for (int i = 0; i < content.size(); i++) {
			String caminhoItem = caminho + ".content[" + i + "]";
			JsonNode item = content.get(i);
			if (!objetoComTipo(item, caminhoItem, contexto)
					|| !dentroDaProfundidade(caminhoItem, profundidade + 1, contexto)) {
				continue;
			}
			if (!"listItem".equals(texto(item.get("type")))) {
				contexto.erro(caminhoItem + ".type", "Listas aceitam somente itens de lista.", "no_desconhecido");
				continue;
			}
			somenteChaves(item, Set.of("type", "content"), caminhoItem, contexto);
			JsonNode filhos = item.get("content");
			if (filhos == null || !filhos.isArray() || filhos.isEmpty()) {
				contexto.erro(caminhoItem + ".content", "O item de lista deve ter conteúdo.", "estrutura");
				continue;
			}
			for (int j = 0; j < filhos.size(); j++) {
				String caminhoFilho = caminhoItem + ".content[" + j + "]";
				JsonNode filho = filhos.get(j);
				String tipoFilho = filho != null && filho.isObject() ? texto(filho.get("type")) : null;
				if (j == 0 || "paragraph".equals(tipoFilho)) {
					validarParagrafo(filho, caminhoFilho, profundidade + 2, contexto);
				} else if ("bulletList".equals(tipoFilho) || "orderedList".equals(tipoFilho)) {
					validarBloco(filho, caminhoFilho, profundidade + 2, contexto);
				} else {
					contexto.erro(caminhoFilho + ".type", "Itens de lista aceitam parágrafos e sublistas.", "no_desconhecido");
				}
			}
		}
	}

	private void validarParagrafo(JsonNode no, String caminho, int profundidade, Contexto contexto) {
		if (!objetoComTipo(no, caminho, contexto) || !dentroDaProfundidade(caminho, profundidade, contexto)) {
			return;
		}
		if (!"paragraph".equals(texto(no.get("type")))) {
			contexto.erro(caminho + ".type", "Era esperado um parágrafo.", "no_desconhecido");
			return;
		}
		somenteChaves(no, Set.of("type", "content"), caminho, contexto);
		validarInlines(no.get("content"), caminho, profundidade, contexto, false);
	}

	private void validarInlines(JsonNode content, String caminhoPai, int profundidadePai, Contexto contexto,
			boolean obrigatorio) {
		if (content == null) {
			if (obrigatorio) {
				contexto.erro(caminhoPai + ".content", "O bloco deve ter texto.", "estrutura");
			}
			return;
		}
		if (!content.isArray()) {
			contexto.erro(caminhoPai + ".content", "Conteúdo inválido.", "estrutura");
			return;
		}
		for (int i = 0; i < content.size(); i++) {
			String caminho = caminhoPai + ".content[" + i + "]";
			JsonNode no = content.get(i);
			if (!objetoComTipo(no, caminho, contexto)
					|| !dentroDaProfundidade(caminho, profundidadePai + 1, contexto)) {
				continue;
			}
			String tipo = texto(no.get("type"));
			if (!INLINE.contains(tipo)) {
				contexto.erro(caminho + ".type", "Elemento de texto não permitido.", "no_desconhecido");
				continue;
			}
			if ("hardBreak".equals(tipo)) {
				somenteChaves(no, Set.of("type"), caminho, contexto);
				continue;
			}
			somenteChaves(no, Set.of("type", "text", "marks"), caminho, contexto);
			JsonNode text = no.get("text");
			if (text == null || !text.isString() || text.asString().isEmpty()) {
				contexto.erro(caminho + ".text", "Trecho de texto vazio.", "estrutura");
			} else if (text.asString().length() > MAX_TEXTO) {
				contexto.erro(caminho + ".text", "Trecho de texto acima de 10.000 caracteres.", "limite");
			} else if (contemControleProibido(text.asString())) {
				contexto.erro(caminho + ".text", "O texto contém caracteres de controle.", "atributo");
			} else if (!text.asString().isBlank()) {
				contexto.possuiConteudo = true;
			}
			validarMarcas(no.get("marks"), caminho, contexto);
		}
	}

	private void validarMarcas(JsonNode marks, String caminhoTexto, Contexto contexto) {
		if (marks == null) {
			return;
		}
		String caminho = caminhoTexto + ".marks";
		if (!marks.isArray()) {
			contexto.erro(caminho, "Formatação inválida.", "estrutura");
			return;
		}
		Set<String> vistas = new HashSet<>();
		for (int i = 0; i < marks.size(); i++) {
			String caminhoMarca = caminho + "[" + i + "]";
			JsonNode marca = marks.get(i);
			if (!objetoComTipo(marca, caminhoMarca, contexto)) {
				continue;
			}
			String tipo = texto(marca.get("type"));
			if (!vistas.add(String.valueOf(tipo))) {
				contexto.erro(caminhoMarca, "Formatação repetida no mesmo trecho.", "estrutura");
				continue;
			}
			if (MARCAS_SIMPLES.contains(tipo)) {
				somenteChaves(marca, Set.of("type"), caminhoMarca, contexto);
			} else if ("link".equals(tipo)) {
				somenteChaves(marca, Set.of("type", "attrs"), caminhoMarca, contexto);
				JsonNode attrs = atributos(marca, Set.of("href"), caminhoMarca, contexto, true);
				if (attrs != null) {
					JsonNode href = attrs.get("href");
					if (href == null || !href.isString() || !linkPermitido(href.asString())) {
						contexto.erro(caminhoMarca + ".attrs.href",
								"Links aceitam apenas páginas do site (/...) ou endereços https://.", "link");
					}
				}
			} else {
				contexto.erro(caminhoMarca + ".type", "Formatação não permitida.", "no_desconhecido");
			}
		}
	}

	private void validarFigura(JsonNode no, String caminho, Contexto contexto) {
		somenteChaves(no, Set.of("type", "attrs"), caminho, contexto);
		contexto.figuras++;
		if (contexto.figuras > MAX_FIGURAS) {
			contexto.erro(caminho, "A notícia aceita no máximo 10 imagens no corpo.", "limite");
			return;
		}
		JsonNode attrs = atributos(no, Set.of("imagemPublicId", "alt", "legenda"), caminho, contexto, true);
		if (attrs == null) {
			return;
		}
		JsonNode id = attrs.get("imagemPublicId");
		UUID uuid = null;
		if (id != null && id.isString()) {
			try {
				uuid = UUID.fromString(id.asString());
			} catch (IllegalArgumentException exception) {
				uuid = null;
			}
		}
		if (uuid == null) {
			contexto.erro(caminho + ".attrs.imagemPublicId", "Imagem inválida.", "imagem");
		} else {
			contexto.imagens.add(uuid);
			contexto.possuiConteudo = true;
		}
		JsonNode alt = attrs.get("alt");
		if (alt == null || !alt.isString() || alt.asString().isBlank()) {
			contexto.erro(caminho + ".attrs.alt", "Descreva a imagem (texto alternativo obrigatório).", "atributo");
		} else if (alt.asString().length() > MAX_ALT || contemControleProibido(alt.asString())) {
			contexto.erro(caminho + ".attrs.alt", "O texto alternativo aceita até 300 caracteres, sem controles.", "atributo");
		}
		JsonNode legenda = attrs.get("legenda");
		if (legenda != null && !legenda.isNull()) {
			if (!legenda.isString() || legenda.asString().length() > MAX_LEGENDA
					|| contemControleProibido(legenda.asString())) {
				contexto.erro(caminho + ".attrs.legenda", "A legenda aceita até 300 caracteres, sem controles.", "atributo");
			}
		}
	}

	private static JsonNode atributos(JsonNode no, Set<String> permitidos, String caminho, Contexto contexto,
			boolean obrigatorio) {
		JsonNode attrs = no.get("attrs");
		if (attrs == null || attrs.isNull()) {
			if (obrigatorio) {
				contexto.erro(caminho + ".attrs", "Atributos obrigatórios ausentes.", "atributo");
			}
			return null;
		}
		if (!attrs.isObject()) {
			contexto.erro(caminho + ".attrs", "Atributos inválidos.", "atributo");
			return null;
		}
		for (Iterator<Map.Entry<String, JsonNode>> it = attrs.properties().iterator(); it.hasNext(); ) {
			String chave = it.next().getKey();
			if (!permitidos.contains(chave)) {
				contexto.erro(caminho + ".attrs." + nomeSeguro(chave), "Atributo não permitido.", "atributo");
			}
		}
		return attrs;
	}

	private static void somenteChaves(JsonNode no, Set<String> permitidas, String caminho, Contexto contexto) {
		for (Iterator<Map.Entry<String, JsonNode>> it = no.properties().iterator(); it.hasNext(); ) {
			String chave = it.next().getKey();
			if (!permitidas.contains(chave)) {
				contexto.erro(caminho + "." + nomeSeguro(chave), "Propriedade não permitida.", "atributo");
			}
		}
	}

	private static boolean objetoComTipo(JsonNode no, String caminho, Contexto contexto) {
		if (no == null || !no.isObject() || !(no.get("type") != null && no.get("type").isString())) {
			contexto.erro(caminho, "Elemento inválido.", "estrutura");
			return false;
		}
		return true;
	}

	private static boolean dentroDaProfundidade(String caminho, int profundidade, Contexto contexto) {
		if (profundidade > MAX_PROFUNDIDADE) {
			contexto.erro(caminho, "Aninhamento acima do permitido.", "limite");
			return false;
		}
		return true;
	}

	/** Mesmas regras de {@code destino} (spec 017): caminho interno ou HTTPS absoluto, sem userinfo. */
	static boolean linkPermitido(String href) {
		if (href == null || href.isBlank() || href.length() > MAX_HREF || contemControle(href)) {
			return false;
		}
		String valor = href.trim();
		if (!valor.equals(href)) {
			return false;
		}
		if (valor.startsWith("/")) {
			return !valor.startsWith("//") && valor.indexOf('\\') < 0;
		}
		try {
			URI uri = new URI(valor);
			return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null && uri.getUserInfo() == null;
		} catch (URISyntaxException exception) {
			return false;
		}
	}

	private static boolean contemControle(String valor) {
		return valor.chars().anyMatch(Character::isISOControl);
	}

	private static boolean contemControleProibido(String valor) {
		return valor.chars().anyMatch(c -> Character.isISOControl(c) && c != '\t');
	}

	/** Evita refletir chaves arbitrárias longas ou com caracteres estranhos na resposta. */
	private static String nomeSeguro(String chave) {
		return chave.matches("[A-Za-z0-9_]{1,40}") ? chave : "?";
	}

	private static String texto(JsonNode no) {
		return no != null && no.isString() ? no.asString() : null;
	}

	private static final class Contexto {
		private final List<CampoInvalido> erros = new ArrayList<>();
		private final List<UUID> imagens = new ArrayList<>();
		private int figuras;
		private boolean possuiConteudo;
		private String motivo = "estrutura";

		void erro(String campo, String mensagem, String motivoMetrica) {
			if (erros.isEmpty()) {
				motivo = motivoMetrica;
			}
			if (erros.size() < MAX_ERROS) {
				erros.add(new CampoInvalido(campo, mensagem));
			}
		}
	}
}
