package pe.edu.vallegrande.avsa.repository.r2dbc;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import pe.edu.vallegrande.avsa.model.CustomerOrderDetail;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface CustomerOrderDetailRepository extends ReactiveCrudRepository<CustomerOrderDetail, Long> {

    Flux<CustomerOrderDetail> findByOrderId(Long orderId);

    Mono<Void> deleteByOrderId(Long orderId);
}

