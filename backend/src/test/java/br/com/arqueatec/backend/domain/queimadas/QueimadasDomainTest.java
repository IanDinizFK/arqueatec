package br.com.arqueatec.backend.domain.queimadas;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;

class QueimadasDomainTest {
	private static final Instant INICIO = Instant.parse("2026-01-01T10:00:00Z");
	private static final Instant FIM = Instant.parse("2026-01-01T10:10:00Z");

	@Test
	void deveNormalizarFonteEManterAtivacaoSemSetter() {
		FonteQueimada fonte = FonteQueimada.criar(
				" inpe ", "Programa Queimadas", "https://example.org/queimadas", "Públicos", "dedup-v1");

		assertThat(fonte.getCodigo()).isEqualTo("INPE");
		assertThat(fonte.getNome()).isEqualTo("Programa Queimadas");
		assertThat(fonte.getUrlBase()).startsWith("https://");
		assertThat(fonte.isAtiva()).isTrue();

		fonte.desativar(7L);
		assertThat(fonte.isAtiva()).isFalse();
		assertThat(fonte.getAtualizadoPor()).isEqualTo(7L);
		fonte.ativar(8L);
		assertThat(fonte.isAtiva()).isTrue();

		assertThatIllegalArgumentException().isThrownBy(() ->
				FonteQueimada.criar("INPE-1", "Fonte", "https://example.org", null, "v1"));
		assertThatIllegalArgumentException().isThrownBy(() ->
				FonteQueimada.criar("INPE", "Fonte", "http://example.org", null, "v1"));
	}

	@Test
	void devePermitirSomenteCicloValidoDoLote() {
		FonteQueimada fonte = fonte("INPE");
		LoteQueimada lote = LoteQueimada.iniciar(
				fonte, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 1), "csv-v1", INICIO);

		assertThat(lote.isEmProcessamento()).isTrue();
		assertThat(lote.getInicio()).isEqualTo(INICIO);
		lote.registrarHashConteudo("A".repeat(64));
		lote.registrarContagens(10, 8, 1, 1);
		lote.publicar(FIM, 7L);

