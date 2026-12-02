package pe.edu.vallegrande.avsa.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.avsa.service.AggregationService;
import reactor.core.publisher.Flux;

import java.util.Map;

@RestController
@RequestMapping("/v1/api/aggregations")
@CrossOrigin(originPatterns = "*")
@Tag(name = "Aggregations API", description = "MongoDB aggregation pipelines")
@RequiredArgsConstructor
public class AggregationRest {

    private final AggregationService aggregationService;

    @GetMapping(value = "/productos/por-categoria", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
        summary = "Product summary by category",
        description = """
            Aggregation over the 'products' collection. Groups by category and computes:
            - totalProducts: number of products in the category
            - averagePrice: mean unit price (Decimal128 converted to Double)
            - totalStock: accumulated available stock
            Results are ordered by totalStock descending.
            """
    )
    public Flux<Map<String, Object>> getProductsSummaryByCategory() {
        return aggregationService.getProductsSummaryByCategory();
    }

    @GetMapping(value = "/agroquimicos/por-fabricante", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(
        summary = "Ranking of active agrochemical manufacturers",
        description = """
            Aggregation over the 'agrochemicals' collection. Filters active records, groups
            by manufacturer and computes:
            - totalProducts: number of agrochemicals per manufacturer
            - categories: distinct managed categories
            - averageWaitingDays: mean SENASA waiting period
            Results are ordered by totalProducts descending.
            """
    )
    public Flux<Map<String, Object>> getAgrochemicalsByManufacturer() {
        return aggregationService.getAgrochemicalsByManufacturer();
    }
}
