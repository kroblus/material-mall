package ru.kroblus.my_mall.service.payout;

import ru.kroblus.my_mall.service.settlement.MerchantSettlementService;
import ru.kroblus.my_mall.service.payment.PaymentAuditService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;
import ru.kroblus.my_mall.repository.MerchantOrderGroupRepository;
import ru.kroblus.my_mall.repository.PlatformSubsidyRecordRepository;
import ru.kroblus.my_mall.repository.ProfitSharingRecordRepository;

@ExtendWith(MockitoExtension.class)
class WechatProfitSharingServiceTest {

    @Mock private ProfitSharingRecordRepository sharingRecordRepository;
    @Mock private MerchantOrderGroupRepository merchantOrderGroupRepository;
    @Mock private PlatformSubsidyRecordRepository subsidyRecordRepository;
    @Mock private WechatProfitSharingGateway sharingGateway;
    @Mock private PaymentAuditService paymentAuditService;

    private WechatProfitSharingService profitSharingService;

    @BeforeEach
    void setUp() {
        profitSharingService = new WechatProfitSharingService(
                true,
                30,
                5,
                60,
                sharingRecordRepository,
                merchantOrderGroupRepository,
                subsidyRecordRepository,
                sharingGateway,
                paymentAuditService
        );
    }

    @Test
    void pendingCommissionWaitsForDispatchDelayWindow() {
        final ProfitSharingRecord record = pendingRecord();
        record.setCreatedAt(OffsetDateTime.now().minusSeconds(10));
        when(sharingRecordRepository.findTop100ByStatusInOrderByUpdatedAtAsc(List.of("PENDING", "PROCESSING")))
                .thenReturn(List.of(record));

        assertThat(profitSharingService.reconcilePendingRecords()).isEqualTo(1);

        org.mockito.Mockito.verifyNoInteractions(sharingGateway);
        verify(sharingRecordRepository, never()).save(record);
        assertThat(record.getAttempts()).isZero();
    }

    @Test
    void pendingCommissionSkipsGroupsThatAreNoLongerAwaitingSharing() {
        final ProfitSharingRecord record = pendingRecord();
        record.getMerchantOrderGroup().setStatus(WechatProfitSharingService.GROUP_SHARED);
        when(sharingRecordRepository.findTop100ByStatusInOrderByUpdatedAtAsc(List.of("PENDING", "PROCESSING")))
                .thenReturn(List.of(record));

        assertThat(profitSharingService.reconcilePendingRecords()).isEqualTo(1);

        org.mockito.Mockito.verifyNoInteractions(sharingGateway);
        verify(sharingRecordRepository, never()).save(record);
        assertThat(record.getAttempts()).isZero();
    }

    @Test
    void pendingCommissionDispatchFinishesLedgerWhenProviderSucceeds() {
        final ProfitSharingRecord record = pendingRecord();
        when(sharingRecordRepository.findTop100ByStatusInOrderByUpdatedAtAsc(List.of("PENDING", "PROCESSING")))
                .thenReturn(List.of(record));
        when(sharingGateway.dispatch(record))
                .thenReturn(new WechatProfitSharingStatus("provider-sharing", "FINISHED", "SUCCESS", null));

        assertThat(profitSharingService.reconcilePendingRecords()).isEqualTo(1);

        verify(merchantOrderGroupRepository).save(record.getMerchantOrderGroup());
        verify(sharingRecordRepository).save(record);
        assertThat(record.getStatus()).isEqualTo(WechatProfitSharingService.STATUS_FINISHED);
        assertThat(record.getMerchantOrderGroup().getStatus()).isEqualTo(WechatProfitSharingService.GROUP_SHARED);
    }

    @Test
    void providerFinishedFailureClosesSharingAndMarksMerchantGroupForManualRecovery() {
        final ProfitSharingRecord record = pendingRecord();
        when(sharingRecordRepository.findTop100ByStatusInOrderByUpdatedAtAsc(List.of("PENDING", "PROCESSING")))
                .thenReturn(List.of(record));
        when(sharingGateway.dispatch(record))
                .thenReturn(new WechatProfitSharingStatus("provider-sharing", "FINISHED", "FAIL", "receiver rejected"));

        assertThat(profitSharingService.reconcilePendingRecords()).isEqualTo(1);

        verify(merchantOrderGroupRepository).save(record.getMerchantOrderGroup());
        verify(sharingRecordRepository).save(record);
        assertThat(record.getStatus()).isEqualTo(WechatProfitSharingService.STATUS_MANUAL_REVIEW);
        assertThat(record.getLastError()).isEqualTo("receiver rejected");
        assertThat(record.getMerchantOrderGroup().getStatus()).isEqualTo(WechatProfitSharingService.GROUP_SHARING_FAILED);
        assertThat(record.getAttempts()).isEqualTo(1);
    }

