package br.com.arqueatec.backend.repository.queimadas;

import br.com.arqueatec.backend.domain.queimadas.AgregadoDiarioQueimada;
import br.com.arqueatec.backend.domain.queimadas.AreaMensalQueimada;
import br.com.arqueatec.backend.domain.queimadas.FocoQueimada;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class QueimadasRepositoryStructureTest {

	@Test
	void deveDeclararInterfacesSpringDataJpaCorretamente() {
		assertThat(JpaRepository.class).isAssignableFrom(FonteQueimadaRepository.class);
		assertThat(JpaRepository.class).isAssignableFrom(LoteQueimadaRepository.class);
		assertThat(JpaRepository.class).isAssignableFrom(RetratoQueimadaRepository.class);
		assertThat(JpaRepository.class).isAssignableFrom(FocoQueimadaRepository.class);
		assertThat(JpaRepository.class).isAssignableFrom(AgregadoDiarioQueimadaRepository.class);
		assertThat(JpaRepository.class).isAssignableFrom(AreaMensalQueimadaRepository.class);
	}

	@Test
	void deveConterMetodosDeConsultaIdempotenteERastreabilidade() throws Exception {
		// Fonte
		Method findByCodigo = FonteQueimadaRepository.class.getMethod("findByCodigo", String.class);
		assertThat(findByCodigo.getReturnType().getSimpleName()).isEqualTo("Optional");

		// Lote
		Method buscarLoteHash = LoteQueimadaRepository.class.getMethod("buscarPorFonteCodigoEHash",
				String.class, String.class);
		assertThat(buscarLoteHash.getAnnotation(Query.class)).isNotNull();

		// Retrato
		Method buscarRetratoComLote = RetratoQueimadaRepository.class.getMethod("buscarPorFonteCodigoComLote",
				String.class);
		assertThat(buscarRetratoComLote.getAnnotation(Query.class)).isNotNull();

		// Foco - deduplicação e retenção
		Method existsChave = FocoQueimadaRepository.class.getMethod("existsByChaveDeduplicacao", String.class);
		assertThat(existsChave.getReturnType()).isEqualTo(boolean.class);

		Method excluirFocos = FocoQueimadaRepository.class.getMethod("excluirFocosAnterioresA", Instant.class);
		assertThat(excluirFocos.getAnnotation(Modifying.class)).isNotNull();
		assertThat(excluirFocos.getAnnotation(Query.class)).isNotNull();
	}

	@Test
	void deveConterProjecoesTipadasParaEvitarExposicaoDeEntidades() {
		// Foco Ponto Projeção
		Class<?> focoPonto = FocoQueimadaRepository.FocoPontoProjecao.class;
		assertThat(focoPonto.isInterface()).isTrue();
		assertThat(focoPonto.getMethods()).extracting(Method::getName)
				.contains("getId", "getIdOrigem", "getLatitude", "getLongitude",
						"getDeteccaoGmt", "getSatelite", "getMunicipioIbge", "getEstadoIbge");

		// Grade Projeção
		Class<?> gradePonto = FocoQueimadaRepository.GradeFocoProjecao.class;
		assertThat(gradePonto.isInterface()).isTrue();
		assertThat(gradePonto.getMethods()).extracting(Method::getName)
				.contains("getLatitude", "getLongitude", "getQuantidade");

		// Resumo Agregado Projeção
		Class<?> resumoAgregado = AgregadoDiarioQueimadaRepository.ResumoAgregadoProjecao.class;
		assertThat(resumoAgregado.isInterface()).isTrue();
		assertThat(resumoAgregado.getMethods()).extracting(Method::getName)
				.contains("getTotalFocos", "getSomaRisco", "getAmostrasRisco", "getSomaFrp",
						"getAmostrasFrp", "getSomaPrecipitacao", "getAmostrasPrecipitacao",
						"getSomaDiasSemChuva", "getAmostrasDiasSemChuva");

		// Ranking Território Projeção
		Class<?> rankingTerritorio = AgregadoDiarioQueimadaRepository.RankingTerritorioProjecao.class;
		assertThat(rankingTerritorio.isInterface()).isTrue();
		assertThat(rankingTerritorio.getMethods()).extracting(Method::getName)
				.contains("getTerritorioIbge", "getTotalFocos");

		// Soma Área Mensal Projeção
		Class<?> somaArea = AreaMensalQueimadaRepository.SomaAreaMensalProjecao.class;
		assertThat(somaArea.isInterface()).isTrue();
		assertThat(somaArea.getMethods()).extracting(Method::getName)
				.contains("getTotalHectares", "getPrimeiraCompetencia", "getUltimaCompetencia", "getMesesContidos");
	}
}
