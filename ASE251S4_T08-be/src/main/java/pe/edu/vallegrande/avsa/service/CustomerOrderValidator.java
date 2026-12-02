package pe.edu.vallegrande.avsa.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import pe.edu.vallegrande.avsa.dto.CustomerOrderDetailRequest;
import pe.edu.vallegrande.avsa.exception.InvalidStateException;
import pe.edu.vallegrande.avsa.exception.ResourceNotFoundException;
import pe.edu.vallegrande.avsa.exception.ValidationException;
import pe.edu.vallegrande.avsa.model.Customer;
import pe.edu.vallegrande.avsa.model.CustomerOrder;
import pe.edu.vallegrande.avsa.model.CustomerOrder.OrderStatus;
import pe.edu.vallegrande.avsa.repository.mongo.CustomerRepository;
import reactor.core.publisher.Mono;

import java.util.List;

@Component
@RequiredArgsConstructor
public class CustomerOrderValidator {

    private final CustomerRepository customerRepository;

    public Mono<Void> requireDetails(List<CustomerOrderDetailRequest> details) {
        if (details == null || details.isEmpty()) {
            return Mono.error(new ValidationException(
                    "The order must have at least one product in the detail."));
        }
        return Mono.empty();
    }

    public Mono<Customer> requireActiveCustomer(String customerId) {
        if (customerId == null || customerId.isBlank()) {
            return Mono.error(new ValidationException("The order must reference a customerId."));
        }
        return customerRepository.findById(customerId)
                .switchIfEmpty(Mono.error(new ResourceNotFoundException(
                        "Customer not found with ID: " + customerId)))
                .flatMap(customer -> isActive(customer)
                        ? Mono.just(customer)
                        : Mono.error(new InvalidStateException(
                                "The customer '" + customer.getBusinessName() + "' is inactive.")));
    }

    public void requireEditable(CustomerOrder order) {
        if (OrderStatus.CANCELLED.name().equals(order.getStatus())) {
            throw new InvalidStateException("Cannot edit a cancelled order.");
        }
        if (OrderStatus.DELIVERED.name().equals(order.getStatus())) {
            throw new InvalidStateException("Cannot edit a delivered order.");
        }
    }

    public Mono<Void> requireCancellable(CustomerOrder order) {
        if (OrderStatus.CANCELLED.name().equals(order.getStatus())) {
            return Mono.error(new InvalidStateException("The order is already cancelled."));
        }
        if (OrderStatus.DELIVERED.name().equals(order.getStatus())) {
            return Mono.error(new InvalidStateException("Cannot cancel a delivered order."));
        }
        return Mono.empty();
    }

    public Mono<OrderStatus> parseStatus(String newStatus) {
        try {
            return Mono.just(OrderStatus.valueOf(newStatus));
        } catch (IllegalArgumentException error) {
            return Mono.error(new ValidationException(
                    "Invalid status: " + newStatus
                            + ". Valid values: PENDING, CONFIRMED, IN_PROCESS, DELIVERED, CANCELLED"));
        }
    }

    private boolean isActive(Customer customer) {
        return Boolean.TRUE.equals(customer.getActive())
                || Customer.STATE_ACTIVE.equals(customer.getState());
    }
}
