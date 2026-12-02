package pe.edu.vallegrande.avsa.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.model.Product;
import pe.edu.vallegrande.avsa.repository.mongo.ProductRepository;
import pe.edu.vallegrande.avsa.service.ProductService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {

    private static final int ZERO_STOCK = 0;
    private static final BigDecimal MIN_PRICE = BigDecimal.ZERO;

    private final ProductRepository productRepository;

    @Override
    public Flux<Product> findAll() {
        log.info("Listing all products");
        return productRepository.findAll();
    }

    @Override
    public Flux<Product> findByState(Boolean state) {
        log.info("Listing products by state: {}", state);
        return productRepository.findByActive(state);
    }

    @Override
    public Mono<Product> findById(String id) {
        log.info("Looking up product by ID: {}", id);
        return productRepository.findById(id)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "Product not found with ID: " + id)));
    }

    @Override
    public Mono<Product> create(Product product) {
        log.info("Creating product: {}", product.getName());
        return validate(product)
                .then(Mono.defer(() -> {
                    if (product.getActive() == null) {
                        product.setActive(true);
                    }
                    product.setCreatedAt(LocalDateTime.now());
                    product.setUpdatedAt(null);
                    product.setDeletedAt(null);
                    product.setRestoredAt(null);
                    return productRepository.save(product);
                }));
    }

    @Override
    public Mono<Product> update(String id, Product product) {
        log.info("Updating product with ID: {}", id);
        return validate(product)
                .then(findById(id))
                .flatMap(existing -> productRepository.save(applyChanges(existing, product)));
    }

    private Product applyChanges(Product existing, Product incoming) {
        existing.setCode(incoming.getCode());
        existing.setName(incoming.getName());
        existing.setDescription(incoming.getDescription());
        existing.setCategory(incoming.getCategory());
        existing.setUnitMeasure(incoming.getUnitMeasure());
        existing.setUnitPrice(incoming.getUnitPrice());
        existing.setCurrentStock(incoming.getCurrentStock() != null
                ? incoming.getCurrentStock() : ZERO_STOCK);
        existing.setMinimumStock(incoming.getMinimumStock() != null
                ? incoming.getMinimumStock() : ZERO_STOCK);
        existing.setOrigin(incoming.getOrigin());
        existing.setUpdatedAt(LocalDateTime.now());
        return existing;
    }

    @Override
    public Mono<Product> softDelete(String id) {
        log.info("Soft-deleting product with ID: {}", id);
        return findById(id).flatMap(existing -> {
            existing.setActive(false);
            existing.setDeletedAt(LocalDateTime.now());
            existing.setRestoredAt(null);
            return productRepository.save(existing);
        });
    }

    @Override
    public Mono<Product> restore(String id) {
        log.info("Restoring product with ID: {}", id);
        return findById(id).flatMap(existing -> {
            existing.setActive(true);
            existing.setRestoredAt(LocalDateTime.now());
            existing.setDeletedAt(null);
            return productRepository.save(existing);
        });
    }

    private Mono<Void> validate(Product product) {
        return validateRequiredFields(product)
                .then(validatePrice(product))
                .then(validateStock(product))
                .then(validateOrigin(product));
    }

    private Mono<Void> validateRequiredFields(Product product) {
        if (isBlank(product.getCode())) {
            return badRequest("The code is required.");
        }
        if (isBlank(product.getName())) {
            return badRequest("The name is required.");
        }
        if (isBlank(product.getCategory())) {
            return badRequest("The category is required.");
        }
        if (isBlank(product.getUnitMeasure())) {
            return badRequest("The unit of measure is required.");
        }
        return Mono.empty();
    }

    private Mono<Void> validatePrice(Product product) {
        if (product.getUnitPrice() == null) {
            return badRequest("The unit price is required.");
        }
        if (product.getUnitPrice().compareTo(MIN_PRICE) < 0) {
            return badRequest("The unit price cannot be negative.");
        }
        return Mono.empty();
    }

    private Mono<Void> validateStock(Product product) {
        if (product.getCurrentStock() == null) {
            product.setCurrentStock(ZERO_STOCK);
        } else if (product.getCurrentStock() < ZERO_STOCK) {
            return badRequest("The current stock cannot be negative.");
        }
        if (product.getMinimumStock() == null) {
            product.setMinimumStock(ZERO_STOCK);
        } else if (product.getMinimumStock() < ZERO_STOCK) {
            return badRequest("The minimum stock cannot be negative.");
        }
        return Mono.empty();
    }

    private Mono<Void> validateOrigin(Product product) {
        if (isBlank(product.getOrigin())) {
            return badRequest("The origin is required.");
        }
        return Mono.empty();
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private Mono<Void> badRequest(String message) {
        return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, message));
    }
}
