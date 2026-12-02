package pe.edu.vallegrande.avsa.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.avsa.dto.CustomerOrderRequest;
import pe.edu.vallegrande.avsa.dto.CustomerOrderResponse;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.model.Customer;
import pe.edu.vallegrande.avsa.model.CustomerOrder;
import pe.edu.vallegrande.avsa.model.CustomerOrder.OrderStatus;
import pe.edu.vallegrande.avsa.model.CustomerOrderDetail;
import pe.edu.vallegrande.avsa.repository.mongo.CustomerRepository;
import pe.edu.vallegrande.avsa.repository.r2dbc.CustomerOrderDetailRepository;
import pe.edu.vallegrande.avsa.repository.r2dbc.CustomerOrderRepository;
import pe.edu.vallegrande.avsa.service.OrderAmountCalculator.Amounts;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class OrderPersistenceService {

    private final CustomerOrderRepository orderRepository;
    private final CustomerOrderDetailRepository detailRepository;
    private final CustomerRepository customerRepository;
    private final CustomerOrderResponseMapper responseMapper;

    public Flux<CustomerOrder> findAllActive() {
        return orderRepository.findAllActive();
    }

    public Mono<CustomerOrder> findById(Long id) {
        return orderRepository.findById(id);
    }

    public Mono<CustomerOrder> findByOrderNumber(String orderNumber) {
        return orderRepository.findByOrderNumber(orderNumber);
    }

    public Flux<CustomerOrder> findByCustomerId(String customerId) {
        return orderRepository.findByCustomerId(customerId);
    }

    public Mono<CustomerOrderResponse> loadDetails(CustomerOrder order) {
        return detailRepository.findByOrderId(order.getId())
                .collectList()
                .map(details -> responseMapper.toResponse(order, details));
    }

    public Mono<CustomerOrderResponse> saveNew(CustomerOrder order, List<CustomerOrderDetail> details) {
        return orderRepository.save(order)
                .flatMap(savedOrder -> detailRepository.saveAll(assignOrderId(details, savedOrder.getId()))
                        .collectList()
                        .map(savedDetails -> responseMapper.toResponse(savedOrder, savedDetails)));
    }

    public Mono<CustomerOrderResponse> saveStatus(CustomerOrder order, OrderStatus status) {
        order.setStatus(status.name());
        order.setUpdatedAt(LocalDateTime.now());
        return orderRepository.save(order).flatMap(this::loadDetails);
    }

    public Mono<CustomerOrderResponse> replaceDetails(CustomerOrder order,
                                                      List<CustomerOrderDetail> newDetails,
                                                      Amounts amounts,
                                                      CustomerOrderRequest request) {
        // Assign the header id before inserting details; the detail table requires it.
        return detailRepository.deleteByOrderId(order.getId())
                .thenMany(detailRepository.saveAll(assignOrderId(newDetails, order.getId())))
                .collectList()
                .flatMap(savedDetails -> {
                    updateHeader(order, request, amounts);
                    return saveUpdatedOrder(order, request, savedDetails);
                });
    }

    private List<CustomerOrderDetail> assignOrderId(List<CustomerOrderDetail> details, Long orderId) {
        return details.stream()
                .map(detail -> {
                    detail.setOrderId(orderId);
                    return detail;
                })
                .toList();
    }

    private void updateHeader(CustomerOrder order, CustomerOrderRequest request, Amounts amounts) {
        order.setEstimatedDeliveryDate(request.getEstimatedDeliveryDate());
        order.setRemarks(request.getRemarks());
        order.setSubtotal(amounts.subtotal());
        order.setTaxAmount(amounts.tax());
        order.setTotal(amounts.total());
        order.setUpdatedAt(LocalDateTime.now());
    }

    private Mono<CustomerOrderResponse> saveUpdatedOrder(CustomerOrder order,
                                                         CustomerOrderRequest request,
                                                         List<CustomerOrderDetail> savedDetails) {
        if (request.getCustomerId() != null && !request.getCustomerId().equals(order.getCustomerId())) {
            return customerRepository.findById(request.getCustomerId())
                    .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                            "Customer not found with ID: " + request.getCustomerId())))
                    .flatMap(customer -> {
                        order.setCustomerId(customer.getId());
                        order.setCustomerBusinessName(customer.getBusinessName());
                        return orderRepository.save(order);
                    })
                    .map(saved -> responseMapper.toResponse(saved, savedDetails));
        }
        return orderRepository.save(order).map(saved -> responseMapper.toResponse(saved, savedDetails));
    }
}
