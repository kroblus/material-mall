package ru.kroblus.my_mall.dto.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class MerchantSettlementDTO {
    private Integer merchantOrderGroupId;
    private Integer orderId;
    private Integer merchantId;
    private String shopName;
    private BigDecimal productSubtotal;
    private BigDecimal merchantDiscount;
    private BigDecimal platformDiscountAllocation;
    private BigDecimal customerPaidAllocation;
    private BigDecimal commissionAmount;
    private BigDecimal merchantReceivable;
    private String status;
    private String profitSharingStatus;
    private Integer profitSharingAttempts;
    private String profitSharingLastError;
    private String platformSubsidyStatus;
    private Integer platformSubsidyAttempts;
    private String platformSubsidyLastError;
    private OffsetDateTime createdAt;
}
