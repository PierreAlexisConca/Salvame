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
import pe.edu.vallegrande.avsa.model.Product;
import pe.edu.vallegrande.avsa.service.ProductService;
import pe.edu.vallegrande.avsa.service.ProductTransferService;
import pe.edu.vallegrande.avsa.util.ExportFilters;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDate;
import java.util.Objects;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/productos")
@Tag(name = "Products API", description = "Reactive product management endpoints")
@RequiredArgsConstructor
public class ProductRest {

    private final ProductService productService;
    private final ProductTransferService transferService;

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "List all products", description = "Returns a reactive stream of every registered product")
    public Flux<Product> findAll() {
        return productService.findAll();
    }

    @GetMapping(value = "/state/{state}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "List products by state", description = "Filters products as active (true) or inactive (false)")
    public Flux<Product> findByState(@PathVariable("state") Boolean state) {
        return productService.findByState(state);
    }

    @GetMapping(value = "/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Find a product by ID", description = "Returns one product by its MongoDB ObjectId")
    public Mono<Product> findById(@PathVariable String id) {
        return productService.findById(id);
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a product", description = "Registers a new product, active by default")
    public Mono<Product> create(@RequestBody Product product) {
        return productService.create(product);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Update a product", description = "Updates an existing product and its updatedAt timestamp")
    public Mono<Product> update(@PathVariable String id, @RequestBody Product product) {
        return productService.update(id, product);
    }

    @PatchMapping(value = "/{id}/eliminar", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Soft-delete a product", description = "Sets active=false and deletedAt without removing the document")
    public Mono<Product> softDelete(@PathVariable String id) {
        return productService.softDelete(id);
    }

    @PatchMapping(value = "/{id}/restaurar", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Restore a product", description = "Sets active=true and restoredAt")
    public Mono<Product> restore(@PathVariable String id) {
        return productService.restore(id);
    }

    @PostMapping(value = "/import/excel", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Import products from Excel (.xlsx)",
            description = "Bulk load from an .xlsx file with headers (code, name, category, unitPrice, ...). "
                    + "Returns the total, imported and failed rows.")
    public Mono<ImportResult> importExcel(@RequestPart("file") FilePart file) {
        return importFile(file, transferService::importExcel);
    }

    @PostMapping(value = "/import/csv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Import products from CSV",
            description = "Bulk load from a CSV file with headers. Returns the import summary and per-row errors.")
    public Mono<ImportResult> importCsv(@RequestPart("file") FilePart file) {
        return importFile(file, transferService::importCsv);
    }

    @GetMapping(value = "/export/excel", produces = EXCEL_TYPE)
    @Operation(summary = "Export products to Excel (.xlsx)",
            description = "Optional filters: active, category, from and to (ISO creation date yyyy-MM-dd).")
    public Mono<ResponseEntity<byte[]>> exportExcel(
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return excel(transferService, filtered(active, category, from, to), "products.xlsx");
    }

    @GetMapping(value = "/export/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    @Operation(summary = "Export products to PDF",
            description = "Tabular report with a header. Optional filters: active, category, from and to.")
    public Mono<ResponseEntity<byte[]>> exportPdf(
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return pdf(transferService, filtered(active, category, from, to), "Product Report", "products.pdf");
    }

    private Flux<Product> filtered(Boolean active, String category, LocalDate from, LocalDate to) {
        return productService.findAll()
                .filter(product -> active == null || Objects.equals(product.getActive(), active))
                .filter(product -> category == null || category.equalsIgnoreCase(product.getCategory()))
                .filter(product -> ExportFilters.inRange(product.getCreatedAt(), from, to));
    }
}
