package pe.edu.vallegrande.avsa.repository.mongo;

import pe.edu.vallegrande.avsa.model.Product;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import reactor.core.publisher.Flux;

public interface ProductRepository extends ReactiveMongoRepository<Product, String> {

    Flux<Product> findByActive(Boolean active);

}
