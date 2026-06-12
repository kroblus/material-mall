package ru.kroblus.my_mall.dto.response;

import java.math.BigDecimal;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class AppliedCouponDTO {

    private Integer couponId;
    private String name;
    private String scope;
    private Integer merchantId;
    private BigDecimal discount;
}
