package ru.kroblus.my_mall.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CartItemRequest {
    private Integer productId;
    private Integer quantity;
}
