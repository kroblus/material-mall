package ru.kroblus.my_mall.dto.request;

import java.util.List;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CheckoutRequest {
    private List<Integer> cartItemIds;
    private String shippingAddress;
    private String paymentMethod;
    private String paymentSummary;
    private Boolean saveAddress;
}
