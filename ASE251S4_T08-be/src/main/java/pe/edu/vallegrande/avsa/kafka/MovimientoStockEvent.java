package pe.edu.vallegrande.avsa.kafka;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Evento que se publica en el topic "movimiento-stock" cada vez que
 * se registra un ProductStockMovement.
 */
@Data
@Builder
public class MovimientoStockEvent {

    /** Numero de movimiento, ej: "MOV-2026-001" */
    private String movementNumber;

    /** ID del producto en MongoDB */
    private String productId;

    /** Nombre del producto (desnormalizado) */
    private String productName;

    /** IN o OUT */
    private String movementType;

    /** Cantidad de unidades */
    private Integer quantity;

    /** Valor total del movimiento */
    private BigDecimal totalValue;

    /** Fecha del movimiento */
    private LocalDate movementDate;
}
