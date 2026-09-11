package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.exception.ColaboradorPaginacaoInvalidaException;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ColaboradorPagePolicyTest {

	private final ColaboradorPagePolicy policy = new ColaboradorPagePolicy();

	@Test
	void deveAplicarPadraoDeVinteItensEOrdemCrescente() {
		Pageable pageable = policy.pageable(null, null, null);

		assertThat(pageable.getPageNumber()).isZero();
		assertThat(pageable.getPageSize()).isEqualTo(ColaboradorPagePolicy.DEFAULT_PAGE_SIZE);
		assertThat(pageable.getSort().getOrderFor("ordem").getDirection()).isEqualTo(Sort.Direction.ASC);
	}

	@Test
	void deveAceitarLimiteMaximoEMapearCampoExterno() {
		Pageable pageable = policy.criar(2, ColaboradorPagePolicy.MAX_PAGE_SIZE, "nome,desc");

		assertThat(pageable.getPageNumber()).isEqualTo(2);
		assertThat(pageable.getPageSize()).isEqualTo(100);
		assertThat(pageable.getSort().getOrderFor("nome").getDirection()).isEqualTo(Sort.Direction.DESC);
		assertThat(policy.camposOrdenacaoPermitidos()).contains("nome", "funcao", "ordem");
	}

	@Test
	void deveRejeitarPaginaTamanhoDirecaoEOrdenacaoForaDaAllowlist() {
		assertThatThrownBy(() -> policy.pageable(-1, 20, "ordem,asc"))
				.isInstanceOf(ColaboradorPaginacaoInvalidaException.class);
		assertThatThrownBy(() -> policy.pageable(0, 101, "ordem,asc"))
				.isInstanceOf(ColaboradorPaginacaoInvalidaException.class);
		assertThatThrownBy(() -> policy.pageable(0, 20, "id,desc"))
				.isInstanceOf(ColaboradorPaginacaoInvalidaException.class);
		assertThatThrownBy(() -> policy.pageable(0, 20, "nome,drop"))
				.isInstanceOf(ColaboradorPaginacaoInvalidaException.class);
	}
}
