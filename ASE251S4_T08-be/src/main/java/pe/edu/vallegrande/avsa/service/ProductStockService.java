package pe.edu.vallegrande.avsa.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.ReactiveMongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.avsa.exception.BusinessRuleException;
import pe.edu.vallegrande.avsa.exception.InvalidStateException;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.exception.ValidationException;
import pe.edu.vallegrande.avsa.model.Product;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/*
 * Stock adjustments on MongoDB documents. Inventory is never updated with a
 * read/subtract/save sequence: two concurrent requests would read the same value and
 * the second write would overwrite the first. Each adjustment is a single conditional
 * $inc, applied atomically by MongoDB.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ProductStockService {

    private final ReactiveMongoTemplate mongoTemplate;

    /*
     * Subtracts stock while checking availability inside the same atomic operation.
     * If another flow consumed stock between the read and this call, the filter no
     * longer matches and an error is raised instead of allowing negative inventory.
     */
    public Mono<Product> decrease(String productId, int quantity) {
        if (quantity <= 0) {
            return Mono.error(new ValidationException(
                    "The quantity to decrease must be greater than 0."));
        }
        Query query = Query.query(Criteria.where("_id").is(productId)
                .and("active").is(true)
                .and("currentStock").gte(quantity));
        Update update = new Update()
                .inc("currentStock", -quantity)
                .set("updatedAt", LocalDateTime.now());

        return mongoTemplate.findAndModify(query, update,
                        FindAndModifyOptions.options().returnNew(true), Product.class)
                .switchIfEmpty(Mono.defer(() -> explainMissingStock(productId, quantity)))
                .doOnNext(product -> log.info("[Stock] Decreased {} units of '{}'. Current stock={}",
                        quantity, product.getName(), product.getCurrentStock()));
    }

    public Mono<Product> restore(String productId, int quantity) {
        return adjust(productId, quantity)
                .doOnNext(product -> log.info("[Stock] Restored {} units to '{}'. Current stock={}",
                        quantity, product.getName(), product.getCurrentStock()));
    }

    /* Raw adjustment used only for returns and compensations, where the delta is already known. */
    public Mono<Product> adjust(String productId, int delta) {
        if (delta == 0) {
            return findById(productId);
        }
        Query query = Query.query(Criteria.where("_id").is(productId));
        Update update = new Update()
                .inc("currentStock", delta)
                .set("updatedAt", LocalDateTime.now());

        return mongoTemplate.findAndModify(query, update,
                        FindAndModifyOptions.options().returnNew(true), Product.class)
                .switchIfEmpty(Mono.error(notFound(productId)));
    }

    /*
     * Decreases several products in a stable order. Returns the deltas actually applied
     * so the caller can compensate when the SQL part fails; a partially applied batch is
     * reverted internally.
     */
    public Mono<Map<String, Integer>> decreaseBatch(Map<String, Integer> quantityByProduct) {
        return applyBatch(quantityByProduct, this::decrease, false);
    }

    /* Applies raw deltas in a stable order and returns those actually applied. */
    public Mono<Map<String, Integer>> adjustBatch(Map<String, Integer> deltaByProduct) {
        return applyBatch(deltaByProduct, this::adjust, true);
    }

    private Mono<Map<String, Integer>> applyBatch(Map<String, Integer> adjustments,
                                                  java.util.function.BiFunction<String, Integer, Mono<Product>> operation,
                                                  boolean rawDelta) {
        if (adjustments.isEmpty()) {
            return Mono.just(Map.of());
        }
        return Mono.defer(() -> {
            Map<String, Integer> applied = new LinkedHashMap<>();
            return Flux.fromIterable(stableOrder(adjustments))
                    .concatMap(entry -> operation.apply(entry.getKey(), entry.getValue())
                            .doOnNext(product -> applied.put(entry.getKey(),
                                    rawDelta ? entry.getValue() : -entry.getValue()))
                            .thenReturn(entry.getKey()))
                    .then(Mono.fromCallable(() -> Map.copyOf(applied)))
                    .onErrorResume(error -> revertInternal(applied, error));
        });
    }

    public Mono<Map<String, Integer>> revert(Map<String, Integer> applied) {
        return adjustBatch(negate(applied));
    }

    private Mono<Map<String, Integer>> revertInternal(Map<String, Integer> applied, Throwable error) {
        log.warn("[Stock] Incomplete batch, reverting {} product(s)", applied.size());
        return revert(applied)
                .doOnError(reversionError -> log.error(
                        "[Stock] Could not revert the partial adjustment", reversionError))
                .onErrorResume(reversionError -> Mono.empty())
                .then(Mono.error(error));
    }

    private Map<String, Integer> negate(Map<String, Integer> adjustments) {
        Map<String, Integer> inverted = new LinkedHashMap<>();
        adjustments.forEach((productId, delta) -> inverted.put(productId, -delta));
        return inverted;
    }

    /* Sorting by id prevents two concurrent batches from applying their deltas in different orders. */
    private List<Map.Entry<String, Integer>> stableOrder(Map<String, Integer> adjustments) {
        return adjustments.entrySet().stream()
                .sorted(Comparator.comparing(Map.Entry::getKey))
                .toList();
    }

    private Mono<Product> findById(String productId) {
        return mongoTemplate.findById(productId, Product.class)
                .switchIfEmpty(Mono.error(notFound(productId)));
    }

    private ResourceNotFoundException notFound(String productId) {
        return new ResourceNotFoundException("Product not found with ID: " + productId);
    }

    /* The filter did not match: the product is missing, inactive or short of stock. */
    private Mono<Product> explainMissingStock(String productId, int quantity) {
        return findById(productId).flatMap(product -> {
            if (!Boolean.TRUE.equals(product.getActive())) {
                return Mono.error(new InvalidStateException(
                        "The product '" + product.getName() + "' is inactive."));
            }
            return Mono.error(new BusinessRuleException(
                    "Insufficient stock for '" + product.getName() + "'. Available: "
                            + product.getCurrentStock() + ", requested: " + quantity));
        });
    }
}
