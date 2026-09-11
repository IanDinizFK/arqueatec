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
	void deveMapearTabelasColunasRelacionamentosLazyEEnums() throws Exception {
		assertThat(FonteQueimada.class.getAnnotation(Entity.class)).isNotNull();
		assertThat(FonteQueimada.class.getAnnotation(Table.class).name()).isEqualTo("tb_queimadas_fontes");
		assertThat(LoteQueimada.class.getAnnotation(Table.class).name()).isEqualTo("tb_queimadas_lotes");
		assertThat(RetratoQueimada.class.getAnnotation(Table.class).name()).isEqualTo("tb_queimadas_retratos");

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

		assertLazyRelation(LoteQueimada.class, "fonte", "fk_fonte_id", false);
		assertLazyRelation(RetratoQueimada.class, "fonte", "fk_fonte_id", false);
		assertLazyRelation(RetratoQueimada.class, "loteValido", "fk_lote_valido_id", true);
		assertThat(LoteQueimada.class.getDeclaredField("status").getAnnotation(Enumerated.class).value())
				.isEqualTo(EnumType.STRING);
		assertThat(RetratoQueimada.class.getDeclaredField("estado").getAnnotation(Enumerated.class).value())
				.isEqualTo(EnumType.STRING);
		assertThat(LoteQueimada.class.getDeclaredField("inicio").getType()).isEqualTo(Instant.class);
		assertThat(RetratoQueimada.class.getDeclaredField("ultimaTentativa").getType()).isEqualTo(Instant.class);
		assertThat(Arrays.stream(FonteQueimada.class.getMethods())
				.filter(metodo -> metodo.getName().startsWith("set")).toList()).isEmpty();
		assertThat(Arrays.stream(LoteQueimada.class.getMethods())
				.filter(metodo -> metodo.getName().startsWith("set")).toList()).isEmpty();
		assertThat(Arrays.stream(RetratoQueimada.class.getMethods())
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
