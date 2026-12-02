package pe.edu.vallegrande.avsa.service;

import pe.edu.vallegrande.avsa.dto.CustomerOrderRequest;
import pe.edu.vallegrande.avsa.dto.CustomerOrderResponse;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface CustomerOrderService {

    Mono<CustomerOrderResponse> createOrder(CustomerOrderRequest request);

    Flux<CustomerOrderResponse> listAll();

    Mono<CustomerOrderResponse> findById(Long id);

    Mono<CustomerOrderResponse> findByOrderNumber(String orderNumber);

    Flux<CustomerOrderResponse> listByCustomer(String customerId);

    Mono<CustomerOrderResponse> updateStatus(Long id, String newStatus);

    Mono<CustomerOrderResponse> editOrder(Long id, CustomerOrderRequest request);

    Mono<CustomerOrderResponse> cancelOrder(Long id);
}