		assertThat(lote.getStatus()).isEqualTo(StatusLoteQueimada.PUBLICADO);
		assertThat(lote.getHashConteudo()).isEqualTo("a".repeat(64));
		assertThat(lote.getRecebidos()).isEqualTo(10);
		assertThat(lote.getPublicacao()).isEqualTo(FIM);
		assertThatIllegalStateException().isThrownBy(() -> lote.rejeitar(FIM, "ERRO", "falha"));
		assertThatIllegalStateException().isThrownBy(() -> lote.registrarContagens(1, 1, 0, 0));
	}

	@Test
	void deveRejeitarLoteAindaProcessandoEValidarContagensEPeriodo() {
		FonteQueimada fonte = fonte("MAPBIOMAS");
		LoteQueimada lote = LoteQueimada.iniciar(
				fonte, LocalDate.of(2026, 2, 1), LocalDate.of(2026, 2, 28), "api-v1", INICIO);

		lote.registrarContagens(4, 0, 0, 4);
		lote.rejeitar(FIM, "SCHEMA_INVALIDO", "Cabeçalho incompatível");

		assertThat(lote.isRejeitado()).isTrue();
		assertThat(lote.getCodigoErro()).isEqualTo("SCHEMA_INVALIDO");
		assertThat(lote.getErroResumido()).isEqualTo("Cabeçalho incompatível");
		assertThatIllegalStateException().isThrownBy(() -> lote.registrarHashConteudo("invalido"));
		LoteQueimada loteProcessando = LoteQueimada.iniciar(
				fonte, LocalDate.of(2026, 3, 1), LocalDate.of(2026, 3, 1), "v1", INICIO);
		assertThatIllegalArgumentException().isThrownBy(() -> loteProcessando.registrarHashConteudo("invalido"));
		assertThatIllegalArgumentException().isThrownBy(() ->
				LoteQueimada.iniciar(fonte, LocalDate.of(2026, 3, 2), LocalDate.of(2026, 3, 1), "v1", INICIO));
		assertThatIllegalStateException().isThrownBy(() -> lote.registrarContagens(-1, 0, 0, 0));
		assertThatIllegalArgumentException().isThrownBy(() -> loteProcessando.registrarContagens(-1, 0, 0, 0));
	}

	@Test
	void devePreservarUltimoLoteValidoAoRegistrarFalhaDoRetrato() {
		FonteQueimada fonte = fonte("INPE");
		LoteQueimada lote = lotePublicado(fonte);
		RetratoQueimada retrato = RetratoQueimada.criar(fonte, INICIO);

		assertThat(retrato.isIndisponivel()).isTrue();
		retrato.publicar(lote, LocalDate.of(2026, 1, 1), FIM, 9L);
		retrato.marcarDesatualizado();
		retrato.registrarFalha(Instant.parse("2026-01-02T10:10:00Z"), "TIMEOUT");

		assertThat(retrato.isDesatualizado()).isTrue();
		assertThat(retrato.getLoteValido()).isSameAs(lote);
		assertThat(retrato.getCompetencia()).isEqualTo(LocalDate.of(2026, 1, 1));
		assertThat(retrato.getUltimoErroCodigo()).isEqualTo("TIMEOUT");

		retrato.publicar(lote, LocalDate.of(2026, 1, 1), Instant.parse("2026-01-03T10:00:00Z"));
		assertThat(retrato.isAtual()).isTrue();
		assertThat(retrato.getUltimoErroCodigo()).isNull();
	}

	@Test
	void deveImpedirRetratoComLoteNaoPublicadoOuDeOutraFonte() {
		FonteQueimada fonte = fonte("INPE");
		RetratoQueimada retrato = RetratoQueimada.criar(fonte, INICIO);
		LoteQueimada processando = LoteQueimada.iniciar(
				fonte, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 1), "v1", INICIO);

		assertThatIllegalArgumentException().isThrownBy(() ->
				retrato.publicar(processando, LocalDate.of(2026, 1, 1), FIM));
		assertThatIllegalStateException().isThrownBy(() -> retrato.marcarDesatualizado());
		retrato.marcarIndisponivel(2L);
		assertThat(retrato.isIndisponivel()).isTrue();

		LoteQueimada loteDeOutraFonte = lotePublicado(fonte("MAPBIOMAS"));
		assertThatIllegalArgumentException().isThrownBy(() ->
				retrato.publicar(loteDeOutraFonte, LocalDate.of(2026, 1, 1), FIM));
	}

	@Test
	void deveValidarENormalizarCodigosTerritoriais() {
		assertThat(TipoTerritorio.BRASIL.validarENormalizarCodigo("BR")).isEqualTo("BR");
		assertThat(TipoTerritorio.BRASIL.validarENormalizarCodigo(" br ")).isEqualTo("BR");
		assertThatIllegalArgumentException().isThrownBy(() ->
				TipoTerritorio.BRASIL.validarENormalizarCodigo("BRASIL"));
		assertThatIllegalArgumentException().isThrownBy(() ->
				TipoTerritorio.BRASIL.validarENormalizarCodigo("25"));

		assertThat(TipoTerritorio.ESTADO.validarENormalizarCodigo("25")).isEqualTo("25");
		assertThat(TipoTerritorio.ESTADO.validarENormalizarCodigo(" 11 ")).isEqualTo("11");
		assertThatIllegalArgumentException().isThrownBy(() ->
				TipoTerritorio.ESTADO.validarENormalizarCodigo("PB"));
		assertThatIllegalArgumentException().isThrownBy(() ->
				TipoTerritorio.ESTADO.validarENormalizarCodigo("250"));

		assertThat(TipoTerritorio.MUNICIPIO.validarENormalizarCodigo("2507507")).isEqualTo("2507507");
		assertThat(TipoTerritorio.MUNICIPIO.validarENormalizarCodigo(" 2507507 ")).isEqualTo("2507507");
		assertThatIllegalArgumentException().isThrownBy(() ->
				TipoTerritorio.MUNICIPIO.validarENormalizarCodigo("250750"));
		assertThatIllegalArgumentException().isThrownBy(() ->
				TipoTerritorio.MUNICIPIO.validarENormalizarCodigo("25075071"));
	}

	@Test
	void deveCriarFocoQueimadaComPrecisaoExataSemArredondamento() {
		FonteQueimada fonte = fonte("INPE");
		LoteQueimada lote = lotePublicado(fonte);
		BigDecimal lat = new BigDecimal("-7.115321");
		BigDecimal lon = new BigDecimal("-34.861005");
		String hash = "b".repeat(64);

		FocoQueimada foco = FocoQueimada.criar(lote, "ORIG-100", hash, INICIO, "AQUA_M-T",
				"25", "2507507", "Paraíba", "João Pessoa", "Caatinga", lat, lon,
				12, new BigDecimal("0.5000"), new BigDecimal("0.850000"), new BigDecimal("25.4000"));

		assertThat(foco.getLatitude()).isSameAs(lat);
		assertThat(foco.getLongitude()).isSameAs(lon);
		assertThat(foco.getChaveDeduplicacao()).isEqualTo(hash);
		assertThat(foco.getIdOrigem()).isEqualTo("ORIG-100");
		assertThat(foco.getEstadoIbge()).isEqualTo("25");
		assertThat(foco.getMunicipioIbge()).isEqualTo("2507507");
		assertThat(foco.getDiasSemChuva()).isEqualTo(12);

		// Nulos ambientais válidos
		FocoQueimada focoSemMetricas = FocoQueimada.criar(lote, null, hash, INICIO, "AQUA_M-T",
				"25", "2507507", "Paraíba", "João Pessoa", null, lat, lon,
				null, null, null, null, 1L);
		assertThat(focoSemMetricas.getDiasSemChuva()).isNull();
		assertThat(focoSemMetricas.getPrecipitacao()).isNull();
		assertThat(focoSemMetricas.getRiscoFogo()).isNull();
		assertThat(focoSemMetricas.getFrp()).isNull();
		assertThat(focoSemMetricas.getCriadoPor()).isEqualTo(1L);

		// Validações de limites e valores negativos
		assertThatIllegalArgumentException().isThrownBy(() ->
				FocoQueimada.criar(lote, null, hash, INICIO, "SAT", "25", "2507507", "PB", "JP", null,
						new BigDecimal("90.000001"), lon, null, null, null, null));
		assertThatIllegalArgumentException().isThrownBy(() ->
				FocoQueimada.criar(lote, null, hash, INICIO, "SAT", "25", "2507507", "PB", "JP", null,
						lat, new BigDecimal("-180.000001"), null, null, null, null));
		assertThatIllegalArgumentException().isThrownBy(() ->
				FocoQueimada.criar(lote, null, hash, INICIO, "SAT", "25", "2507507", "PB", "JP", null,
						lat, lon, -1, null, null, null));
		assertThatIllegalArgumentException().isThrownBy(() ->
				FocoQueimada.criar(lote, null, hash, INICIO, "SAT", "25", "2507507", "PB", "JP", null,
						lat, lon, null, new BigDecimal("-0.01"), null, null));
		assertThatIllegalArgumentException().isThrownBy(() ->
				FocoQueimada.criar(lote, null, "invalido", INICIO, "SAT", "25", "2507507", "PB", "JP", null,
						lat, lon, null, null, null, null));
	}

	@Test
	void deveCriarEAtualizarAgregadoDiario() {
		FonteQueimada fonte = fonte("INPE");
		LoteQueimada lote = lotePublicado(fonte);
		LocalDate hoje = LocalDate.of(2026, 1, 1);

		AgregadoDiarioQueimada agregado = AgregadoDiarioQueimada.criar(
				lote, TipoTerritorio.ESTADO, "25", hoje, 10,
				new BigDecimal("7.500000"), 10, new BigDecimal("120.0000"), 8,
				new BigDecimal("2.5000"), 10, 50, 10);

		assertThat(agregado.getTipoTerritorio()).isEqualTo(TipoTerritorio.ESTADO);
		assertThat(agregado.getTerritorioIbge()).isEqualTo("25");
		assertThat(agregado.getFocos()).isEqualTo(10);
		assertThat(agregado.getSomaRisco()).isEqualByComparingTo("7.5");

		agregado.atualizarAgregados(lote, 15, new BigDecimal("11.250000"), 15,
				new BigDecimal("180.0000"), 12, new BigDecimal("3.0000"), 15,
				75, 15, 9L);
		assertThat(agregado.getFocos()).isEqualTo(15);
		assertThat(agregado.getAtualizadoPor()).isEqualTo(9L);

		assertThatIllegalArgumentException().isThrownBy(() ->
				agregado.atualizarAgregados(lote, -1, BigDecimal.ZERO, 0,
						BigDecimal.ZERO, 0, BigDecimal.ZERO, 0, 0, 0, 9L));
		assertThatIllegalArgumentException().isThrownBy(() ->
				agregado.atualizarAgregados(lote, 0, new BigDecimal("-1.0"), 0,
						BigDecimal.ZERO, 0, BigDecimal.ZERO, 0, 0, 0, 9L));
	}

	@Test
	void deveCriarEAtualizarAreaMensal() {
		FonteQueimada fonte = fonte("MAPBIOMAS");
		LoteQueimada lote = lotePublicado(fonte);
		LocalDate competencia = LocalDate.of(2026, 8, 1);

		AreaMensalQueimada area = AreaMensalQueimada.criar(
				lote, TipoTerritorio.MUNICIPIO, "2507507", competencia, new BigDecimal("1603.0200"));

		assertThat(area.getTipoTerritorio()).isEqualTo(TipoTerritorio.MUNICIPIO);
		assertThat(area.getTerritorioIbge()).isEqualTo("2507507");
		assertThat(area.getCompetencia()).isEqualTo(competencia);
		assertThat(area.getAreaHectares()).isEqualByComparingTo("1603.02");

		area.atualizarAreaHectares(lote, new BigDecimal("1750.5000"), 8L);
		assertThat(area.getAreaHectares()).isEqualByComparingTo("1750.5");
		assertThat(area.getAtualizadoPor()).isEqualTo(8L);

		// Deve rejeitar competência que não seja dia 1 do mês
		assertThatIllegalArgumentException().isThrownBy(() ->
				AreaMensalQueimada.criar(lote, TipoTerritorio.MUNICIPIO, "2507507",
						LocalDate.of(2026, 8, 15), new BigDecimal("100.0000")));
		// Deve rejeitar hectares negativos
		assertThatIllegalArgumentException().isThrownBy(() ->
				area.atualizarAreaHectares(lote, new BigDecimal("-0.01"), 8L));
	}

	@Test
	void deveMapearTabelasColunasRelacionamentosLazyEEnums() throws Exception {
		assertThat(FonteQueimada.class.getAnnotation(Entity.class)).isNotNull();
		assertThat(FonteQueimada.class.getAnnotation(Table.class).name()).isEqualTo("tb_queimadas_fontes");
		assertThat(LoteQueimada.class.getAnnotation(Table.class).name()).isEqualTo("tb_queimadas_lotes");
		assertThat(RetratoQueimada.class.getAnnotation(Table.class).name()).isEqualTo("tb_queimadas_retratos");
		assertThat(FocoQueimada.class.getAnnotation(Table.class).name()).isEqualTo("tb_queimadas_focos");
		assertThat(AgregadoDiarioQueimada.class.getAnnotation(Table.class).name()).isEqualTo("tb_queimadas_agregados_diarios");
		assertThat(AreaMensalQueimada.class.getAnnotation(Table.class).name()).isEqualTo("tb_queimadas_areas_mensais");

		assertColumn(FonteQueimada.class, "id", "id_fonte", true);
		assertColumn(FonteQueimada.class, "codigo", "ek_codigo", false);
		assertColumn(FonteQueimada.class, "urlBase", "ds_url_base", false);
		assertColumn(FonteQueimada.class, "versaoMetodo", "ds_versao_metodo", false);
		assertColumn(LoteQueimada.class, "competenciaInicio", "dt_competencia_inicio", false);
		assertColumn(LoteQueimada.class, "competenciaFim", "dt_competencia_fim", false);
		assertColumn(LoteQueimada.class, "hashConteudo", "ek_hash_conteudo", true);
		assertColumn(LoteQueimada.class, "inicio", "dt_inicio", false);
		assertColumn(LoteQueimada.class, "recebidos", "nu_recebidos", false);
		assertColumn(LoteQueimada.class, "codigoErro", "ds_codigo_erro", true);
		assertColumn(RetratoQueimada.class, "competencia", "dt_competencia", true);
		assertColumn(RetratoQueimada.class, "ultimaTentativa", "dt_ultima_tentativa", false);
		assertColumn(RetratoQueimada.class, "ultimoErroCodigo", "ds_ultimo_erro_codigo", true);

		assertColumn(FocoQueimada.class, "id", "id_foco", true);
		assertColumn(FocoQueimada.class, "chaveDeduplicacao", "ek_chave_deduplicacao", false);
		assertColumn(FocoQueimada.class, "deteccaoGmt", "dt_deteccao_gmt", false);
		assertColumn(FocoQueimada.class, "satelite", "ds_satelite", false);
		assertColumn(FocoQueimada.class, "estadoIbge", "ek_estado_ibge", false);
		assertColumn(FocoQueimada.class, "municipioIbge", "ek_municipio_ibge", false);
		assertColumn(FocoQueimada.class, "latitude", "nu_latitude", false);
		assertColumn(FocoQueimada.class, "longitude", "nu_longitude", false);
		assertColumn(FocoQueimada.class, "diasSemChuva", "nu_dias_sem_chuva", true);
		assertColumn(FocoQueimada.class, "precipitacao", "nu_precipitacao", true);
		assertColumn(FocoQueimada.class, "riscoFogo", "nu_risco_fogo", true);
		assertColumn(FocoQueimada.class, "frp", "nu_frp", true);

		assertColumn(AgregadoDiarioQueimada.class, "id", "id_agregado", true);
		assertColumn(AgregadoDiarioQueimada.class, "tipoTerritorio", "ds_tipo_territorio", false);
		assertColumn(AgregadoDiarioQueimada.class, "territorioIbge", "ek_territorio_ibge", false);
		assertColumn(AgregadoDiarioQueimada.class, "dataReferencia", "dt_referencia", false);
		assertColumn(AgregadoDiarioQueimada.class, "focos", "nu_focos", false);
		assertColumn(AgregadoDiarioQueimada.class, "somaRisco", "nu_soma_risco", false);

		assertColumn(AreaMensalQueimada.class, "id", "id_area_mensal", true);
		assertColumn(AreaMensalQueimada.class, "tipoTerritorio", "ds_tipo_territorio", false);
		assertColumn(AreaMensalQueimada.class, "territorioIbge", "ek_territorio_ibge", false);
		assertColumn(AreaMensalQueimada.class, "competencia", "dt_competencia", false);
		assertColumn(AreaMensalQueimada.class, "areaHectares", "nu_area_hectares", false);

		assertLazyRelation(LoteQueimada.class, "fonte", "fk_fonte_id", false);
		assertLazyRelation(RetratoQueimada.class, "fonte", "fk_fonte_id", false);
		assertLazyRelation(RetratoQueimada.class, "loteValido", "fk_lote_valido_id", true);
		assertLazyRelation(FocoQueimada.class, "lote", "fk_lote_id", false);
		assertLazyRelation(AgregadoDiarioQueimada.class, "loteAtualizacao", "fk_lote_atualizacao_id", false);
		assertLazyRelation(AreaMensalQueimada.class, "lote", "fk_lote_id", false);

		assertThat(LoteQueimada.class.getDeclaredField("status").getAnnotation(Enumerated.class).value())
				.isEqualTo(EnumType.STRING);
		assertThat(RetratoQueimada.class.getDeclaredField("estado").getAnnotation(Enumerated.class).value())
				.isEqualTo(EnumType.STRING);
		assertThat(AgregadoDiarioQueimada.class.getDeclaredField("tipoTerritorio").getAnnotation(Enumerated.class).value())
				.isEqualTo(EnumType.STRING);
		assertThat(AreaMensalQueimada.class.getDeclaredField("tipoTerritorio").getAnnotation(Enumerated.class).value())
				.isEqualTo(EnumType.STRING);

		assertThat(LoteQueimada.class.getDeclaredField("inicio").getType()).isEqualTo(Instant.class);
		assertThat(RetratoQueimada.class.getDeclaredField("ultimaTentativa").getType()).isEqualTo(Instant.class);
		assertThat(FocoQueimada.class.getDeclaredField("deteccaoGmt").getType()).isEqualTo(Instant.class);

		assertThat(Arrays.stream(FonteQueimada.class.getMethods())
				.filter(metodo -> metodo.getName().startsWith("set")).toList()).isEmpty();
		assertThat(Arrays.stream(LoteQueimada.class.getMethods())
				.filter(metodo -> metodo.getName().startsWith("set")).toList()).isEmpty();
		assertThat(Arrays.stream(RetratoQueimada.class.getMethods())
				.filter(metodo -> metodo.getName().startsWith("set")).toList()).isEmpty();
		assertThat(Arrays.stream(FocoQueimada.class.getMethods())
				.filter(metodo -> metodo.getName().startsWith("set")).toList()).isEmpty();
		assertThat(Arrays.stream(AgregadoDiarioQueimada.class.getMethods())
				.filter(metodo -> metodo.getName().startsWith("set")).toList()).isEmpty();
		assertThat(Arrays.stream(AreaMensalQueimada.class.getMethods())
				.filter(metodo -> metodo.getName().startsWith("set")).toList()).isEmpty();
	}

	private static void assertColumn(Class<?> tipo, String campo, String nome, boolean nullable) throws Exception {
		Column column = tipo.getDeclaredField(campo).getAnnotation(Column.class);
		assertThat(column).as("@Column de %s.%s", tipo.getSimpleName(), campo).isNotNull();
		assertThat(column.name()).isEqualTo(nome);
		assertThat(column.nullable()).isEqualTo(nullable);
	}

	private static void assertLazyRelation(Class<?> tipo, String campo, String coluna, boolean optional)
			throws Exception {
		Field field = tipo.getDeclaredField(campo);
		ManyToOne manyToOne = field.getAnnotation(ManyToOne.class);
		JoinColumn joinColumn = field.getAnnotation(JoinColumn.class);
		assertThat(manyToOne.fetch()).isEqualTo(FetchType.LAZY);
		assertThat(manyToOne.optional()).isEqualTo(optional);
		assertThat(joinColumn.name()).isEqualTo(coluna);
	}

	private static FonteQueimada fonte(String codigo) {
		return FonteQueimada.criar(codigo, "Fonte " + codigo,
				"https://example.org/" + codigo.toLowerCase(), null, "v1");
	}

	private static LoteQueimada lotePublicado(FonteQueimada fonte) {
		LoteQueimada lote = LoteQueimada.iniciar(
				fonte, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 1), "v1", INICIO);
		lote.publicar(FIM);
		return lote;
	}
}
