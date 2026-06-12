package ru.kroblus.my_mall.dto.response;

import java.math.BigDecimal;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class CheckoutQuoteDTO {

    private BigDecimal subtotal;
    private BigDecimal merchantDiscount;
    private BigDecimal platformDiscount;
    private BigDecimal total;
    private List<AppliedCouponDTO> appliedCoupons;
}
