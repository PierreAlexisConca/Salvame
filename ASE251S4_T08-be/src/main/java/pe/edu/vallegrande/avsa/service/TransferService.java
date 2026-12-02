package pe.edu.vallegrande.avsa.service;

import pe.edu.vallegrande.avsa.dto.ImportResult;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

/**
 * Bulk import and export for a master entity.
 *
 * @param <T> document type (Agrochemical, Customer or Product)
 */
public interface TransferService<T> {

    Mono<ImportResult> importExcel(byte[] content);

    Mono<ImportResult> importCsv(byte[] content);

    Mono<byte[]> exportExcel(Flux<T> records);

    Mono<byte[]> exportPdf(Flux<T> records, String title);
}
