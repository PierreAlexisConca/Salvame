package pe.edu.vallegrande.avsa.util;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import pe.edu.vallegrande.avsa.service.TransferService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public final class ExportResponseUtils {

    public static final String EXCEL_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    public static final MediaType EXCEL_MEDIA_TYPE = MediaType.parseMediaType(EXCEL_TYPE);

    private ExportResponseUtils() {
    }

    public static <T> Mono<ResponseEntity<byte[]>> excel(TransferService<T> service,
                                                        Flux<T> records,
                                                        String filename) {
        return service.exportExcel(records)
                .map(body -> attachment(body, filename, EXCEL_MEDIA_TYPE));
    }

    public static <T> Mono<ResponseEntity<byte[]>> pdf(TransferService<T> service,
                                                       Flux<T> records,
                                                       String title,
                                                       String filename) {
        return service.exportPdf(records, title)
                .map(body -> attachment(body, filename, MediaType.APPLICATION_PDF));
    }

    public static ResponseEntity<byte[]> attachment(byte[] body, String filename, MediaType type) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(type)
                .body(body);
    }
}
