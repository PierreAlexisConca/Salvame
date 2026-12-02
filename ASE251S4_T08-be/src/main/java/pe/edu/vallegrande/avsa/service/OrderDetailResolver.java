package pe.edu.vallegrande.avsa.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import pe.edu.vallegrande.avsa.dto.CustomerOrderDetailRequest;
import pe.edu.vallegrande.avsa.exception.BusinessRuleException;
import pe.edu.vallegrande.avsa.exception.InvalidStateException;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.exception.ValidationException;
import pe.edu.vallegrande.avsa.model.CustomerOrderDetail;
import pe.edu.vallegrande.avsa.model.Product;
import pe.edu.vallegrande.avsa.repository.mongo.ProductRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class OrderDetailResolver {

    private final ProductRepository productRepository;
    private final OrderAmountCalculator amountCalculator;

    public Mono<ResolvedDetails> resolve(List<CustomerOrderDetailRequest> detailRequests) {
        return validateRequests(detailRequests)
                .then(loadCatalog(uniqueProductIds(detailRequests)))
                .flatMap(catalog -> buildResolvedDetails(catalog, detailRequests));
    }

    private Mono<Void> validateRequests(List<CustomerOrderDetailRequest> detailRequests) {
        for (CustomerOrderDetailRequest detailRequest : detailRequests) {
            if (detailRequest.getProductId() == null || detailRequest.getProductId().isBlank()) {
                return Mono.error(new ValidationException(
                        "Every detail line must reference a productId."));
            }
            if (detailRequest.getQuantity() == null || detailRequest.getQuantity() <= 0) {
                return Mono.error(new ValidationException(
                        "The quantity for product '" + detailRequest.getProductId()
                                + "' must be greater than 0."));
            }
        }
        return Mono.empty();
    }

    private Mono<Map<String, Product>> loadCatalog(List<String> productIds) {
        // Validate duplicated products once before summing their quantities.
        return Flux.fromIterable(productIds)
                .concatMap(productId -> productRepository.findById(productId)
                        .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                                "Product not found with ID: " + productId))))
                .collectMap(Product::getId, product -> product);
    }

    private Mono<ResolvedDetails> buildResolvedDetails(Map<String, Product> catalog,
                                                       List<CustomerOrderDetailRequest> detailRequests) {
        Map<String, Integer> quantityByProduct = new LinkedHashMap<>();
        List<CustomerOrderDetail> details = new ArrayList<>();

        for (CustomerOrderDetailRequest detailRequest : detailRequests) {
            Product product = catalog.get(detailRequest.getProductId());
            requireSellable(product);
            quantityByProduct.merge(product.getId(), detailRequest.getQuantity(), Integer::sum);
            details.add(buildDetail(product, detailRequest));
        }

        return Mono.just(new ResolvedDetails(details, quantityByProduct, amountCalculator.subtotal(details)));
    }

    private void requireSellable(Product product) {
        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new InvalidStateException(
                    "The product '" + product.getName() + "' is inactive.");
        }
        if (product.getUnitPrice() == null) {
            throw new BusinessRuleException(
                    "The product '" + product.getName() + "' has no registered price.");
        }
    }

    private CustomerOrderDetail buildDetail(Product product, CustomerOrderDetailRequest detailRequest) {
        BigDecimal price = product.getUnitPrice();
        BigDecimal subtotal = amountCalculator.scale(
                price.multiply(BigDecimal.valueOf(detailRequest.getQuantity())));
        return CustomerOrderDetail.builder()
                .productId(product.getId())
                .productName(product.getName())
                .productUnitMeasure(product.getUnitMeasure())
                .quantity(detailRequest.getQuantity())
                .unitPrice(price)
                .subtotal(subtotal)
                .remark(detailRequest.getRemark())
                .createdAt(LocalDateTime.now())
                .build();
    }

    private List<String> uniqueProductIds(List<CustomerOrderDetailRequest> detailRequests) {
        return detailRequests.stream()
                .map(CustomerOrderDetailRequest::getProductId)
                .distinct()
                .toList();
    }

    public record ResolvedDetails(List<CustomerOrderDetail> details,
                                  Map<String, Integer> quantityByProduct,
                                  BigDecimal subtotal) {
    }
}
