package pe.edu.vallegrande.avsa.service.impl;

import org.springframework.stereotype.Component;
import pe.edu.vallegrande.avsa.dto.CustomerOrderDetailResponse;
import pe.edu.vallegrande.avsa.dto.CustomerOrderResponse;
import pe.edu.vallegrande.avsa.model.CustomerOrder;
import pe.edu.vallegrande.avsa.model.CustomerOrder.OrderStatus;
import pe.edu.vallegrande.avsa.model.CustomerOrderDetail;

import java.util.List;

@Component
public class CustomerOrderResponseMapper {

    public CustomerOrderResponse toResponse(CustomerOrder order, List<CustomerOrderDetail> details) {
        return CustomerOrderResponse.builder()
                .id(order.getId())
                .orderNumber(order.getOrderNumber())
                .customerId(order.getCustomerId())
                .customerBusinessName(order.getCustomerBusinessName())
                .orderDate(order.getOrderDate())
                .estimatedDeliveryDate(order.getEstimatedDeliveryDate())
                .status(OrderStatus.valueOf(order.getStatus()))
                .remarks(order.getRemarks())
                .subtotal(order.getSubtotal())
                .taxAmount(order.getTaxAmount())
                .total(order.getTotal())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .active(order.getActive())
                .details(details.stream().map(this::toDetailResponse).toList())
                .build();
    }

    private CustomerOrderDetailResponse toDetailResponse(CustomerOrderDetail detail) {
        return CustomerOrderDetailResponse.builder()
                .id(detail.getId())
                .productId(detail.getProductId())
                .productName(detail.getProductName())
                .productUnitMeasure(detail.getProductUnitMeasure())
                .quantity(detail.getQuantity())
                .unitPrice(detail.getUnitPrice())
                .subtotal(detail.getSubtotal())
                .remark(detail.getRemark())
                .createdAt(detail.getCreatedAt())
                .build();
    }
}
