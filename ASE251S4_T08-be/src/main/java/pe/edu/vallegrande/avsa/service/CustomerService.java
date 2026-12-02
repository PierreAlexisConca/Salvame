package pe.edu.vallegrande.avsa.service;

import pe.edu.vallegrande.avsa.model.Customer;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface CustomerService {

    Flux<Customer> findAll();

    Flux<Customer> findByState(String state);

    Mono<Customer> findById(String id);

    Mono<Customer> save(Customer customer);

    Mono<Customer> update(String id, Customer customer);

    /** Soft-deletes a customer by setting state to STATE_INACTIVE. */
    Mono<Customer> delete(String id);

    /** Restores a customer by setting state to STATE_ACTIVE. */
    Mono<Customer> restore(String id);
}
