package ru.kroblus.my_mall.service.payout;

import ru.kroblus.my_mall.service.payment.PaymentAuditService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.repository.PlatformSubsidyRecordRepository;

@ExtendWith(MockitoExtension.class)
class WechatSubsidyServiceTest {

    @Mock private PlatformSubsidyRecordRepository subsidyRecordRepository;
    @Mock private WechatSubsidyGateway subsidyGateway;
    @Mock private PaymentAuditService paymentAuditService;

    private WechatSubsidyService subsidyService;

    @BeforeEach
    void setUp() {
        subsidyService = new WechatSubsidyService(
                true,
                5,
                60,
                subsidyRecordRepository,
                subsidyGateway,
                paymentAuditService
        );
    }

    @Test
    void pendingSubsidyIsPersistedAsSuccessfulAfterProviderAcceptsIt() {
        final PlatformSubsidyRecord record = pendingRecord();
        record.setAttempts(1);
        record.setLastError("previous gateway outage");
        record.setUpdatedAt(OffsetDateTime.now().minusMinutes(2));
        when(subsidyRecordRepository.findTop100ByStatusOrderByUpdatedAtAsc("PENDING"))
                .thenReturn(List.of(record));
        when(subsidyGateway.dispatch(record))
                .thenReturn(new WechatSubsidyStatus("provider-subsidy", "SUCCESS"));

        assertThat(subsidyService.dispatchPendingRecords()).isEqualTo(1);

        verify(subsidyRecordRepository).save(record);
        assertThat(record.getStatus()).isEqualTo(WechatSubsidyService.STATUS_SUCCESS);
        assertThat(record.getProviderSubsidyId()).isEqualTo("provider-subsidy");
        assertThat(record.getLastError()).isNull();
        assertThat(record.getAttempts()).isEqualTo(2);
    }

    @Test
    void providerFailureResultMovesSubsidyToManualReview() {
        final PlatformSubsidyRecord record = pendingRecord();
        when(subsidyRecordRepository.findTop100ByStatusOrderByUpdatedAtAsc("PENDING"))
                .thenReturn(List.of(record));
        when(subsidyGateway.dispatch(record))
                .thenReturn(new WechatSubsidyStatus("provider-subsidy", "FAILED"));

        assertThat(subsidyService.dispatchPendingRecords()).isEqualTo(1);

        verify(paymentAuditService).record(
                "PLATFORM_SUBSIDY_MANUAL_REVIEW",
                "PLATFORM_SUBSIDY",
                "subsidy-reference",
                "provider subsidy result: FAILED"
        );
        verify(subsidyRecordRepository).save(record);
        assertThat(record.getStatus()).isEqualTo(WechatSubsidyService.STATUS_MANUAL_REVIEW);
        assertThat(record.getLastError()).isEqualTo("provider subsidy result: FAILED");
        assertThat(record.getAttempts()).isEqualTo(1);
    }

    @Test
    void remoteFailureAtRetryLimitMovesSubsidyToManualReview() {
        subsidyService = new WechatSubsidyService(
                true,
                2,
                0,
                subsidyRecordRepository,
                subsidyGateway,
                paymentAuditService
        );
        final PlatformSubsidyRecord record = pendingRecord();
        record.setAttempts(1);
        when(subsidyRecordRepository.findTop100ByStatusOrderByUpdatedAtAsc("PENDING"))
                .thenReturn(List.of(record));
        when(subsidyGateway.dispatch(record)).thenThrow(new IllegalStateException("provider unavailable"));

        assertThat(subsidyService.dispatchPendingRecords()).isEqualTo(1);

        verify(paymentAuditService).record(
                "PLATFORM_SUBSIDY_MANUAL_REVIEW",
                "PLATFORM_SUBSIDY",
                "subsidy-reference",
                "retry limit reached: IllegalStateException: provider unavailable"
        );
        assertThat(record.getStatus()).isEqualTo(WechatSubsidyService.STATUS_MANUAL_REVIEW);
        assertThat(record.getAttempts()).isEqualTo(2);
    }

    @Test
    void retryDelayPreventsImmediateSubsidyRetry() {
        final PlatformSubsidyRecord record = pendingRecord();
        record.setAttempts(1);
        record.setUpdatedAt(OffsetDateTime.now());
        when(subsidyRecordRepository.findTop100ByStatusOrderByUpdatedAtAsc("PENDING"))
                .thenReturn(List.of(record));

        assertThat(subsidyService.dispatchPendingRecords()).isEqualTo(1);

        org.mockito.Mockito.verifyNoInteractions(subsidyGateway);
        assertThat(record.getAttempts()).isEqualTo(1);
    }

    @Test
    void nonTerminalProviderResultLeavesSubsidyPendingForRetry() {
        final PlatformSubsidyRecord record = pendingRecord();
        when(subsidyRecordRepository.findTop100ByStatusOrderByUpdatedAtAsc("PENDING"))
                .thenReturn(List.of(record));
        when(subsidyGateway.dispatch(record))
                .thenReturn(new WechatSubsidyStatus("provider-subsidy", "PROCESSING"));

        assertThat(subsidyService.dispatchPendingRecords()).isEqualTo(1);

        verify(subsidyRecordRepository).save(record);
        assertThat(record.getStatus()).isEqualTo(WechatSubsidyService.STATUS_PENDING);
        assertThat(record.getLastError()).isEqualTo("provider subsidy result: PROCESSING");
        assertThat(record.getAttempts()).isEqualTo(1);
    }

    @Test
    void remoteFailureLeavesPendingSubsidyForIdempotentRetry() {
        final PlatformSubsidyRecord record = pendingRecord();
        when(subsidyRecordRepository.findTop100ByStatusOrderByUpdatedAtAsc("PENDING"))
                .thenReturn(List.of(record));
        when(subsidyGateway.dispatch(record)).thenThrow(new IllegalStateException("provider unavailable"));

        assertThat(subsidyService.dispatchPendingRecords()).isEqualTo(1);

        verify(paymentAuditService).record(
                "PLATFORM_SUBSIDY_REMOTE_FAILED",
                "PLATFORM_SUBSIDY",
                "subsidy-reference",
                "IllegalStateException: provider unavailable"
        );
        assertThat(record.getStatus()).isEqualTo(WechatSubsidyService.STATUS_PENDING);
        assertThat(record.getAttempts()).isEqualTo(1);
    }

    private PlatformSubsidyRecord pendingRecord() {
        final PlatformSubsidyRecord record = new PlatformSubsidyRecord();
        record.setSubsidyReference("subsidy-reference");
        record.setStatus(WechatSubsidyService.STATUS_PENDING);
        record.setAttempts(0);
        record.setCreatedAt(OffsetDateTime.now());
        record.setUpdatedAt(OffsetDateTime.now());
        return record;
    }
}
