package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.FormatoConteudo;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import br.com.arqueatec.backend.exception.ConteudoNoticiaInvalidoException;
import br.com.arqueatec.backend.observability.CorrelationIdFilter;
import jakarta.servlet.FilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import br.com.arqueatec.backend.service.NoticiaService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Supplier;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Spec 026: formato do corpo, figuras vinculadas e proteção de imagens em uso (PostgreSQL real). */
@SpringBootTest
@ActiveProfiles("test")
class NoticiaConteudoRicoIT extends PostgresIntegrationTest {

	@Autowired
	private NoticiaService service;

	@Autowired
	private NoticiaRepository repository;

	@Autowired
	private ImagemRepository imagemRepository;

	@Autowired
	private UsuarioRepository usuarioRepository;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private CorrelationIdFilter correlationIdFilter;

	private Long autorId;
	private Imagem imagem;

	@BeforeEach
	void preparar() {
		jdbcTemplate.update("delete from tb_auditorias where ds_recurso = 'noticia'");
		jdbcTemplate.update("delete from tb_noticias");
		Usuario autor = usuarioRepository.saveAndFlush(Usuario.criar("rico-" + UUID.randomUUID() + "@example.com", "hash"));
		autorId = autor.getId();
		UUID publicId = UUID.randomUUID();
		imagem = imagemRepository.saveAndFlush(Imagem.criar(publicId, publicId + ".png", "image/png", 10, 800, 600,
				"b".repeat(64), autorId));
	}

	/** Executa a operação dentro do filtro de correlação, como numa requisição real (auditoria exige o ID). */
	private <T> T comCorrelacao(Supplier<T> operacao) {
		AtomicReference<T> resultado = new AtomicReference<>();
		AtomicReference<RuntimeException> falha = new AtomicReference<>();
		MockHttpServletRequest request = new MockHttpServletRequest();
		request.addHeader(CorrelationIdFilter.HEADER_NAME, UUID.randomUUID().toString());
		FilterChain chain = (servletRequest, servletResponse) -> {
			try {
				resultado.set(operacao.get());
			} catch (RuntimeException exception) {
				falha.set(exception);
			}
		};
		try {
			correlationIdFilter.doFilter(request, new MockHttpServletResponse(), chain);
		} catch (Exception exception) {
			throw new IllegalStateException(exception);
		}
		if (falha.get() != null) {
			throw falha.get();
		}
		return resultado.get();
	}

	private String documentoComFigura(UUID figura) {
		return "{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"Abertura\"}]},"
				+ "{\"type\":\"figura\",\"attrs\":{\"imagemPublicId\":\"" + figura + "\",\"alt\":\"Brigada\",\"legenda\":\"Campo\"}}]}";
	}

	@Test
	void noticiasExistentesFicamComoTextoPorPadrao() {
		Noticia noticia = repository.saveAndFlush(Noticia.criar(UUID.randomUUID(), "texto-legado", "tag", "Título",
				"Resumo", "Linha 1\nLinha 2", null, null, null, null, EstadoEditorial.RASCUNHO, 0, null));

		String formato = jdbcTemplate.queryForObject(
				"select ds_formato_conteudo from tb_noticias where id_noticia = ?", String.class, noticia.getId());
		assertThat(formato).isEqualTo("TEXTO");
	}

	@Test
	void deveGravarFigurasERecarregarComOFormato() {
		Noticia criada = comCorrelacao(() -> service.criar("rica-it", "tag", "Título", "Resumo",
				documentoComFigura(imagem.getPublicId()), FormatoConteudo.DOCUMENTO_V1, null, null, null, null, 0,
				EstadoEditorial.RASCUNHO, autorId));

		Noticia recarregada = repository.findByPublicId(criada.getPublicId()).orElseThrow();
		assertThat(recarregada.getFormatoConteudo()).isEqualTo(FormatoConteudo.DOCUMENTO_V1);
		assertThat(recarregada.getImagensConteudo()).hasSize(1);
		assertThat(recarregada.getImagensConteudo().get(0).getImagem().getPublicId()).isEqualTo(imagem.getPublicId());
		assertThat(repository.existeVinculoAtivoPorImagem(imagem.getId())).isTrue();
	}

	@Test
	void vinculoDeixaDeExistirAoRemoverFiguraOuExcluirNoticia() {
		Noticia criada = comCorrelacao(() -> service.criar("rica-remocao", "tag", "Título", "Resumo",
				documentoComFigura(imagem.getPublicId()), FormatoConteudo.DOCUMENTO_V1, null, null, null, null, 0,
				EstadoEditorial.RASCUNHO, autorId));

		comCorrelacao(() -> service.atualizar(criada.getPublicId(), criada.getVersao(), "rica-remocao", "tag", "Título",
				"Resumo", "Agora texto", FormatoConteudo.TEXTO, null, null, null, null, 0, EstadoEditorial.RASCUNHO,
				autorId));
		assertThat(repository.existeVinculoAtivoPorImagem(imagem.getId())).isFalse();
		Integer vinculos = jdbcTemplate.queryForObject("select count(*) from tb_noticia_imagens", Integer.class);
		assertThat(vinculos).isZero();
	}

	@Test
	void conteudoInvalidoNaoGravaNada() {
		assertThatThrownBy(() -> comCorrelacao(() -> service.criar("rica-invalida", "tag", "Título", "Resumo",
				"{\"type\":\"doc\",\"content\":[{\"type\":\"iframe\"}]}", FormatoConteudo.DOCUMENTO_V1, null, null, null,
				null, 0, EstadoEditorial.RASCUNHO, autorId)))
				.isInstanceOf(ConteudoNoticiaInvalidoException.class);
		assertThat(repository.findBySlugAndExcluidoEmIsNull("rica-invalida")).isEmpty();
	}

	@Test
	void bancoRecusaFormatoDesconhecido() {
		Noticia noticia = repository.saveAndFlush(Noticia.criar(UUID.randomUUID(), "check-formato", "tag", "Título",
				"Resumo", "Texto", null, null, null, null, EstadoEditorial.RASCUNHO, 0, null));

		assertThatThrownBy(() -> jdbcTemplate.update(
				"update tb_noticias set ds_formato_conteudo = 'HTML' where id_noticia = ?", noticia.getId()))
				.isInstanceOf(DataIntegrityViolationException.class);
	}
}
