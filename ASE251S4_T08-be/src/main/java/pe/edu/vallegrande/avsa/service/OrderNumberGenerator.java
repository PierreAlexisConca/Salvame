package pe.edu.vallegrande.avsa.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import pe.edu.vallegrande.avsa.repository.r2dbc.CustomerOrderRepository;
import pe.edu.vallegrande.avsa.util.SequenceNumberGenerator;
import reactor.core.publisher.Mono;

@Component
@RequiredArgsConstructor
public class OrderNumberGenerator {

    private static final String ORDER_NUMBER_PATTERN = "ORD-%s-%03d";

    private final CustomerOrderRepository orderRepository;

    public Mono<String> generate() {
        return SequenceNumberGenerator.generate(ORDER_NUMBER_PATTERN,
                orderRepository.countByOrderDateToday());
    }
}
