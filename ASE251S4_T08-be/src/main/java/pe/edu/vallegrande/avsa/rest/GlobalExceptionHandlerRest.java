package pe.edu.vallegrande.avsa.rest;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;
import pe.edu.vallegrande.avsa.exception.BusinessRuleException;
import pe.edu.vallegrande.avsa.exception.FileFormatException;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.exception.ValidationException;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/*
 * Translates service exceptions into meaningful HTTP responses. Without this advice
 * validation failures became 500s and services had to swallow errors to return 200.
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandlerRest {

    private static final String UNEXPECTED_ERROR = "An unexpected error occurred on the server.";
    private static final String UNKNOWN_ERROR = "Unknown error.";

    @ExceptionHandler(ResponseStatusException.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleResponseStatus(ResponseStatusException error) {
        return buildErrorResponse(error.getStatusCode().value(), error.getReason(), error);
    }

    @ExceptionHandler({IllegalArgumentException.class, ValidationException.class, FileFormatException.class})
    public Mono<ResponseEntity<Map<String, Object>>> handleBadRequest(RuntimeException error) {
        return buildErrorResponse(HttpStatus.BAD_REQUEST.value(), error.getMessage(), error);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleNotFound(ResourceNotFoundException error) {
        return buildErrorResponse(HttpStatus.NOT_FOUND.value(), error.getMessage(), error);
    }

    @ExceptionHandler({BusinessRuleException.class, IllegalStateException.class})
    public Mono<ResponseEntity<Map<String, Object>>> handleConflict(RuntimeException error) {
        return buildErrorResponse(HttpStatus.CONFLICT.value(), error.getMessage(), error);
    }

    @ExceptionHandler(RuntimeException.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleRuntime(RuntimeException error) {
        return buildErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR.value(), UNEXPECTED_ERROR, error);
    }

    @ExceptionHandler(Exception.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleUnexpected(Exception error) {
        return buildErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR.value(), UNEXPECTED_ERROR, error);
    }

    private Mono<ResponseEntity<Map<String, Object>>> buildErrorResponse(int status,
                                                                        String message,
                                                                        Exception origin) {
        if (status >= HttpStatus.INTERNAL_SERVER_ERROR.value()) {
            log.error("{} -> {}: {}", origin.getClass().getSimpleName(), status, message, origin);
        } else {
            log.warn("{} -> {}: {}", origin.getClass().getSimpleName(), status, message);
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", message != null ? message : UNKNOWN_ERROR);
        body.put("status", status);
        body.put("timestamp", LocalDateTime.now());

        return Mono.just(ResponseEntity.status(status).body(body));
    }
}
