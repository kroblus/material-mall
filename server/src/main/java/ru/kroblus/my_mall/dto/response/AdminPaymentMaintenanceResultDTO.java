package ru.kroblus.my_mall.dto.response;

import java.time.OffsetDateTime;

public record AdminPaymentMaintenanceResultDTO(
        int notificationsProcessed,
        int paymentsReconciled,
        OffsetDateTime runAt) {
}
