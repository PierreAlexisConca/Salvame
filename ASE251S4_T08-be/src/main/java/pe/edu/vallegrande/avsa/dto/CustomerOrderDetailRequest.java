package pe.edu.vallegrande.avsa.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CustomerOrderDetailRequest {

    private String productId;

    private Integer quantity;

    private String remark;
}