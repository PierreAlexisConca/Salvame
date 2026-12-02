package pe.edu.vallegrande.avsa.repository.mongo;

import pe.edu.vallegrande.avsa.model.Customer;
import reactor.core.publisher.Flux;

import org.springframework.data.mongodb.repository.ReactiveMongoRepository;

public interface CustomerRepository extends ReactiveMongoRepository<Customer, String> {

    Flux<Customer> findByState(String state);

}
