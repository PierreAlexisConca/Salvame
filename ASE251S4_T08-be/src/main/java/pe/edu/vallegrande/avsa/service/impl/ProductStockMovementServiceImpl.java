package pe.edu.vallegrande.avsa.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.vallegrande.avsa.dto.ProductStockMovementRequest;
import pe.edu.vallegrande.avsa.dto.ProductStockMovementResponse;
import pe.edu.vallegrande.avsa.exception.BusinessRuleException;
import pe.edu.vallegrande.avsa.exception.InvalidStateException;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.exception.ValidationException;
import pe.edu.vallegrande.avsa.model.Product;
import pe.edu.vallegrande.avsa.model.ProductStockMovement;
import pe.edu.vallegrande.avsa.repository.mongo.ProductRepository;
import pe.edu.vallegrande.avsa.repository.r2dbc.ProductStockMovementRepository;
import pe.edu.vallegrande.avsa.service.ProductStockMovementService;
import pe.edu.vallegrande.avsa.service.ProductStockService;
import pe.edu.vallegrande.avsa.kafka.AvsakafkaProducer;
import pe.edu.vallegrande.avsa.kafka.MovimientoStockEvent;
import pe.edu.vallegrande.avsa.util.SequenceNumberGenerator;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProductStockMovementServiceImpl implements ProductStockMovementService {

    private static final String MOVEMENT_NUMBER_PATTERN = "MOV-%s-%03d";

    private final ProductStockMovementRepository movementRepository;
    private final ProductRepository productRepository;
    private final ProductStockService stockService;
    private final AvsakafkaProducer kafkaProducer;

    @Override
    public Flux<ProductStockMovementResponse> findAll() {
        return movementRepository.findAllActive().map(this::toResponse);
    }

    @Override
    public Flux<ProductStockMovementResponse> findByProduct(String productId) {
        return movementRepository.findByProductId(productId).map(this::toResponse);
    }

    @Override
    public Flux<ProductStockMovementResponse> findByType(String movementType) {
        return movementRepository.findByMovementType(movementType).map(this::toResponse);
    }

    @Override
    public Mono<ProductStockMovementResponse> findById(Long id) {
        return movementRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "Stock movement not found with ID: " + id)))
                .map(this::toResponse);
    }

    @Override
    @Transactional
    public Mono<ProductStockMovementResponse> recordStockIn(ProductStockMovementRequest request) {
        return recordMovement(request, ProductStockMovement.MovementType.IN);
    }

    @Override
    @Transactional
    public Mono<ProductStockMovementResponse> recordStockOut(ProductStockMovementRequest request) {
        return recordMovement(request, ProductStockMovement.MovementType.OUT);
    }

    private Mono<ProductStockMovementResponse> recordMovement(ProductStockMovementRequest request,
                                                              ProductStockMovement.MovementType type) {
        return validateRequest(request)
                .then(productRepository.findById(request.getProductId()))
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "Product not found with ID: " + request.getProductId())))
                .flatMap(product -> validateProduct(product)
                        .then(adjustStock(request, product, type)))
                .flatMap(product -> persistMovement(request, product, type));
    }

    private Mono<Void> validateRequest(ProductStockMovementRequest request) {
        if (request.getQuantity() == null || request.getQuantity() <= 0) {
            return Mono.error(new ValidationException("The quantity must be greater than 0."));
        }
        if (request.getProductId() == null || request.getProductId().isBlank()) {
            return Mono.error(new ValidationException(
                    "The movement must reference a productId."));
        }
        return Mono.empty();
    }

    private Mono<Void> validateProduct(Product product) {
        if (!Boolean.TRUE.equals(product.getActive())) {
            return Mono.error(new InvalidStateException(
                    "The product '" + product.getName() + "' is inactive."));
        }
        if (product.getUnitPrice() == null) {
            return Mono.error(new BusinessRuleException(
                    "The product '" + product.getName() + "' has no registered price."));
        }
        return Mono.empty();
    }

    private Mono<Product> adjustStock(ProductStockMovementRequest request,
                                      Product product,
                                      ProductStockMovement.MovementType type) {
        boolean isOutbound = type == ProductStockMovement.MovementType.OUT;
        int delta = isOutbound ? -request.getQuantity() : request.getQuantity();

        // Conditional $inc keeps concurrent outbounds from driving stock negative.
        Mono<Void> adjustment = isOutbound
                ? stockService.decrease(product.getId(), request.getQuantity()).then()
                : stockService.adjust(product.getId(), delta).then();

        // Compensate only after stock moves to avoid restoring units never deducted.
        return adjustment.then(Mono.just(product));
    }

    private Mono<ProductStockMovementResponse> persistMovement(ProductStockMovementRequest request,
                                                              Product product,
                                                              ProductStockMovement.MovementType type) {
        boolean isOutbound = type == ProductStockMovement.MovementType.OUT;
        int delta = isOutbound ? -request.getQuantity() : request.getQuantity();

        return generateMovementNumber()
                .flatMap(number -> movementRepository.save(buildMovement(request, product, type, number))
                        .onErrorResume(error -> revertStock(product, delta, error)))
                .map(this::toResponse)
                .flatMap(response -> {
                    // Publicar evento en Kafka de forma no bloqueante.
                    // Si Kafka no esta disponible, el movimiento ya fue guardado en BD.
                    MovimientoStockEvent event = MovimientoStockEvent.builder()
                            .movementNumber(response.getMovementNumber())
                            .productId(response.getProductId())
                            .productName(response.getProductName())
                            .movementType(response.getMovementType().name())
                            .quantity(response.getQuantity())
                            .totalValue(response.getTotalValue())
                            .movementDate(response.getMovementDate())
                            .build();
                    return kafkaProducer.publicarMovimientoStock(event)
                            .thenReturn(response);
                })
                .doOnSuccess(response -> log.info(
                        "Movement {} registered+published: {}, product='{}', quantity={}",
                        response.getMovementType(), response.getMovementNumber(),
                        response.getProductName(), response.getQuantity()));
    }

    // A reversion failure must not replace the original error that explains the cause.
    private <T> Mono<T> revertStock(Product product, int appliedDelta, Throwable error) {
        log.warn("Reverting {} units of product {} after the movement could not be saved",
                appliedDelta, product.getId());
        return stockService.adjust(product.getId(), -appliedDelta)
                .doOnError(reversionError -> log.error(
                        "Could not revert stock of product {}", product.getId(), reversionError))
                .onErrorResume(reversionError -> Mono.empty())
                .then(Mono.error(error));
    }

    private ProductStockMovement buildMovement(ProductStockMovementRequest request,
                                               Product product,
                                               ProductStockMovement.MovementType type,
                                               String number) {
        ProductStockMovement movement = new ProductStockMovement();
        movement.setMovementNumber(number);
        movement.setProductId(product.getId());
        movement.setProductName(product.getName());
        movement.setMovementType(type.name());
        movement.setQuantity(request.getQuantity());
        movement.setUnitMeasure(product.getUnitMeasure());
        movement.setUnitCost(product.getUnitPrice());
        movement.setTotalValue(product.getUnitPrice()
                .multiply(BigDecimal.valueOf(request.getQuantity())));
        movement.setMovementDate(request.getMovementDate() != null
                ? request.getMovementDate() : LocalDate.now());
        movement.setReason(request.getReason());
        movement.setWarehouse(request.getWarehouse());
        movement.setResponsible(request.getResponsible());
        movement.setRemarks(request.getRemarks());
        movement.setActive(true);
        movement.setCreatedAt(LocalDateTime.now());
        movement.setUpdatedAt(LocalDateTime.now());
        return movement;
    }

    private Mono<String> generateMovementNumber() {
        return SequenceNumberGenerator.generate(MOVEMENT_NUMBER_PATTERN, movementRepository.countByMovementDateToday());
    }

    private ProductStockMovementResponse toResponse(ProductStockMovement movement) {
        return ProductStockMovementResponse.builder()
                .id(movement.getId())
                .movementNumber(movement.getMovementNumber())
                .productId(movement.getProductId())
                .productName(movement.getProductName())
                .unitMeasure(movement.getUnitMeasure())
                .movementType(ProductStockMovement.MovementType.valueOf(movement.getMovementType()))
                .quantity(movement.getQuantity())
                .unitCost(movement.getUnitCost())
                .totalValue(movement.getTotalValue())
                .movementDate(movement.getMovementDate())
                .reason(movement.getReason())
                .warehouse(movement.getWarehouse())
                .responsible(movement.getResponsible())
                .remarks(movement.getRemarks())
                .createdAt(movement.getCreatedAt())
                .updatedAt(movement.getUpdatedAt())
                .active(movement.getActive())
                .build();
    }
}
