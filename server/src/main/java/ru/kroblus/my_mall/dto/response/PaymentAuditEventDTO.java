package ru.kroblus.my_mall.dto.response;

import java.time.OffsetDateTime;

public record PaymentAuditEventDTO(
        Integer auditEventId,
        String eventType,
        String entityType,
        String entityReference,
        String details,
        OffsetDateTime createdAt) {
}
