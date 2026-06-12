package ru.kroblus.my_mall.dto.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record MerchantRefundDTO(
        Integer merchantRefundRecordId,
        String refundReference,
        Integer merchantOrderGroupId,
        Integer orderId,
        Integer merchantId,
        String merchantName,
        BigDecimal amount,
        String reason,
        String status,
        String providerStatus,
        Integer attempts,
        String lastError,
        OffsetDateTime createdAt,
        OffsetDateTime completedAt) {
}
