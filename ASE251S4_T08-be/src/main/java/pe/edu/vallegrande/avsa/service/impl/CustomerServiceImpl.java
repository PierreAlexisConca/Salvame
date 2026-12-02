package pe.edu.vallegrande.avsa.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.avsa.model.Customer;
import pe.edu.vallegrande.avsa.repository.mongo.CustomerRepository;
import pe.edu.vallegrande.avsa.service.CustomerService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class CustomerServiceImpl implements CustomerService {

    private final CustomerRepository customerRepository;

    @Override
    public Flux<Customer> findAll() {
        log.info("Listing all customers");
        return customerRepository.findAll();
    }

    @Override
    public Flux<Customer> findByState(String state) {
        log.info("Listing customers by state: {}", state);
        return customerRepository.findByState(state);
    }

    @Override
    public Mono<Customer> findById(String id) {
        log.info("Looking up customer by ID: {}", id);
        return customerRepository.findById(id);
    }

    @Override
    public Mono<Customer> save(Customer customer) {
        log.info("Registering customer: {}", customer.getBusinessName());
        customer.setState(Customer.STATE_ACTIVE);
        customer.setCreatedAt(LocalDateTime.now());
        return customerRepository.save(customer);
    }

    @Override
    public Mono<Customer> update(String id, Customer customer) {
        log.info("Updating customer with ID: {}", id);
        return customerRepository.findById(id)
                .flatMap(existing -> customerRepository.save(applyChanges(existing, customer)));
    }

    private Customer applyChanges(Customer existing, Customer incoming) {
        existing.setCode(incoming.getCode());
        existing.setBusinessName(incoming.getBusinessName());
        existing.setTaxId(incoming.getTaxId());
        existing.setDocumentType(incoming.getDocumentType());
        existing.setDocumentNumber(incoming.getDocumentNumber());
        existing.setCountry(incoming.getCountry());
        existing.setCity(incoming.getCity());
        existing.setAddress(incoming.getAddress());
        existing.setPhone(incoming.getPhone());
        existing.setEmail(incoming.getEmail());
        existing.setPrimaryContact(incoming.getPrimaryContact());
        existing.setCustomerType(incoming.getCustomerType());
        existing.setUpdatedAt(LocalDateTime.now());
        return existing;
    }

    @Override
    public Mono<Customer> delete(String id) {
        log.info("Soft-deleting customer with ID: {}", id);
        return customerRepository.findById(id)
                .flatMap(existing -> {
                    existing.setState(Customer.STATE_INACTIVE);
                    existing.setDeletedAt(LocalDateTime.now());
                    existing.setRestoredAt(null);
                    return customerRepository.save(existing);
                });
    }

    @Override
    public Mono<Customer> restore(String id) {
        log.info("Restoring customer with ID: {}", id);
        return customerRepository.findById(id)
                .flatMap(existing -> {
                    existing.setState(Customer.STATE_ACTIVE);
                    existing.setRestoredAt(LocalDateTime.now());
                    existing.setDeletedAt(null);
                    return customerRepository.save(existing);
                });
    }
}
