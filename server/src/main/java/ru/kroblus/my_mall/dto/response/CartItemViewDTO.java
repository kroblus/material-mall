package ru.kroblus.my_mall.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class CartItemViewDTO {
    private Integer cartItemId;
    private Integer id;
    private String name;
    private String imageUrl;
    private BigDecimal price;
    private Integer stock;
    private Integer quantity;
    private Integer merchantId;
    private String shopName;
    private String paymentOnboardingStatus;
    private Boolean merchantCheckoutEnabled;
}
