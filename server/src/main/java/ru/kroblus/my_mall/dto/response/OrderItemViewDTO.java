package ru.kroblus.my_mall.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class OrderItemViewDTO {
    private Integer orderDetailId;
    private Integer productId;
    private String name;
    private Integer quantity;
    private BigDecimal price;
    private String imageUrl;
    private Integer merchantId;
    private String shopName;
    private String fulfillmentStatus;
}
