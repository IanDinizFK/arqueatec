package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.service.queimadas.ConsultaFocosMapaService;
import br.com.arqueatec.backend.service.queimadas.ConsultaPainelQueimadasService;
import br.com.arqueatec.backend.service.queimadas.GeometriaQueimadasService;
import br.com.arqueatec.backend.web.dto.queimadas.FocosGeoJsonResponse;
import br.com.arqueatec.backend.web.dto.queimadas.PainelQueimadasResponse;
import br.com.arqueatec.backend.web.dto.queimadas.TerritoriosQueimadasResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.ObjectMapper;

import java.security.MessageDigest;
import java.time.Duration;
import java.time.LocalDate;
import java.util.HexFormat;
import java.util.Objects;

/**
 * Controller público para a API analítica e geoespacial de queimadas.
 * Todos os endpoints são somente-leitura (GET), operam sob cache ETag e nunca acionam adaptadores externos (AC-005, AC-006, AC-007).
 */
@RestController
@RequestMapping("/api/v1/public/queimadas")
@Tag(name = "Queimadas públicas", description = "Consulta analítica, territorial e geoespacial de queimadas e focos de calor")
public class PublicQueimadasController {

	private final ConsultaPainelQueimadasService painelService;
	private final ConsultaFocosMapaService focosService;
	private final GeometriaQueimadasService geometriaService;
	private final ObjectMapper objectMapper;

	public PublicQueimadasController(
			ConsultaPainelQueimadasService painelService,
			ConsultaFocosMapaService focosService,
			GeometriaQueimadasService geometriaService,
			ObjectMapper objectMapper) {
		this.painelService = Objects.requireNonNull(painelService, "painelService");
		this.focosService = Objects.requireNonNull(focosService, "focosService");
		this.geometriaService = Objects.requireNonNull(geometriaService, "geometriaService");
		this.objectMapper = Objects.requireNonNull(objectMapper, "objectMapper");
	}

