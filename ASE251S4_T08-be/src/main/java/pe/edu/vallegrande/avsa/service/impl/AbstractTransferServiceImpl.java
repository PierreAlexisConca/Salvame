package pe.edu.vallegrande.avsa.service.impl;

import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import pe.edu.vallegrande.avsa.dto.ImportResult;
import pe.edu.vallegrande.avsa.exception.RowImportException;
import pe.edu.vallegrande.avsa.exception.ValidationException;
import pe.edu.vallegrande.avsa.model.ImportableDocument;
import pe.edu.vallegrande.avsa.service.TransferService;
import pe.edu.vallegrande.avsa.util.CsvUtils;
import pe.edu.vallegrande.avsa.util.ExcelUtils;
import pe.edu.vallegrande.avsa.util.PdfUtils;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.Callable;

/*
 * Shared import/export orchestration for master data. Subclasses only describe the
 * columns and the row mapping; parsing happens on boundedElastic, rows are validated
 * individually, and failures are reported without aborting the whole batch.
 */
public abstract class AbstractTransferServiceImpl<T extends ImportableDocument>
        implements TransferService<T> {

    private static final int FIRST_DATA_ROW = 2;
    private static final int NO_ROW = 0;

    private static final List<DateTimeFormatter> DATE_FORMATS = List.of(
            DateTimeFormatter.ISO_LOCAL_DATE,
            DateTimeFormatter.ofPattern("dd/MM/yyyy"));

    @Override
    public Mono<ImportResult> importExcel(byte[] content) {
        return parse(() -> ExcelUtils.read(content), "EXCEL");
    }

    @Override
    public Mono<ImportResult> importCsv(byte[] content) {
        return parse(() -> CsvUtils.read(content), "CSV");
    }

    @Override
    public Mono<byte[]> exportExcel(Flux<T> records) {
        return records.map(this::toRowList)
                .collectList()
                .flatMap(rows -> Mono.fromCallable(
                                () -> ExcelUtils.write(entityName(), headers(), rows))
                        .subscribeOn(Schedulers.boundedElastic()));
    }

    @Override
    public Mono<byte[]> exportPdf(Flux<T> records, String title) {
        return records.map(this::toRowList)
                .collectList()
                .flatMap(rows -> Mono.fromCallable(
                                () -> PdfUtils.write(title, entityName(), headers(), rows))
                        .subscribeOn(Schedulers.boundedElastic()));
    }

    private Mono<ImportResult> parse(Callable<List<Map<String, String>>> parser, String format) {
        return Mono.fromCallable(parser)
                .subscribeOn(Schedulers.boundedElastic())
                .flatMap(rows -> processImportRows(rows, format));
    }

    private Mono<ImportResult> processImportRows(List<Map<String, String>> rows, String format) {
        if (rows.isEmpty()) {
            return Mono.just(emptyResult(format));
        }
        return importAllRows(rows)
                .map(outcomes -> buildResult(rows.size(), outcomes, format));
    }

    private Mono<List<RowOutcome>> importAllRows(List<Map<String, String>> rows) {
        return Flux.range(0, rows.size())
                .concatMap(index -> importRow(rows.get(index), index + FIRST_DATA_ROW))
                .collectList();
    }

    private ImportResult emptyResult(String format) {
        ImportResult result = newResult(format);
        result.failed(NO_ROW, "The file contains no data rows.");
        return result;
    }

    private Mono<RowOutcome> importRow(Map<String, String> row, int rowNumber) {
        T entity;
        try {
            entity = fromRow(row, rowNumber);
        } catch (ValidationException | IllegalArgumentException | DateTimeParseException error) {
            return Mono.just(RowOutcome.failed(rowNumber, describe(error, rowNumber)));
        } catch (RuntimeException unexpected) {
            return Mono.error(unexpectedFailure(rowNumber, unexpected));
        }
        return persist(entity)
                .map(saved -> RowOutcome.success())
                .onErrorResume(error -> handlePersistenceFailure(rowNumber, error));
    }

    private Mono<RowOutcome> handlePersistenceFailure(int rowNumber, Throwable error) {
        if (isExpectedFailure(error)) {
            return Mono.just(RowOutcome.failed(rowNumber, describe(error, rowNumber)));
        }
        return Mono.error(unexpectedFailure(rowNumber, error));
    }

    private static boolean isExpectedFailure(Throwable error) {
        return error instanceof ValidationException
                || error instanceof IllegalArgumentException
                || error instanceof DateTimeParseException;
    }

    private static RowImportException unexpectedFailure(int rowNumber, Throwable error) {
        return new RowImportException(rowNumber, message(error), error);
    }

    private String describe(Throwable error, int rowNumber) {
        return "Row " + rowNumber + ": " + message(error);
    }

    private ImportResult buildResult(int totalRows, List<RowOutcome> outcomes, String format) {
        ImportResult result = newResult(format);
        result.setTotalRows(totalRows);
        for (RowOutcome outcome : outcomes) {
            if (outcome.imported()) {
                result.imported();
            } else {
                result.failed(outcome.row(), outcome.message());
            }
        }
        result.setSuccess(result.getFailed() == 0);
        return result;
    }

    private ImportResult newResult(String format) {
        ImportResult result = new ImportResult();
        result.setEntity(entityName());
        result.setFormat(format);
        return result;
    }

    private List<String> toRowList(T entity) {
        List<String> values = new ArrayList<>(headers().size());
        for (String header : headers()) {
            values.add(value(entity, header));
        }
        return values;
    }

    protected abstract ReactiveMongoRepository<T, String> repository();

    protected abstract String entityName();

    protected abstract List<String> headers();

    protected abstract String value(T entity, String header);

    protected abstract T fromRow(Map<String, String> row, int rowNumber);

    protected Mono<T> persist(T entity) {
        entity.setId(null);
        entity.setUpdatedAt(null);
        entity.setDeletedAt(null);
        entity.setRestoredAt(null);
        return repository().save(entity);
    }

    protected static String required(Map<String, String> row, String key) {
        String value = row.get(key);
        if (value == null || value.isBlank()) {
            throw new ValidationException("The field '" + key + "' is required.");
        }
        return value.trim();
    }

    protected static String optional(Map<String, String> row, String key) {
        String value = row.get(key);
        return value == null || value.isBlank() ? null : value.trim();
    }

    protected static LocalDate parseDate(String value, String key) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String clean = value.trim();
        for (DateTimeFormatter format : DATE_FORMATS) {
            Optional<LocalDate> parsed = tryParseDate(clean, format);
            if (parsed.isPresent()) {
                return parsed.get();
            }
        }
        throw new ValidationException(
                "The field '" + key + "' is not a valid date (use yyyy-MM-dd). Value: " + clean);
    }

    private static Optional<LocalDate> tryParseDate(String text, DateTimeFormatter format) {
        try {
            return Optional.of(LocalDate.parse(text, format));
        } catch (DateTimeParseException error) {
            return Optional.empty();
        }
    }

    protected static BigDecimal parseDecimal(String value, String key) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            BigDecimal decimal = new BigDecimal(value.trim());
            if (decimal.signum() < 0) {
                throw new ValidationException("The field '" + key + "' cannot be negative.");
            }
            return decimal;
        } catch (NumberFormatException error) {
            throw new ValidationException(
                    "The field '" + key + "' must be numeric. Value: " + value.trim(), error);
        }
    }

    protected static Integer parseInteger(String value, String key, Integer defaultValue) {
        if (value == null || value.isBlank()) {
            return defaultValue;
        }
        try {
            int number = Integer.parseInt(value.trim());
            if (number < 0) {
                throw new ValidationException("The field '" + key + "' cannot be negative.");
            }
            return number;
        } catch (NumberFormatException error) {
            throw new ValidationException(
                    "The field '" + key + "' must be an integer. Value: " + value.trim(), error);
        }
    }

    protected static Boolean parseBoolean(String value, Boolean defaultValue) {
        if (value == null || value.isBlank()) {
            return defaultValue;
        }
        return switch (value.trim().toLowerCase(Locale.ROOT)) {
            case "true", "1", "si", "sí", "yes", "a", "activo", "active" -> Boolean.TRUE;
            case "false", "0", "no", "i", "inactivo", "inactive" -> Boolean.FALSE;
            default -> throw new ValidationException(
                    "The boolean field must be true/false (or 1/0). Value: " + value.trim());
        };
    }

    protected static String nullToEmpty(String value) {
        return value == null ? "" : value;
    }

    private static String message(Throwable error) {
        String text = error.getMessage();
        return text == null || text.isBlank() ? error.getClass().getSimpleName() : text;
    }

    private record RowOutcome(boolean imported, int row, String message) {
        static RowOutcome success() {
            return new RowOutcome(true, NO_ROW, null);
        }

        static RowOutcome failed(int row, String message) {
            return new RowOutcome(false, row, message);
        }
    }

    protected static LocalDateTime now() {
        return LocalDateTime.now();
    }
}
