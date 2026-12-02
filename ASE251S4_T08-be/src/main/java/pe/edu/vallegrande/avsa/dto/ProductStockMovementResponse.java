package pe.edu.vallegrande.avsa.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pe.edu.vallegrande.avsa.model.ProductStockMovement.MovementType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductStockMovementResponse {

    private Long id;
    private String movementNumber;

    private String productId;
    private String productName;
    private String unitMeasure;

    private MovementType movementType;
    private Integer quantity;
    private BigDecimal unitCost;
    private BigDecimal totalValue;
    private LocalDate movementDate;
    private String reason;
    private String warehouse;
    private String responsible;
    private String remarks;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Boolean active;
}