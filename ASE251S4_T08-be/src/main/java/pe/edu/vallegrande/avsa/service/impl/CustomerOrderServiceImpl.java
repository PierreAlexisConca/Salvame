package pe.edu.vallegrande.avsa.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.vallegrande.avsa.dto.CustomerOrderRequest;
import pe.edu.vallegrande.avsa.dto.CustomerOrderResponse;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.model.Customer;
import pe.edu.vallegrande.avsa.model.CustomerOrder;
import pe.edu.vallegrande.avsa.model.CustomerOrder.OrderStatus;
import pe.edu.vallegrande.avsa.service.CustomerOrderService;
import pe.edu.vallegrande.avsa.service.CustomerOrderValidator;
import pe.edu.vallegrande.avsa.service.OrderAmountCalculator;
import pe.edu.vallegrande.avsa.service.OrderAmountCalculator.Amounts;
import pe.edu.vallegrande.avsa.service.OrderDetailResolver;
import pe.edu.vallegrande.avsa.service.OrderDetailResolver.ResolvedDetails;
import pe.edu.vallegrande.avsa.service.OrderNumberGenerator;
import pe.edu.vallegrande.avsa.service.OrderStockAdjustmentCalculator;
import pe.edu.vallegrande.avsa.service.OrderStockAdjustmentCalculator.Adjustments;
import pe.edu.vallegrande.avsa.service.OrderStockCoordinator;
import pe.edu.vallegrande.avsa.kafka.AvsakafkaProducer;
import pe.edu.vallegrande.avsa.kafka.PedidoCreadoEvent;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

