package pe.edu.vallegrande.avsa.service;

import pe.edu.vallegrande.avsa.dto.ProductStockMovementRequest;
import pe.edu.vallegrande.avsa.dto.ProductStockMovementResponse;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface ProductStockMovementService {

    Mono<ProductStockMovementResponse> recordStockIn(ProductStockMovementRequest request);

    Mono<ProductStockMovementResponse> recordStockOut(ProductStockMovementRequest request);

    Flux<ProductStockMovementResponse> findAll();

    Flux<ProductStockMovementResponse> findByProduct(String productId);

    Flux<ProductStockMovementResponse> findByType(String movementType);

    Mono<ProductStockMovementResponse> findById(Long id);
}
