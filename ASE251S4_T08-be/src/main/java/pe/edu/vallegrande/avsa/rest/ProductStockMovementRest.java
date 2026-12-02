package pe.edu.vallegrande.avsa.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.avsa.dto.ProductStockMovementRequest;
import pe.edu.vallegrande.avsa.dto.ProductStockMovementResponse;
import pe.edu.vallegrande.avsa.service.ProductStockMovementService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/v1/api/stock-movements")
@CrossOrigin(originPatterns = "*")
@RequiredArgsConstructor
@Tag(name = "Stock Movements API",
        description = "Transactional inventory movements in SQL Server with product stock updates in MongoDB")
public class ProductStockMovementRest {

    private final ProductStockMovementService movementService;

    @PostMapping(value = "/in", consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(
            summary = "Record a stock inbound movement (IN)",
            description = """
                    Registers an inbound movement and adds its quantity to the product stock in MongoDB.

                    Example body:
                    {
                      "productId": "<product ObjectId>",
                      "quantity": 20,
                      "movementDate": "2026-09-24",
                      "reason": "PURCHASE",
                      "warehouse": "Central Warehouse",
                      "responsible": "Ana Torres",
                      "remarks": "Supplier purchase"
                    }
                    """
    )
    public Mono<ProductStockMovementResponse> recordStockIn(@RequestBody ProductStockMovementRequest request) {
        return movementService.recordStockIn(request);
    }

    @PostMapping(value = "/out", consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(
            summary = "Record a stock outbound movement (OUT)",
            description = """
                    Registers an outbound movement and subtracts its quantity from the product stock in MongoDB.
                    Available stock is validated before decreasing.

                    Example body:
                    {
                      "productId": "<product ObjectId>",
                      "quantity": 5,
                      "movementDate": "2026-09-24",
                      "reason": "SALE",
                      "warehouse": "Central Warehouse",
                      "responsible": "Ana Torres",
                      "remarks": "Counter sale"
                    }
                    """
    )
    public Mono<ProductStockMovementResponse> recordStockOut(@RequestBody ProductStockMovementRequest request) {
        return movementService.recordStockOut(request);
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "List all active movements",
            description = "Returns active stock movements from newest to oldest.")
    public Flux<ProductStockMovementResponse> findAll() {
        return movementService.findAll();
    }

    @GetMapping(value = "/producto/{productId}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "List movements of a product",
            description = "Returns all stock movements of a product by its MongoDB ObjectId.")
    public Flux<ProductStockMovementResponse> findByProduct(@PathVariable String productId) {
        return movementService.findByProduct(productId);
    }

    @GetMapping(value = "/tipo/{movementType}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "List movements by type",
            description = "Returns movements of a single type: IN (inbound) or OUT (outbound).")
    public Flux<ProductStockMovementResponse> findByType(@PathVariable String movementType) {
        return movementService.findByType(movementType);
    }

    @GetMapping(value = "/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Get a movement by ID", description = "Returns one stock movement by its ID.")
    public Mono<ProductStockMovementResponse> findById(@PathVariable Long id) {
        return movementService.findById(id);
    }
}