/*
 * Orders are stored in SQL Server while stock lives in MongoDB. An R2DBC transaction
 * cannot span both engines, so inventory changes use atomic single-document updates
 * and are explicitly reverted when the SQL part fails.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CustomerOrderServiceImpl implements CustomerOrderService {

    private final CustomerOrderValidator validator;
    private final OrderDetailResolver detailResolver;
    private final OrderAmountCalculator amountCalculator;
    private final OrderNumberGenerator numberGenerator;
    private final OrderStockCoordinator stockCoordinator;
    private final OrderStockAdjustmentCalculator adjustmentCalculator;
    private final OrderPersistenceService persistence;
    private final AvsakafkaProducer kafkaProducer;

    @Override
    @Transactional
    public Mono<CustomerOrderResponse> createOrder(CustomerOrderRequest request) {
        log.info("[CustomerOrder] Creating order for customerId={}", request.getCustomerId());
        return validator.requireDetails(request.getDetails())
                .then(validator.requireActiveCustomer(request.getCustomerId()))
                .flatMap(customer -> detailResolver.resolve(request.getDetails())
                        .flatMap(details -> stockCoordinator.decrease(details.quantityByProduct())
                                .flatMap(applied -> persistCreation(customer, request, details, applied))));
    }

    private Mono<CustomerOrderResponse> persistCreation(Customer customer, CustomerOrderRequest request,
                                                        ResolvedDetails details, Map<String, Integer> applied) {
        Amounts amounts = amountCalculator.calculate(details.subtotal());
        return numberGenerator.generate()
                .flatMap(number -> persistence.saveNew(
                        buildOrder(number, customer, request, amounts), details.details()))
                .flatMap(res -> {
                    // Publicar evento en Kafka de forma no bloqueante.
                    // Si Kafka falla, solo se registra el error; el pedido ya fue guardado en BD.
                    PedidoCreadoEvent event = PedidoCreadoEvent.builder()
                            .orderNumber(res.getOrderNumber())
                            .customerId(res.getCustomerId())
                            .customerBusinessName(res.getCustomerBusinessName())
                            .orderDate(res.getOrderDate())
                            .status(res.getStatus() != null ? res.getStatus().name() : null)
                            .total(res.getTotal())
                            .build();
                    return kafkaProducer.publicarPedidoCreado(event)
                            .thenReturn(res);
                })
                .doOnSuccess(res -> log.info("[CustomerOrder] Order created+published: {}, total={}",
                        res.getOrderNumber(), res.getTotal()))
                .onErrorResume(error -> stockCoordinator.compensate(applied, error,
                        "order creation: " + details.quantityByProduct().size() + " line(s)"));
    }

    @Override
    public Flux<CustomerOrderResponse> listAll() {
        return persistence.findAllActive().flatMap(persistence::loadDetails);
    }

    @Override
    public Mono<CustomerOrderResponse> findById(Long id) {
        return persistence.findById(id)
                .switchIfEmpty(Mono.<CustomerOrder>error(orderNotFound(id)))
                .flatMap(persistence::loadDetails);
    }

    @Override
    public Mono<CustomerOrderResponse> findByOrderNumber(String orderNumber) {
        return persistence.findByOrderNumber(orderNumber)
                .switchIfEmpty(Mono.<CustomerOrder>error(
                        new ResourceNotFoundException("Order not found: " + orderNumber)))
                .flatMap(persistence::loadDetails);
    }

    @Override
    public Flux<CustomerOrderResponse> listByCustomer(String customerId) {
        return persistence.findByCustomerId(customerId).flatMap(persistence::loadDetails);
    }

    @Override
    @Transactional
    public Mono<CustomerOrderResponse> updateStatus(Long id, String newStatus) {
        return persistence.findById(id)
                .switchIfEmpty(Mono.<CustomerOrder>error(orderNotFound(id)))
                .flatMap(order -> validator.parseStatus(newStatus)
                        .flatMap(status -> status == OrderStatus.CANCELLED
                                ? cancel(order)
                                : persistence.saveStatus(order, status)));
    }

    @Override
    @Transactional
    public Mono<CustomerOrderResponse> cancelOrder(Long id) {
        return persistence.findById(id)
                .switchIfEmpty(Mono.<CustomerOrder>error(orderNotFound(id)))
                .flatMap(this::cancel);
    }

    @Override
    @Transactional
    public Mono<CustomerOrderResponse> editOrder(Long id, CustomerOrderRequest request) {
        log.info("[CustomerOrder] Editing order id={}", id);
        return validator.requireDetails(request.getDetails()).then(prepareEdit(id, request));
    }

    private Mono<CustomerOrderResponse> prepareEdit(Long id, CustomerOrderRequest request) {
        return persistence.findById(id)
                .switchIfEmpty(Mono.<CustomerOrder>error(orderNotFound(id)))
                .flatMap(order -> {
                    validator.requireEditable(order);
                    return detailResolver.resolve(request.getDetails())
                            .flatMap(details -> stockCoordinator.quantityByOrderId(order.getId())
                                    .flatMap(previous -> applyEditAdjustments(order, details, request, previous)));
                });
    }

    private Mono<CustomerOrderResponse> applyEditAdjustments(CustomerOrder order,
                                                             ResolvedDetails details,
                                                             CustomerOrderRequest request,
                                                             Map<String, Integer> previousQuantity) {
        Adjustments adjustments = adjustmentCalculator.calculate(previousQuantity, details.quantityByProduct());
        return stockCoordinator.decrease(adjustments.toDecrease())
                .flatMap(decreased -> stockCoordinator.restore(adjustments.toRestore())
                        .flatMap(restored -> persistEdited(order, details, request, decreased, restored)));
    }

    private Mono<CustomerOrderResponse> persistEdited(CustomerOrder order,
                                                      ResolvedDetails details,
                                                      CustomerOrderRequest request,
                                                      Map<String, Integer> decreased,
                                                      Map<String, Integer> restored) {
        Amounts amounts = amountCalculator.calculate(details.subtotal());
        return persistence.replaceDetails(order, details.details(), amounts, request)
                .doOnSuccess(res -> log.info("[CustomerOrder] Order edited: {}, new total={}",
                        res.getOrderNumber(), res.getTotal()))
                .onErrorResume(error -> stockCoordinator.compensate(
                        adjustmentCalculator.merge(decreased, restored), error, "order edit " + order.getId()));
    }

    private Mono<CustomerOrderResponse> cancel(CustomerOrder order) {
        return validator.requireCancellable(order)
                .then(stockCoordinator.quantityByOrderId(order.getId()))
                .flatMap(quantities -> stockCoordinator.restore(quantities)
                        .flatMap(restored -> persistence.saveStatus(order, OrderStatus.CANCELLED)
                                .doOnSuccess(res -> log.info(
                                        "[CustomerOrder] Order cancelled: {}, {} product(s) restored",
                                        res.getOrderNumber(), restored.size()))
                                .onErrorResume(error -> stockCoordinator.compensate(restored, error,
                                        "order cancellation " + order.getId()))));
    }

    private CustomerOrder buildOrder(String orderNumber, Customer customer,
                                     CustomerOrderRequest request, Amounts amounts) {
        return CustomerOrder.builder()
                .orderNumber(orderNumber)
                .customerId(customer.getId())
                .customerBusinessName(customer.getBusinessName())
                .orderDate(LocalDate.now())
                .estimatedDeliveryDate(request.getEstimatedDeliveryDate())
                .status(OrderStatus.CONFIRMED.name())
                .remarks(request.getRemarks())
                .subtotal(amounts.subtotal())
                .taxAmount(amounts.tax())
                .total(amounts.total())
                .active(true)
                .createdAt(LocalDateTime.now())
                .build();
    }

    private ResourceNotFoundException orderNotFound(Long id) {
        return new ResourceNotFoundException("Order not found with ID: " + id);
    }
}
