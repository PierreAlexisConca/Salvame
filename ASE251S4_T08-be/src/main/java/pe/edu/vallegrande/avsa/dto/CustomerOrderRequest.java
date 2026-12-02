package pe.edu.vallegrande.avsa.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CustomerOrderRequest {

    private String customerId;

    @com.fasterxml.jackson.annotation.JsonFormat(pattern = "dd/MM/yyyy")
    private LocalDate estimatedDeliveryDate;

    private String remarks;

    private List<CustomerOrderDetailRequest> details;
}