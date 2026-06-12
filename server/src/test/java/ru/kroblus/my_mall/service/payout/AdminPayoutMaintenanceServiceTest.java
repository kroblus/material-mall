package ru.kroblus.my_mall.service.payout;

import ru.kroblus.my_mall.service.refund.MerchantRefundService;
import ru.kroblus.my_mall.service.payment.PaymentAuditService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.dto.response.AdminPayoutMaintenanceResultDTO;

@ExtendWith(MockitoExtension.class)
class AdminPayoutMaintenanceServiceTest {

    @Mock private WechatSubsidyService subsidyService;
    @Mock private WechatProfitSharingService profitSharingService;
    @Mock private MerchantRefundService refundService;
    @Mock private PaymentAuditService paymentAuditService;

    @InjectMocks private AdminPayoutMaintenanceService payoutMaintenanceService;

    @Test
    void manualPayoutMaintenanceRunsSubsidySharingThenRefundsWithAuditTrail() {
        when(subsidyService.dispatchPendingRecords()).thenReturn(3);
        when(profitSharingService.reconcilePendingRecords()).thenReturn(2);
        when(refundService.reconcilePendingRecords()).thenReturn(1);

        final AdminPayoutMaintenanceResultDTO result =
                payoutMaintenanceService.runManualPayoutMaintenance();

        assertThat(result.subsidyRecordsScanned()).isEqualTo(3);
        assertThat(result.profitSharingRecordsScanned()).isEqualTo(2);
        assertThat(result.refundRecordsScanned()).isEqualTo(1);
        assertThat(result.runAt()).isNotNull();

        final InOrder inOrder = inOrder(subsidyService, profitSharingService, refundService);
        inOrder.verify(subsidyService).dispatchPendingRecords();
        inOrder.verify(profitSharingService).reconcilePendingRecords();
        inOrder.verify(refundService).reconcilePendingRecords();

        verify(paymentAuditService).record(
                eq("ADMIN_PAYOUT_MAINTENANCE_TRIGGERED"),
                eq("PAYOUT_MAINTENANCE"),
                eq("ADMIN_MANUAL_RUN"),
                contains("subsidies=3, profitSharing=2, refunds=1")
        );
    }
}
