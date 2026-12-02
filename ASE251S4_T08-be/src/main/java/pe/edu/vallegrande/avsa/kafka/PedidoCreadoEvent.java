package pe.edu.vallegrande.avsa.kafka;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Evento que se publica en el topic "pedido-creado" cada vez que
 * se confirma un nuevo CustomerOrder.
 *
 * <p>Solo contiene los campos que necesita el analitico para sus reportes.
 * Se serializa a JSON por el JsonSerializer de Spring Kafka.
 */
@Data
@Builder
public class PedidoCreadoEvent {

    /** Numero de orden, ej: "ORD-2026-001" */
    private String orderNumber;

    /** ID del cliente en MongoDB */
    private String customerId;

    /** Razon social del cliente (desnormalizado para evitar joins cross-DB) */
    private String customerBusinessName;

    /** Fecha del pedido */
    private LocalDate orderDate;

    /** Estado: PENDING, CONFIRMED, IN_PROCESS, DELIVERED, CANCELLED */
    private String status;

    /** Total con IGV */
    private BigDecimal total;
}
