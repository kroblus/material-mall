package ru.kroblus.my_mall.dto.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record AdminPaymentAttemptDTO(
        String paymentReference,
        String provider,
        String channel,
        String status,
        BigDecimal amount,
        String providerTransactionId,
        Integer orderId,
        Integer userId,
        String userEmail,
        OffsetDateTime createdAt,
        OffsetDateTime expiresAt,
        OffsetDateTime paidAt,
        String latestAuditEventType,
        String latestAuditDetails,
        OffsetDateTime latestAuditAt) {
}
