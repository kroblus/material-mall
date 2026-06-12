package ru.kroblus.my_mall.service.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.dto.response.AdminPaymentMaintenanceResultDTO;

@ExtendWith(MockitoExtension.class)
class AdminPaymentMaintenanceServiceTest {

    @Mock private WechatPaymentNotificationInboxService notificationInboxService;
    @Mock private WechatPaymentMaintenanceService paymentMaintenanceService;
    @Mock private PaymentAuditService paymentAuditService;

    @InjectMocks private AdminPaymentMaintenanceService adminPaymentMaintenanceService;

    @Test
    void manualMaintenanceRunsInboxAndReconciliationWithAuditTrail() {
        when(notificationInboxService.processPending()).thenReturn(1);
        when(paymentMaintenanceService.reconcilePendingPayments()).thenReturn(2);

        final AdminPaymentMaintenanceResultDTO result =
                adminPaymentMaintenanceService.runManualPaymentMaintenance();

        assertThat(result.notificationsProcessed()).isEqualTo(1);
        assertThat(result.paymentsReconciled()).isEqualTo(2);
        assertThat(result.runAt()).isNotNull();
        verify(paymentAuditService).record(
                eq("ADMIN_PAYMENT_MAINTENANCE_TRIGGERED"),
                eq("PAYMENT_MAINTENANCE"),
                eq("ADMIN_MANUAL_RUN"),
                contains("notifications=1, payments=2")
        );
    }
}
