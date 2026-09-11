package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.exception.NoticiaPaginacaoInvalidaException;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class NoticiaPagePolicyTest {

	private final NoticiaPagePolicy policy = new NoticiaPagePolicy();

	@Test
	void deveAplicarPadraoDeVinteItensEPublicacaoDescendente() {
		Pageable pageable = policy.pageable(null, null, null);

		assertThat(pageable.getPageNumber()).isZero();
		assertThat(pageable.getPageSize()).isEqualTo(NoticiaPagePolicy.DEFAULT_PAGE_SIZE);
		assertThat(pageable.getSort().getOrderFor("publicacao").getDirection())
				.isEqualTo(Sort.Direction.DESC);
	}

	@Test
	void deveAceitarLimiteMaximoEMapearCampoExterno() {
		Pageable pageable = policy.criar(2, NoticiaPagePolicy.MAX_PAGE_SIZE, "titulo,asc");

		assertThat(pageable.getPageNumber()).isEqualTo(2);
		assertThat(pageable.getPageSize()).isEqualTo(100);
		assertThat(pageable.getSort().getOrderFor("titulo").getDirection()).isEqualTo(Sort.Direction.ASC);
		assertThat(policy.camposOrdenacaoPermitidos()).contains("publicacao", "titulo", "ordem");
	}

	@Test
	void deveRejeitarPaginaTamanhoDirecaoEOrdenacaoForaDaAllowlist() {
		assertThatThrownBy(() -> policy.pageable(-1, 20, "publicacao,desc"))
				.isInstanceOf(NoticiaPaginacaoInvalidaException.class);
		assertThatThrownBy(() -> policy.pageable(0, 101, "publicacao,desc"))
				.isInstanceOf(NoticiaPaginacaoInvalidaException.class);
		assertThatThrownBy(() -> policy.pageable(0, 20, "id,desc"))
				.isInstanceOf(NoticiaPaginacaoInvalidaException.class);
		assertThatThrownBy(() -> policy.pageable(0, 20, "titulo,drop"))
				.isInstanceOf(NoticiaPaginacaoInvalidaException.class);
	}
}
