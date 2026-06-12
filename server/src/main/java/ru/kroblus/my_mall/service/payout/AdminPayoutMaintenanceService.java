package ru.kroblus.my_mall.service.payout;

import ru.kroblus.my_mall.service.refund.MerchantRefundService;
import ru.kroblus.my_mall.service.payment.PaymentAuditService;
import java.time.OffsetDateTime;
import org.springframework.stereotype.Service;
import ru.kroblus.my_mall.dto.response.AdminPayoutMaintenanceResultDTO;

@Service
public class AdminPayoutMaintenanceService {

    private final WechatSubsidyService subsidyService;
    private final WechatProfitSharingService profitSharingService;
    private final MerchantRefundService refundService;
    private final PaymentAuditService paymentAuditService;

    public AdminPayoutMaintenanceService(
            final WechatSubsidyService subsidyService,
            final WechatProfitSharingService profitSharingService,
            final MerchantRefundService refundService,
            final PaymentAuditService paymentAuditService) {
        this.subsidyService = subsidyService;
        this.profitSharingService = profitSharingService;
        this.refundService = refundService;
        this.paymentAuditService = paymentAuditService;
    }

    public AdminPayoutMaintenanceResultDTO runManualPayoutMaintenance() {
        final int subsidiesScanned = subsidyService.dispatchPendingRecords();
        final int profitSharingScanned = profitSharingService.reconcilePendingRecords();
        final int refundsScanned = refundService.reconcilePendingRecords();
        final OffsetDateTime runAt = OffsetDateTime.now();
        paymentAuditService.record(
                "ADMIN_PAYOUT_MAINTENANCE_TRIGGERED",
                "PAYOUT_MAINTENANCE",
                "ADMIN_MANUAL_RUN",
                "Administrator triggered payout maintenance; subsidies="
                        + subsidiesScanned
                        + ", profitSharing="
                        + profitSharingScanned
                        + ", refunds="
                        + refundsScanned
        );
        return new AdminPayoutMaintenanceResultDTO(
                subsidiesScanned,
                profitSharingScanned,
                refundsScanned,
                runAt
        );
    }
}
