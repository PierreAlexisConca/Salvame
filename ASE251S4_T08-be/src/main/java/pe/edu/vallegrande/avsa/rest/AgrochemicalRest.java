package pe.edu.vallegrande.avsa.rest;

import static pe.edu.vallegrande.avsa.util.ExportResponseUtils.EXCEL_TYPE;
import static pe.edu.vallegrande.avsa.util.ExportResponseUtils.excel;
import static pe.edu.vallegrande.avsa.util.ExportResponseUtils.pdf;
import static pe.edu.vallegrande.avsa.util.ImportRequestUtils.importFile;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.avsa.dto.ImportResult;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.model.Agrochemical;
import pe.edu.vallegrande.avsa.model.Agrochemical.AgrochemicalCategory;
import pe.edu.vallegrande.avsa.service.AgrochemicalService;
import pe.edu.vallegrande.avsa.service.AgrochemicalTransferService;
import pe.edu.vallegrande.avsa.util.ExportFilters;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDate;
import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/v1/api/agrochemicals")
@CrossOrigin(originPatterns = "*")
@Tag(name = "Agrochemicals API", description = "Agrochemical catalog endpoints - Reactive WebFlux")
@RequiredArgsConstructor
public class AgrochemicalRest {

    private static final String ACTIVE = "active";
    private static final String DELETED_AT = "deletedAt";
    private static final String RESTORED_AT = "restoredAt";

    private final AgrochemicalService service;
    private final AgrochemicalTransferService transferService;

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "List all agrochemicals", description = "Returns every agrochemical, active and inactive")
    public Flux<Agrochemical> findAll() {
        return service.findAll();
    }

    @GetMapping(value = "/active", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "List active agrochemicals", description = "Returns only active agrochemicals")
    public Flux<Agrochemical> findAllActive() {
        return service.findAllActive();
    }

    @GetMapping(value = "/inactive", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "List inactive agrochemicals", description = "Returns only inactive agrochemicals")
    public Flux<Agrochemical> findAllInactive() {
        return service.findAllInactive();
    }

    @GetMapping(value = "/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Get an agrochemical by ID", description = "Returns one agrochemical by its ID")
    public Mono<Agrochemical> findById(@PathVariable String id) {
        return service.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "Agrochemical not found with ID: " + id)));
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create an agrochemical", description = "Registers a new agrochemical")
    public Mono<Agrochemical> create(@RequestBody Agrochemical agrochemical) {
        return service.create(agrochemical);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Update an agrochemical", description = "Updates an existing agrochemical")
    public Mono<Agrochemical> update(@PathVariable String id, @RequestBody Agrochemical agrochemical) {
        return service.update(id, agrochemical);
    }

    @PatchMapping(value = "/{id}/delete", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Soft-delete an agrochemical", description = "Deactivates an agrochemical without removing the document")
    public Mono<Map<String, Object>> delete(@PathVariable String id) {
        return service.delete(id)
                .map(deleted -> {
                    Map<String, Object> response = new java.util.HashMap<>();
                    response.put("message", "Agrochemical deactivated successfully");
                    response.put("id", deleted.getId());
                    response.put(ACTIVE, deleted.getActive());
                    response.put(DELETED_AT, String.valueOf(deleted.getDeletedAt()));
                    return response;
                });
    }

    @PatchMapping(value = "/{id}/restore", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Restore an agrochemical", description = "Reactivates a previously deactivated agrochemical")
    public Mono<Map<String, Object>> restore(@PathVariable String id) {
        return service.restore(id)
                .map(restored -> {
                    Map<String, Object> response = new java.util.HashMap<>();
                    response.put("message", "Agrochemical restored successfully");
                    response.put("id", restored.getId());
                    response.put(ACTIVE, restored.getActive());
                    response.put(RESTORED_AT, String.valueOf(restored.getRestoredAt()));
                    return response;
                });
    }

    @PostMapping(value = "/import/excel", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Import agrochemicals from Excel (.xlsx)",
            description = "Bulk load from an .xlsx file with headers (commercialName, activeIngredient, category, ...). "
                    + "Returns the total, imported and failed rows.")
    public Mono<ImportResult> importExcel(@RequestPart("file") FilePart file) {
        return importFile(file, transferService::importExcel);
    }

    @PostMapping(value = "/import/csv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Import agrochemicals from CSV",
            description = "Bulk load from a CSV file with headers. Returns the import summary and per-row errors.")
    public Mono<ImportResult> importCsv(@RequestPart("file") FilePart file) {
        return importFile(file, transferService::importCsv);
    }

    @GetMapping(value = "/export/excel", produces = EXCEL_TYPE)
    @Operation(summary = "Export agrochemicals to Excel (.xlsx)",
            description = "Optional filters: active, category, from and to (ISO creation date yyyy-MM-dd).")
    public Mono<ResponseEntity<byte[]>> exportExcel(
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) AgrochemicalCategory category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return excel(transferService, filtered(active, category, from, to), "agrochemicals.xlsx");
    }

    @GetMapping(value = "/export/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    @Operation(summary = "Export agrochemicals to PDF",
            description = "Tabular report with a header. Optional filters: active, category, from and to.")
    public Mono<ResponseEntity<byte[]>> exportPdf(
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) AgrochemicalCategory category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return pdf(transferService, filtered(active, category, from, to), "Agrochemical Report", "agrochemicals.pdf");
    }

    private Flux<Agrochemical> filtered(Boolean active, AgrochemicalCategory category, LocalDate from, LocalDate to) {
        return service.findAll()
                .filter(agrochemical -> active == null || Objects.equals(agrochemical.getActive(), active))
                .filter(agrochemical -> category == null || agrochemical.getCategory() == category)
                .filter(agrochemical -> ExportFilters.inRange(agrochemical.getCreatedAt(), from, to));
    }
}
