package pe.edu.vallegrande.avsa.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/* Product snapshots are stored with each line so order history stays readable without MongoDB. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("customer_order_details_s4")
public class CustomerOrderDetail {

    @Id
    private Long id;

    @Column("order_id")
    private Long orderId;

    @Column("product_id")
    private String productId;

    @Column("product_name")
    private String productName;

    @Column("product_unit")
    private String productUnitMeasure;

    @Column("quantity")
    private Integer quantity;

    @Column("unit_price")
    private BigDecimal unitPrice;

    @Column("subtotal")
    private BigDecimal subtotal;

    @Column("remark")
    private String remark;

    @Column("created_at")
    private LocalDateTime createdAt;
}
