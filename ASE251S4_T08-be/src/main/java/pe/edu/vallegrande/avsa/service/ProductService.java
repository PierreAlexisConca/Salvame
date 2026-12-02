package pe.edu.vallegrande.avsa.service;

import pe.edu.vallegrande.avsa.model.Product;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface ProductService {

    Flux<Product> findAll();

    Flux<Product> findByState(Boolean state);

    Mono<Product> findById(String id);

    Mono<Product> create(Product product);

    Mono<Product> update(String id, Product product);

    Mono<Product> softDelete(String id);

    Mono<Product> restore(String id);

}
