package ru.kroblus.my_mall.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class CartViewDTO {
    private Integer cartId;
    private Integer userId;
    private List<CartItemViewDTO> items;
}