    @Test
    void remoteFailureLeavesPendingRecordForRetryAndAuditsIt() {
        final ProfitSharingRecord record = pendingRecord();
        when(sharingRecordRepository.findTop100ByStatusInOrderByUpdatedAtAsc(List.of("PENDING", "PROCESSING")))
                .thenReturn(List.of(record));
        when(sharingGateway.dispatch(record)).thenThrow(new IllegalStateException("provider unavailable"));

        assertThat(profitSharingService.reconcilePendingRecords()).isEqualTo(1);

        verify(sharingRecordRepository).save(record);
        verify(paymentAuditService).record(
                "PROFIT_SHARING_REMOTE_FAILED",
                "PROFIT_SHARING",
                "sharing-reference",
                "IllegalStateException: provider unavailable"
        );
        assertThat(record.getStatus()).isEqualTo(MerchantSettlementService.SHARING_PENDING);
        assertThat(record.getAttempts()).isEqualTo(1);
    }

    @Test
    void remoteFailureAtRetryLimitMovesSharingToManualReview() {
        profitSharingService = new WechatProfitSharingService(
                true,
                30,
                2,
                0,
                sharingRecordRepository,
                merchantOrderGroupRepository,
                subsidyRecordRepository,
                sharingGateway,
                paymentAuditService
        );
        final ProfitSharingRecord record = pendingRecord();
        record.setAttempts(1);
        when(sharingRecordRepository.findTop100ByStatusInOrderByUpdatedAtAsc(List.of("PENDING", "PROCESSING")))
                .thenReturn(List.of(record));
        when(sharingGateway.dispatch(record)).thenThrow(new IllegalStateException("provider unavailable"));

        assertThat(profitSharingService.reconcilePendingRecords()).isEqualTo(1);

        verify(merchantOrderGroupRepository).save(record.getMerchantOrderGroup());
        verify(paymentAuditService).record(
                "PROFIT_SHARING_MANUAL_REVIEW",
                "PROFIT_SHARING",
                "sharing-reference",
                "retry limit reached: IllegalStateException: provider unavailable"
        );
        assertThat(record.getStatus()).isEqualTo(WechatProfitSharingService.STATUS_MANUAL_REVIEW);
        assertThat(record.getMerchantOrderGroup().getStatus()).isEqualTo(WechatProfitSharingService.GROUP_SHARING_FAILED);
        assertThat(record.getAttempts()).isEqualTo(2);
    }

    @Test
    void retryDelayPreventsImmediateRemoteRetry() {
        final ProfitSharingRecord record = pendingRecord();
        record.setAttempts(1);
        record.setUpdatedAt(OffsetDateTime.now());
        when(sharingRecordRepository.findTop100ByStatusInOrderByUpdatedAtAsc(List.of("PENDING", "PROCESSING")))
                .thenReturn(List.of(record));

        assertThat(profitSharingService.reconcilePendingRecords()).isEqualTo(1);

        org.mockito.Mockito.verifyNoInteractions(sharingGateway);
        verify(sharingRecordRepository, never()).save(record);
        assertThat(record.getAttempts()).isEqualTo(1);
    }

    @Test
    void commissionWaitsUntilPlatformCouponSubsidySucceeds() {
        final ProfitSharingRecord record = pendingRecord();
        final PlatformSubsidyRecord subsidyRecord = new PlatformSubsidyRecord();
        subsidyRecord.setStatus(WechatSubsidyService.STATUS_PENDING);
        record.getMerchantOrderGroup().setPlatformDiscountAllocation(new BigDecimal("5.00"));
        when(sharingRecordRepository.findTop100ByStatusInOrderByUpdatedAtAsc(List.of("PENDING", "PROCESSING")))
                .thenReturn(List.of(record));
        when(subsidyRecordRepository.findFirstByMerchantOrderGroup(record.getMerchantOrderGroup()))
                .thenReturn(subsidyRecord);

        assertThat(profitSharingService.reconcilePendingRecords()).isEqualTo(1);

        org.mockito.Mockito.verifyNoInteractions(sharingGateway);
    }

    private ProfitSharingRecord pendingRecord() {
        final MerchantOrderGroup group = new MerchantOrderGroup();
        group.setStatus(MerchantSettlementService.GROUP_PENDING_SHARING);
        group.setPlatformDiscountAllocation(BigDecimal.ZERO);
        final ProfitSharingRecord record = new ProfitSharingRecord();
        record.setMerchantOrderGroup(group);
        record.setSharingReference("sharing-reference");
        record.setAmount(new BigDecimal("10.00"));
        record.setStatus(MerchantSettlementService.SHARING_PENDING);
        record.setAttempts(0);
        record.setCreatedAt(OffsetDateTime.now().minusMinutes(1));
        record.setUpdatedAt(OffsetDateTime.now().minusMinutes(1));
        return record;
    }
}
