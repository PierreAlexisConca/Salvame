package pe.edu.vallegrande.avsa.kafka;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.util.concurrent.CompletableFuture;

/**
 * Productor Kafka para los eventos de negocio de AVSA.
 *
 * <p>Publica en:
 * <ul>
 *   <li>"pedido-creado"    — se llama desde CustomerOrderServiceImpl al confirmar un pedido</li>
 *   <li>"movimiento-stock" — se llama desde ProductStockMovementServiceImpl al registrar stock</li>
 * </ul>
 *
 * <p>Usa {@link KafkaTemplate} de Spring Kafka.  El bootstrap se configura
 * en application.yml a partir de la variable de entorno {@code KAFKA_BOOTSTRAP}.
 *
 * <p>Ambos metodos devuelven {@link Mono} para integrarse sin bloqueos con
 * el pipeline reactivo WebFlux existente.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AvsakafkaProducer {

    private static final String TOPIC_PEDIDO   = "pedido-creado";
    private static final String TOPIC_STOCK    = "movimiento-stock";

    /** KafkaTemplate autoconfigurado por Spring Boot con los valores de application.yml */
    private final KafkaTemplate<String, Object> kafkaTemplate;

    /**
     * Publica un evento de pedido creado.
     *
     * @param event datos del pedido; la clave del mensaje es el orderNumber
     * @return Mono que completa cuando Kafka confirma la recepcion del mensaje
     */
    public Mono<Void> publicarPedidoCreado(PedidoCreadoEvent event) {
        return enviar(TOPIC_PEDIDO, event.getOrderNumber(), event);
    }

    /**
     * Publica un evento de movimiento de stock.
     *
     * @param event datos del movimiento; la clave del mensaje es el movementNumber
     * @return Mono que completa cuando Kafka confirma la recepcion del mensaje
     */
    public Mono<Void> publicarMovimientoStock(MovimientoStockEvent event) {
        return enviar(TOPIC_STOCK, event.getMovementNumber(), event);
    }

    // ----------------------------------------------------------------
    // Metodo privado comun
    // ----------------------------------------------------------------

    private Mono<Void> enviar(String topic, String key, Object payload) {
        // KafkaTemplate.send() devuelve CompletableFuture desde Spring Boot 3.x
        CompletableFuture<SendResult<String, Object>> future =
                kafkaTemplate.send(topic, key, payload);

        return Mono.<Void>create(sink ->
            future.whenComplete((result, ex) -> {
                if (ex != null) {
                    log.error("Error publicando en topic={} key={}: {}", topic, key, ex.getMessage());
                    // No fallamos el flujo principal: el pedido ya se guardo en BD
                    sink.success();
                } else {
                    log.info("Publicado topic={} key={} offset={}",
                            topic, key,
                            result.getRecordMetadata().offset());
                    sink.success();
                }
            })
        ).subscribeOn(Schedulers.boundedElastic());
    }
}
