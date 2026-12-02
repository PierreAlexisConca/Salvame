package pe.edu.vallegrande.avsa.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table("customer_orders_s4")
public class CustomerOrder {

    @Id
    private Long id;

    @Column("order_number")
    private String orderNumber;

    @Column("customer_id")
    private String customerId;

    /*
     * Customer business name is denormalized to avoid cross-database joins. The SQL
     * column is customer_name; the property keeps the API-facing name.
     */
    @Column("customer_name")
    private String customerBusinessName;

    @Column("order_date")
    private LocalDate orderDate;

    @Column("estimated_delivery_date")
    private LocalDate estimatedDeliveryDate;

    @Column("status")
    private String status;

    @Column("remarks")
    private String remarks;

    @Column("subtotal")
    private BigDecimal subtotal;

    @Column("igv")
    private BigDecimal taxAmount;

    @Column("total")
    private BigDecimal total;

    @Column("active")
    private Boolean active;

    @Column("created_at")
    private LocalDateTime createdAt;

    @Column("updated_at")
    private LocalDateTime updatedAt;

    public enum OrderStatus {
        PENDING, CONFIRMED, IN_PROCESS, DELIVERED, CANCELLED
    }
}