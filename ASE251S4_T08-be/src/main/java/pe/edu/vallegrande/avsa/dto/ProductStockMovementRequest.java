package pe.edu.vallegrande.avsa.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProductStockMovementRequest {

    private String productId;

    private String movementType;

    private Integer quantity;

    private LocalDate movementDate;

    private String reason;

    private String warehouse;

    private String responsible;

    private String remarks;
}