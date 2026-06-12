package ru.kroblus.my_mall.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CouponDTO {

    private Integer couponId;
    private String scope;
    private String discountType;
    private String name;
    private BigDecimal discountValue;
    private BigDecimal minimumSpend;
    private OffsetDateTime validFrom;
    private OffsetDateTime validUntil;
    private Integer totalUsageLimit;
    private Integer usedCount;
    private Integer perUserUsageLimit;
    private Boolean enabled;
    private Integer merchantId;
}
