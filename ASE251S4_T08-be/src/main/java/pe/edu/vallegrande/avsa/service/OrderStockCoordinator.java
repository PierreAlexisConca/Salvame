package pe.edu.vallegrande.avsa.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.avsa.model.CustomerOrderDetail;
import pe.edu.vallegrande.avsa.repository.r2dbc.CustomerOrderDetailRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/*
 * Coordinates stock changes derived from customer-order lifecycle operations.
 * Keeps stock/compensation flow out of the order service.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class OrderStockCoordinator {

    private final ProductStockService stockService;
    private final CustomerOrderDetailRepository detailRepository;

    public Mono<Map<String, Integer>> quantityByProduct(Flux<CustomerOrderDetail> details) {
        return details.collectList().map(this::sumByProduct);
    }

    public Mono<Map<String, Integer>> quantityByOrderId(Long orderId) {
        return quantityByProduct(detailRepository.findByOrderId(orderId));
    }

    public Mono<Map<String, Integer>> decrease(Map<String, Integer> quantities) {
        return stockService.decreaseBatch(quantities);
    }

    public Mono<Map<String, Integer>> restore(Map<String, Integer> quantities) {
        return stockService.adjustBatch(quantities);
    }

    /**
     * Reverts stock that was already applied before an order operation failed.
     *
     * <p>Each product update is an independent atomic document write, so a SQL failure
     * after those writes would otherwise leave stock reduced without an order to justify it.
     * The reversion error is suppressed because replacing the original business failure with
     * a secondary storage failure would hide the cause that actually aborted the operation.
     * If the reversion also fails, the discrepancy is logged for manual reconciliation and the
     * original error is still emitted so the caller can react to the real root cause.
     */
    public <T> Mono<T> compensate(Map<String, Integer> applied, Throwable error, String operation) {
        if (applied.isEmpty()) {
            return Mono.error(error);
        }
        log.warn("[Stock] Reverting {} product(s) after failed {}", applied.size(), operation, error);
        return stockService.revert(applied)
                .doOnError(reversionError -> log.error("[Stock] Could not revert {}", operation, reversionError))
                .onErrorResume(reversionError -> Mono.empty())
                .then(Mono.error(error));
    }

    private Map<String, Integer> sumByProduct(List<CustomerOrderDetail> details) {
        Map<String, Integer> quantities = new LinkedHashMap<>();
        details.forEach(detail -> quantities.merge(detail.getProductId(), detail.getQuantity(), Integer::sum));
        return quantities;
    }
}
