package ru.kroblus.my_mall.service.payment;

import java.time.OffsetDateTime;
import org.springframework.stereotype.Service;
import ru.kroblus.my_mall.dto.response.AdminPaymentMaintenanceResultDTO;

@Service
public class AdminPaymentMaintenanceService {

    private final WechatPaymentNotificationInboxService notificationInboxService;
    private final WechatPaymentMaintenanceService paymentMaintenanceService;
    private final PaymentAuditService paymentAuditService;

    public AdminPaymentMaintenanceService(
            final WechatPaymentNotificationInboxService notificationInboxService,
            final WechatPaymentMaintenanceService paymentMaintenanceService,
            final PaymentAuditService paymentAuditService) {
        this.notificationInboxService = notificationInboxService;
        this.paymentMaintenanceService = paymentMaintenanceService;
        this.paymentAuditService = paymentAuditService;
    }

    public AdminPaymentMaintenanceResultDTO runManualPaymentMaintenance() {
        final int notificationsProcessed = notificationInboxService.processPending();
        final int paymentsReconciled = paymentMaintenanceService.reconcilePendingPayments();
        final OffsetDateTime runAt = OffsetDateTime.now();
        paymentAuditService.record(
                "ADMIN_PAYMENT_MAINTENANCE_TRIGGERED",
                "PAYMENT_MAINTENANCE",
                "ADMIN_MANUAL_RUN",
                "Administrator triggered payment maintenance; notifications="
                        + notificationsProcessed
                        + ", payments="
                        + paymentsReconciled
        );
        return new AdminPaymentMaintenanceResultDTO(notificationsProcessed, paymentsReconciled, runAt);
    }
}
