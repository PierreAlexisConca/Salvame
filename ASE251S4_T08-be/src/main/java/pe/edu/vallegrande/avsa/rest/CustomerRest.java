package pe.edu.vallegrande.avsa.rest;

import static pe.edu.vallegrande.avsa.util.ExportResponseUtils.EXCEL_TYPE;
import static pe.edu.vallegrande.avsa.util.ExportResponseUtils.excel;
import static pe.edu.vallegrande.avsa.util.ExportResponseUtils.pdf;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.avsa.dto.ImportResult;
import pe.edu.vallegrande.avsa.model.Customer;
import pe.edu.vallegrande.avsa.service.CustomerService;
import pe.edu.vallegrande.avsa.service.CustomerTransferService;
import pe.edu.vallegrande.avsa.util.ExportFilters;
import pe.edu.vallegrande.avsa.util.FilePartUtils;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDate;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/v1/api/customer")
@Tag(name = "Customer API", description = "Customer master data with reactive import and export")
@RequiredArgsConstructor
public class CustomerRest {

    private final CustomerService customerService;
    private final CustomerTransferService transferService;

    @GetMapping
    public Flux<Customer> findAll() {
        return customerService.findAll();
    }

    @GetMapping("/state/{state}")
    public Flux<Customer> findByState(@PathVariable String state) {
        return customerService.findByState(state);
    }

    @GetMapping("/{id}")
    public Mono<Customer> findById(@PathVariable String id) {
        return customerService.findById(id);
    }

    @PostMapping
    public Mono<Customer> save(@RequestBody Customer customer) {
        return customerService.save(customer);
    }

    @PutMapping("/{id}")
    public Mono<Customer> update(@PathVariable String id, @RequestBody Customer customer) {
        return customerService.update(id, customer);
    }

    @PatchMapping("/delete/{id}")
    public Mono<Customer> delete(@PathVariable String id) {
        return customerService.delete(id);
    }

    @PatchMapping("/restore/{id}")
    public Mono<Customer> restore(@PathVariable String id) {
        return customerService.restore(id);
    }

    @PostMapping(value = "/import/excel", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Import customers from Excel (.xlsx)",
            description = "Bulk load from an .xlsx file with headers (code, businessName, taxId, ...). "
                    + "Returns the total, imported and failed rows.")
    public Mono<ImportResult> importExcel(@RequestPart("file") FilePart file) {
        return FilePartUtils.readBytes(file).flatMap(transferService::importExcel);
    }

    @PostMapping(value = "/import/csv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Import customers from CSV",
            description = "Bulk load from a CSV file with headers. Returns the import summary and per-row errors.")
    public Mono<ImportResult> importCsv(@RequestPart("file") FilePart file) {
        return FilePartUtils.readBytes(file).flatMap(transferService::importCsv);
    }

    @GetMapping(value = "/export/excel", produces = EXCEL_TYPE)
    @Operation(summary = "Export customers to Excel (.xlsx)",
            description = "Optional filters: active, from and to (ISO creation date yyyy-MM-dd).")
    public Mono<ResponseEntity<byte[]>> exportExcel(
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return excel(transferService, filtered(active, from, to), "customers.xlsx");
    }

    @GetMapping(value = "/export/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    @Operation(summary = "Export customers to PDF",
            description = "Tabular report with a header. Optional filters: active, from and to.")
    public Mono<ResponseEntity<byte[]>> exportPdf(
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return pdf(transferService, filtered(active, from, to), "Customer Report", "customers.pdf");
    }

    private Flux<Customer> filtered(Boolean active, LocalDate from, LocalDate to) {
        return customerService.findAll()
                .filter(customer -> active == null
                        || (active ? Customer.STATE_ACTIVE : Customer.STATE_INACTIVE)
                        .equalsIgnoreCase(customer.getState()))
                .filter(customer -> ExportFilters.inRange(customer.getCreatedAt(), from, to));
    }
}
