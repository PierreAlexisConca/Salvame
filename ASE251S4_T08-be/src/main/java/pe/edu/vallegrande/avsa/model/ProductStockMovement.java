package pe.edu.vallegrande.avsa.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/* Product snapshots are stored here so inventory reports do not read MongoDB. */
@Data
@Table("product_stock_movements")
public class ProductStockMovement {

    @Id
    private Long id;

    @Column("movement_number")
    private String movementNumber;

    @Column("product_id")
    private String productId;

    @Column("product_name")
    private String productName;

    @Column("movement_type")
    private String movementType;

    @Column("quantity")
    private Integer quantity;

    @Column("unit_measure")
    private String unitMeasure;

    @Column("unit_cost")
    private BigDecimal unitCost;

    @Column("total_value")
    private BigDecimal totalValue;

    @Column("movement_date")
    private LocalDate movementDate;

    @Column("reason")
    private String reason;

    @Column("warehouse")
    private String warehouse;

    @Column("responsible")
    private String responsible;

    @Column("remarks")
    private String remarks;

    @Column("active")
    private Boolean active;

    @Column("created_at")
    private LocalDateTime createdAt;

    @Column("updated_at")
    private LocalDateTime updatedAt;

    public enum MovementType {
        IN, OUT
    }
}
