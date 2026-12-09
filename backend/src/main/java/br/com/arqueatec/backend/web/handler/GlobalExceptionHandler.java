package br.com.arqueatec.backend.web.handler;

import br.com.arqueatec.backend.exception.BusinessException;
import br.com.arqueatec.backend.exception.ConteudoNoticiaInvalidoException;
import br.com.arqueatec.backend.exception.ColaboradorEstadoInvalidoException;
import br.com.arqueatec.backend.exception.ColaboradorImagemInvalidaException;
import br.com.arqueatec.backend.exception.ColaboradorPaginacaoInvalidaException;
import br.com.arqueatec.backend.exception.ColaboradorPublicacaoInvalidaException;
import br.com.arqueatec.backend.exception.ConflictException;
import br.com.arqueatec.backend.exception.ContatoEmailStateException;
import br.com.arqueatec.backend.exception.ContatoExportacaoLimiteException;
import br.com.arqueatec.backend.exception.ContatoRateLimitException;
import br.com.arqueatec.backend.exception.ContatoRejeitadoException;
import br.com.arqueatec.backend.exception.ImageCorruptedException;
import br.com.arqueatec.backend.exception.ImageDimensionsExceededException;
import br.com.arqueatec.backend.exception.ImageInUseException;
import br.com.arqueatec.backend.exception.ImageTooLargeException;
import br.com.arqueatec.backend.exception.ImageTypeUnsupportedException;
import br.com.arqueatec.backend.exception.NoticiaEstadoInvalidoException;
import br.com.arqueatec.backend.exception.NoticiaImagemInvalidaException;
import br.com.arqueatec.backend.exception.NoticiaPaginacaoInvalidaException;
import br.com.arqueatec.backend.exception.QueimadasDataUnavailableException;
import br.com.arqueatec.backend.exception.QueimadasRateLimitException;
import br.com.arqueatec.backend.exception.QueimadasResponseLimitExceededException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.observability.CorrelationIdFilter;
import br.com.arqueatec.backend.security.InvalidCredentialsException;
import br.com.arqueatec.backend.security.InvalidRefreshTokenException;
import br.com.arqueatec.backend.security.LoginRateLimitExceededException;
import br.com.arqueatec.backend.web.dto.FieldError;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.http.converter.HttpMessageNotWritableException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.net.URI;
import java.time.Instant;
import java.util.List;

