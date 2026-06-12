package ru.kroblus.my_mall.dto.response;

import java.time.OffsetDateTime;

public record AdminPayoutMaintenanceResultDTO(
        int subsidyRecordsScanned,
        int profitSharingRecordsScanned,
        int refundRecordsScanned,
        OffsetDateTime runAt) {
}
