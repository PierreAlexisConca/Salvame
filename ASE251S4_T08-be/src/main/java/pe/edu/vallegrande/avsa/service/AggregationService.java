package pe.edu.vallegrande.avsa.service;

import reactor.core.publisher.Flux;

import java.util.Map;

public interface AggregationService {

    /** Groups products by category with count, average price and accumulated stock. */
    Flux<Map<String, Object>> getProductsSummaryByCategory();

    /** Ranks active agrochemical manufacturers by product count and waiting days. */
    Flux<Map<String, Object>> getAgrochemicalsByManufacturer();
}
