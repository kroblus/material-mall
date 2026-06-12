package ru.kroblus.my_mall.dto.request;

import java.util.List;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class WechatPaymentRequest {
    private String channel;
    private String shippingAddress;
    private List<Integer> cartItemIds;
}
