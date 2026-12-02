package pe.edu.vallegrande.avsa.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pe.edu.vallegrande.avsa.model.CustomerOrder.OrderStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerOrderResponse {

    private Long id;
    private String orderNumber;

    private String customerId;
    private String customerBusinessName;

    private LocalDate orderDate;
    private LocalDate estimatedDeliveryDate;
    private OrderStatus status;
    private String remarks;

    private BigDecimal subtotal;
    private BigDecimal taxAmount;
    private BigDecimal total;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Boolean active;

    private List<CustomerOrderDetailResponse> details;
}