	@GetMapping(value = "/painel", produces = MediaType.APPLICATION_JSON_VALUE)
	@Operation(summary = "Consulta dados analíticos do painel de queimadas",
			description = "Retorna consolidação temporal, ranking territorial, médias ambientais e área mensal MapBiomas.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Dados analíticos consolidados com sucesso"),
			@ApiResponse(responseCode = "304", description = "Conteúdo não modificado (ETag correspondente)"),
			@ApiResponse(responseCode = "400", description = "Parâmetros inválidos (janela ou código territorial fora do padrão)"),
			@ApiResponse(responseCode = "404", description = "Território não encontrado na base"),
			@ApiResponse(responseCode = "503", description = "Nenhum retrato de dados válido disponível")
	})
	public ResponseEntity<PainelQueimadasResponse> obterPainel(
			@Parameter(description = "Tipo do território analítico (BRASIL, ESTADO ou MUNICIPIO)")
			@RequestParam(defaultValue = "BRASIL") TipoTerritorio tipo,
			@Parameter(description = "Código IBGE (2 dígitos para UF, 7 dígitos para município; omitido para BRASIL)")
			@RequestParam(required = false) String territorioId,
			@Parameter(description = "Janela temporal em dias (1, 30, 90, 180 ou 365)")
			@RequestParam(defaultValue = "30") int janelaDias,
			@Parameter(description = "Data inicial inclusiva (AAAA-MM-DD), usada junto com dataFim")
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
			@Parameter(description = "Data final inclusiva (AAAA-MM-DD), usada junto com dataInicio")
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
			@RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
		PainelQueimadasResponse response = dataInicio == null && dataFim == null
				? painelService.consultarPainel(tipo, territorioId, janelaDias)
				: painelService.consultarPainel(tipo, territorioId, janelaDias, dataInicio, dataFim);
		return responderComEtag(response, ifNoneMatch);
	}

	@GetMapping(value = "/territorios/estados", produces = MediaType.APPLICATION_JSON_VALUE)
	@Operation(summary = "Lista agregados de focos para todos os estados na janela especificada")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Lista consolidada de agregados por UF"),
			@ApiResponse(responseCode = "304", description = "Conteúdo não modificado"),
			@ApiResponse(responseCode = "400", description = "Janela inválida"),
			@ApiResponse(responseCode = "503", description = "Nenhum retrato de dados válido disponível")
	})
	public ResponseEntity<TerritoriosQueimadasResponse> listarEstados(
			@Parameter(description = "Janela temporal em dias (1, 30, 90, 180 ou 365)")
			@RequestParam(defaultValue = "30") int janelaDias,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
			@RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
		TerritoriosQueimadasResponse response = dataInicio == null && dataFim == null
				? painelService.consultarAgregadosEstados(janelaDias)
				: painelService.consultarAgregadosEstados(janelaDias, dataInicio, dataFim);
		return responderComEtag(response, ifNoneMatch);
	}

	@GetMapping(value = "/territorios/estados/{estadoId}/municipios", produces = MediaType.APPLICATION_JSON_VALUE)
	@Operation(summary = "Lista agregados de focos para todos os municípios de uma UF")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Lista consolidada de agregados por município"),
			@ApiResponse(responseCode = "304", description = "Conteúdo não modificado"),
			@ApiResponse(responseCode = "400", description = "Código UF ou janela inválidos"),
			@ApiResponse(responseCode = "404", description = "Estado não encontrado"),
			@ApiResponse(responseCode = "503", description = "Nenhum retrato de dados válido disponível")
	})
	public ResponseEntity<TerritoriosQueimadasResponse> listarMunicipios(
			@Parameter(description = "Código IBGE de 2 dígitos do estado (ex: 25)")
			@PathVariable String estadoId,
			@Parameter(description = "Janela temporal em dias (1, 30, 90, 180 ou 365)")
			@RequestParam(defaultValue = "30") int janelaDias,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
			@RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
		TerritoriosQueimadasResponse response = dataInicio == null && dataFim == null
				? painelService.consultarAgregadosMunicipiosDeEstado(estadoId, janelaDias)
				: painelService.consultarAgregadosMunicipiosDeEstado(estadoId, janelaDias, dataInicio, dataFim);
		return responderComEtag(response, ifNoneMatch);
	}

	@GetMapping(value = "/focos", produces = MediaType.APPLICATION_JSON_VALUE)
	@Operation(summary = "Consulta detecções ou agregados espaciais de focos em formato GeoJSON RFC 7946",
			description = "Retorna até 2.000 pontos individuais (zoom >= 9 e volume baixo) ou células de grade agregadas com contagem.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "FeatureCollection GeoJSON gerada"),
			@ApiResponse(responseCode = "304", description = "Conteúdo não modificado"),
			@ApiResponse(responseCode = "400", description = "Parâmetros inválidos (zoom, bbox ou janela fora dos padrões permitidos)"),
			@ApiResponse(responseCode = "413", description = "Volume de features excedeu limite contratual")
	})
	public ResponseEntity<FocosGeoJsonResponse> consultarFocos(
			@Parameter(description = "Código IBGE de 2 dígitos da UF (opcional para filtro estadual)")
			@RequestParam(required = false) String estadoId,
			@Parameter(description = "Janela temporal em dias (1, 30, 90, 180 ou 365)")
			@RequestParam(defaultValue = "30") int janelaDias,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
			@Parameter(description = "Nível de zoom da visualização cartográfica (0 a 14)")
			@RequestParam(defaultValue = "7") int zoom,
			@Parameter(description = "Bounding box no formato 'minLon,minLat,maxLon,maxLat' em WGS84")
			@RequestParam(required = false) String bbox,
			@RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
		FocosGeoJsonResponse response = dataInicio == null && dataFim == null
				? focosService.consultarFocos(estadoId, janelaDias, zoom, bbox)
				: focosService.consultarFocos(estadoId, janelaDias, dataInicio, dataFim, zoom, bbox);
		return responderComEtag(response, ifNoneMatch);
	}

	@GetMapping(value = "/geometrias/ibge-2024/{z}/{x}/{y}.mvt", produces = GeometriaQueimadasService.MIME_MVT)
	@Operation(summary = "Obtém tile vetorial MVT pré-gerado da malha IBGE 2024",
			description = "Entrega tile vetorial pré-processado com teto de 256 KiB, verificação de limites Web Mercator e cache imutável.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Tile vetorial MVT entregue"),
			@ApiResponse(responseCode = "304", description = "Tile não modificado (ETag coincidente)"),
			@ApiResponse(responseCode = "400", description = "Coordenadas ou zoom fora dos limites"),
			@ApiResponse(responseCode = "404", description = "Tile não encontrado no manifesto"),
			@ApiResponse(responseCode = "413", description = "Tile excede limite contratual de 256 KiB")
	})
	public ResponseEntity<byte[]> obterGeometria(
			@Parameter(description = "Nível de zoom (0 a 14)")
			@PathVariable int z,
			@Parameter(description = "Coordenada X da pirâmide Web Mercator (0 a 2^z - 1)")
			@PathVariable int x,
			@Parameter(description = "Coordenada Y da pirâmide Web Mercator (0 a 2^z - 1)")
			@PathVariable int y,
			@RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
		GeometriaQueimadasService.TileMvt tile = geometriaService.obterTile(z, x, y);

		if (tile.etag().equals(ifNoneMatch)) {
			return ResponseEntity.status(HttpStatus.NOT_MODIFIED)
					.eTag(tile.etag())
					.cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePublic().immutable())
					.build();
		}

		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType(tile.contentType()))
				.contentLength(tile.conteudo().length)
				.eTag(tile.etag())
				.cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePublic().immutable())
				.header("X-Content-Type-Options", "nosniff")
				.body(tile.conteudo());
	}

	private static final int LIMITE_MAXIMO_JSON_BYTES = 1024 * 1024; // 1 MiB pré-compressão

	private <T> ResponseEntity<T> responderComEtag(T corpo, String ifNoneMatch) {
		byte[] bytes;
		try {
			bytes = objectMapper.writeValueAsBytes(corpo);
		} catch (Exception e) {
			throw new IllegalStateException("Falha ao serializar corpo da resposta", e);
		}

		if (bytes.length > LIMITE_MAXIMO_JSON_BYTES) {
			throw new br.com.arqueatec.backend.exception.QueimadasResponseLimitExceededException(
					"Payload pré-compressão de " + bytes.length + " bytes excede o limite máximo permitido de 1 MiB"
			);
		}

		String etag = calcularEtagDosBytes(bytes);
		if (etag.equals(ifNoneMatch)) {
			return ResponseEntity.status(HttpStatus.NOT_MODIFIED)
					.eTag(etag)
					.cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic())
					.build();
		}

		return ResponseEntity.ok()
				.eTag(etag)
				.cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic())
				.header("X-Content-Type-Options", "nosniff")
				.body(corpo);
	}

	private String calcularEtagDosBytes(byte[] bytes) {
		try {
			byte[] hash = MessageDigest.getInstance("SHA-256").digest(bytes);
			return "\"" + HexFormat.of().formatHex(hash) + "\"";
		} catch (Exception e) {
			return "\"" + Integer.toHexString(bytes.hashCode()) + "\"";
		}
	}
}