/** Converte falhas de borda e regras conhecidas no contrato Problem Details da API. */
@RestControllerAdvice
public class GlobalExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<ProblemDetail> handleMethodArgumentNotValid(
			MethodArgumentNotValidException exception, HttpServletRequest request) {
		List<FieldError> fieldErrors = exception.getBindingResult().getFieldErrors().stream()
				.map(error -> new FieldError(error.getField(), safeValidationMessage(error.getDefaultMessage())))
				.toList();
		return problem(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "A requisição contém dados inválidos.", request,
				fieldErrors);
	}

	@ExceptionHandler({
			ConstraintViolationException.class,
			HandlerMethodValidationException.class,
			MissingServletRequestParameterException.class,
			MissingServletRequestPartException.class,
			MethodArgumentTypeMismatchException.class,
			HttpMessageNotReadableException.class
	})
	public ResponseEntity<ProblemDetail> handleBadRequest(Exception exception, HttpServletRequest request) {
		return problem(HttpStatus.BAD_REQUEST, "BAD_REQUEST", "A requisição não pôde ser processada.", request, List.of());
	}

	@ExceptionHandler(ResourceNotFoundException.class)
	public ResponseEntity<ProblemDetail> handleNotFound(ResourceNotFoundException exception, HttpServletRequest request) {
		return problem(HttpStatus.NOT_FOUND, exception.getCode(), exception.getMessage(), request, List.of());
	}

	@ExceptionHandler({NoHandlerFoundException.class, NoResourceFoundException.class})
	public ResponseEntity<ProblemDetail> handleMissingEndpoint(Exception exception, HttpServletRequest request) {
		return problem(HttpStatus.NOT_FOUND, "ENDPOINT_NOT_FOUND", "O recurso solicitado não foi encontrado.", request, List.of());
	}

	@ExceptionHandler(ConflictException.class)
	public ResponseEntity<ProblemDetail> handleConflict(ConflictException exception, HttpServletRequest request) {
		return problem(HttpStatus.CONFLICT, exception.getCode(), exception.getMessage(), request, List.of());
	}

	@ExceptionHandler({NoticiaEstadoInvalidoException.class, NoticiaImagemInvalidaException.class,
			NoticiaPaginacaoInvalidaException.class, ColaboradorEstadoInvalidoException.class,
			ColaboradorImagemInvalidaException.class, ColaboradorPaginacaoInvalidaException.class,
			ColaboradorPublicacaoInvalidaException.class})
	public ResponseEntity<ProblemDetail> handleNoticiaBadRequest(BusinessException exception,
			HttpServletRequest request) {
		return problem(HttpStatus.BAD_REQUEST, exception.getCode(), exception.getMessage(), request, List.of());
	}

	@ExceptionHandler(ImageInUseException.class)
	public ResponseEntity<ProblemDetail> handleImageInUse(ImageInUseException exception,
			HttpServletRequest request) {
		return problem(HttpStatus.CONFLICT, exception.getCode(), exception.getMessage(), request, List.of());
	}

	@ExceptionHandler(ImageDimensionsExceededException.class)
	public ResponseEntity<ProblemDetail> handleImageDimensions(ImageDimensionsExceededException exception,
			HttpServletRequest request) {
		return problem(HttpStatus.BAD_REQUEST, exception.getCode(), exception.getMessage(), request, List.of());
	}

	@ExceptionHandler(ImageTooLargeException.class)
	public ResponseEntity<ProblemDetail> handleImageTooLarge(ImageTooLargeException exception,
			HttpServletRequest request) {
		return problem(HttpStatus.PAYLOAD_TOO_LARGE, exception.getCode(), exception.getMessage(), request, List.of());
	}

	@ExceptionHandler({ImageTypeUnsupportedException.class, ImageCorruptedException.class})
	public ResponseEntity<ProblemDetail> handleImageContent(BusinessException exception,
			HttpServletRequest request) {
		return problem(HttpStatus.UNSUPPORTED_MEDIA_TYPE, exception.getCode(), exception.getMessage(), request, List.of());
	}

	@ExceptionHandler(BusinessException.class)
	public ResponseEntity<ProblemDetail> handleBusiness(BusinessException exception, HttpServletRequest request) {
		return problem(HttpStatus.UNPROCESSABLE_ENTITY, exception.getCode(), exception.getMessage(), request, List.of());
	}

	/** Documento editorial rejeitado (spec 026): 400 com o caminho de cada campo, sem ecoar o conteúdo. */
	@ExceptionHandler(ConteudoNoticiaInvalidoException.class)
	public ResponseEntity<ProblemDetail> handleConteudoNoticiaInvalido(ConteudoNoticiaInvalidoException exception,
			HttpServletRequest request) {
		List<FieldError> fieldErrors = exception.getCampos().stream()
				.map(campo -> new FieldError(campo.campo(), campo.mensagem()))
				.toList();
		return problem(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", exception.getMessage(), request, fieldErrors);
	}

	@ExceptionHandler(ContatoExportacaoLimiteException.class)
	public ResponseEntity<ProblemDetail> handleContactExportLimit(ContatoExportacaoLimiteException exception,
			HttpServletRequest request) {
		ResponseEntity<ProblemDetail> base = problem(HttpStatus.UNPROCESSABLE_ENTITY, exception.getCode(),
				exception.getMessage(), request, List.of());
		ProblemDetail detail = base.getBody();
		detail.setProperty("limite", exception.getLimite());
		detail.setProperty("encontrados", exception.getEncontrados());
		return base;
	}

	@ExceptionHandler({ContatoRejeitadoException.class, ContatoEmailStateException.class})
	public ResponseEntity<ProblemDetail> handleContactBadRequest(BusinessException exception, HttpServletRequest request) {
		return problem(HttpStatus.BAD_REQUEST, exception.getCode(), exception.getMessage(), request, List.of());
	}

	@ExceptionHandler(ContatoRateLimitException.class)
	public ResponseEntity<ProblemDetail> handleContactRateLimit(ContatoRateLimitException exception, HttpServletRequest request) {
		return problem(HttpStatus.TOO_MANY_REQUESTS, exception.getCode(), exception.getMessage(), request, List.of());
	}

	@ExceptionHandler({InvalidCredentialsException.class, InvalidRefreshTokenException.class})
	public ResponseEntity<ProblemDetail> handleAuthenticationFailure(Exception exception, HttpServletRequest request) {
		return problem(HttpStatus.UNAUTHORIZED, "AUTHENTICATION_FAILED", "Autenticação inválida.", request, List.of());
	}

	@ExceptionHandler(LoginRateLimitExceededException.class)
	public ResponseEntity<ProblemDetail> handleRateLimit(LoginRateLimitExceededException exception,
			HttpServletRequest request) {
		return problem(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMIT_EXCEEDED",
				"Muitas tentativas. Tente novamente mais tarde.", request, List.of());
	}

	@ExceptionHandler(IllegalArgumentException.class)
	public ResponseEntity<ProblemDetail> handleIllegalArgument(IllegalArgumentException exception,
			HttpServletRequest request) {
		return problem(HttpStatus.BAD_REQUEST, "INVALID_PARAMETER", exception.getMessage(), request, List.of());
	}

	@ExceptionHandler(QueimadasDataUnavailableException.class)
	public ResponseEntity<ProblemDetail> handleQueimadasDataUnavailable(QueimadasDataUnavailableException exception,
			HttpServletRequest request) {
		return problem(HttpStatus.SERVICE_UNAVAILABLE, exception.getCode(), exception.getMessage(), request, List.of());
	}

	@ExceptionHandler(QueimadasResponseLimitExceededException.class)
	public ResponseEntity<ProblemDetail> handleQueimadasPayloadLimit(QueimadasResponseLimitExceededException exception,
			HttpServletRequest request) {
		return problem(HttpStatus.PAYLOAD_TOO_LARGE, exception.getCode(), exception.getMessage(), request, List.of());
	}

	@ExceptionHandler(QueimadasRateLimitException.class)
	public ResponseEntity<ProblemDetail> handleQueimadasRateLimit(QueimadasRateLimitException exception,
			HttpServletRequest request) {
		ResponseEntity<ProblemDetail> base = problem(HttpStatus.TOO_MANY_REQUESTS, exception.getCode(),
				exception.getMessage(), request, List.of());
		return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
				.header("Retry-After", String.valueOf(exception.getRetryAfterSeconds()))
				.contentType(MediaType.APPLICATION_PROBLEM_JSON)
				.body(base.getBody());
	}

	@ExceptionHandler(HttpMessageNotWritableException.class)
	public ResponseEntity<ProblemDetail> handleHttpMessageNotWritable(
			HttpMessageNotWritableException exception, HttpServletRequest request) {
		String correlationId = correlationId(request);
		Throwable rootCause = exception.getRootCause() != null ? exception.getRootCause() : exception;
		String rootMsg = rootCause.getMessage() != null ? rootCause.getMessage() : "";
		if (rootCause instanceof java.io.IOException || rootMsg.contains("Broken pipe")
				|| rootMsg.contains("Connection reset") || rootCause.getClass().getSimpleName().contains("ClientAbort")) {
			log.info("Conexão cliente encerrada prematuramente durante escrita HTTP: correlationId={}, causa={}",
					correlationId, rootCause.getClass().getSimpleName());
			return null;
		}
		log.error("Falha ao serializar mensagem HTTP: tipo={}, correlationId={}, causa={}",
				exception.getClass().getName(), correlationId, rootMsg, exception);
		return problem(HttpStatus.INTERNAL_SERVER_ERROR, "SERIALIZATION_ERROR",
				"Falha na serialização da resposta.", request, List.of());
	}

	@ExceptionHandler(Exception.class)
	public ResponseEntity<ProblemDetail> handleUnexpected(Exception exception, HttpServletRequest request) {
		String correlationId = correlationId(request);
		log.error("Falha interna não tratada: tipo={}, correlationId={}, msg={}",
				exception.getClass().getName(), correlationId, exception.getMessage(), exception);
		return problem(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Ocorreu um erro interno.", request, List.of());
	}

	private ResponseEntity<ProblemDetail> problem(
			HttpStatus status,
			String code,
			String message,
			HttpServletRequest request,
			List<FieldError> fieldErrors) {
		String correlationId = correlationId(request);
		ProblemDetail detail = ProblemDetail.forStatusAndDetail(status, message);
		detail.setType(URI.create("urn:arqueatec:problem:" + code.toLowerCase()));
		detail.setTitle(titleFor(status));
		detail.setProperty("code", code);
		detail.setProperty("message", message);
		detail.setProperty("timestamp", Instant.now());
		detail.setProperty("path", request.getRequestURI());
		detail.setProperty("correlationId", correlationId);
		detail.setProperty("fieldErrors", fieldErrors);
		return ResponseEntity.status(status)
				.contentType(MediaType.APPLICATION_PROBLEM_JSON)
				.body(detail);
	}

	private static String titleFor(HttpStatus status) {
		return switch (status) {
			case BAD_REQUEST -> "Requisição inválida";
			case UNAUTHORIZED -> "Não autenticado";
			case FORBIDDEN -> "Acesso negado";
			case NOT_FOUND -> "Recurso não encontrado";
			case CONFLICT -> "Conflito";
			case TOO_MANY_REQUESTS -> "Limite de tentativas excedido";
			case UNPROCESSABLE_ENTITY -> "Regra de negócio não atendida";
			default -> "Erro interno";
		};
	}

	private static String safeValidationMessage(String message) {
		return message == null || message.isBlank() ? "Valor inválido." : message;
	}

	private static String correlationId(HttpServletRequest request) {
		String propagatedId = MDC.get(CorrelationIdFilter.HEADER_NAME);
		return propagatedId == null ? request.getHeader(CorrelationIdFilter.HEADER_NAME) : propagatedId;
	}
}
