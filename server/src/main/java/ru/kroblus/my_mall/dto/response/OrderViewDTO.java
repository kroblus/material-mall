package ru.kroblus.my_mall.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

@Getter
@AllArgsConstructor
public class OrderViewDTO {
    private Integer id;
    private OffsetDateTime orderDate;
    private BigDecimal totalAmount;
    private String status;
    private Integer userId;
    private String userName;
    private String billingAddress;
    private String paymentMethod;
    private String paymentSummary;
    private List<OrderItemViewDTO> items;
    private List<DeliveryPackageDTO> deliveries;
}
