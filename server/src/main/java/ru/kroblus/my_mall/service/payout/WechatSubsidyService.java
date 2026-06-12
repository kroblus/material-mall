package ru.kroblus.my_mall.service.payout;

import ru.kroblus.my_mall.service.payment.PaymentAuditService;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.repository.PlatformSubsidyRecordRepository;

@Service
public class WechatSubsidyService {

    public static final String STATUS_PENDING = "PENDING";
    public static final String STATUS_SUCCESS = "SUCCESS";
    public static final String STATUS_MANUAL_REVIEW = "MANUAL_REVIEW";

    private final boolean enabled;
    private final int maxAttempts;
    private final long retryDelaySeconds;
    private final PlatformSubsidyRecordRepository subsidyRecordRepository;
    private final WechatSubsidyGateway subsidyGateway;
    private final PaymentAuditService paymentAuditService;

    public WechatSubsidyService(
            @Value("${app.wechat-pay.enabled:false}") final boolean enabled,
            @Value("${app.payment.subsidy-max-attempts:5}") final int maxAttempts,
            @Value("${app.payment.subsidy-retry-delay-seconds:60}") final long retryDelaySeconds,
            final PlatformSubsidyRecordRepository subsidyRecordRepository,
            final WechatSubsidyGateway subsidyGateway,
            final PaymentAuditService paymentAuditService) {
        this.enabled = enabled;
        this.maxAttempts = maxAttempts;
        this.retryDelaySeconds = retryDelaySeconds;
        this.subsidyRecordRepository = subsidyRecordRepository;
        this.subsidyGateway = subsidyGateway;
        this.paymentAuditService = paymentAuditService;
    }

    public int dispatchPendingRecords() {
        if (!enabled) {
            return 0;
        }
        final List<PlatformSubsidyRecord> pendingRecords = subsidyRecordRepository
                .findTop100ByStatusOrderByUpdatedAtAsc(STATUS_PENDING);
        pendingRecords.forEach(record -> {
            if (!retryWindowIsOpen(record)) {
                return;
            }
            try {
                applyStatus(record, subsidyGateway.dispatch(record));
            } catch (RuntimeException exception) {
                recordFailure(record, exception);
            }
        });
        return pendingRecords.size();
    }

    public void applyStatus(
            final PlatformSubsidyRecord subsidyRecord,
            final WechatSubsidyStatus subsidyStatus) {
        subsidyRecord.setProviderSubsidyId(subsidyStatus.providerSubsidyId());
        subsidyRecord.setAttempts(subsidyRecord.getAttempts() + 1);
        subsidyRecord.setUpdatedAt(OffsetDateTime.now());
        if (STATUS_SUCCESS.equalsIgnoreCase(subsidyStatus.result())) {
            subsidyRecord.setStatus(STATUS_SUCCESS);
            subsidyRecord.setLastError(null);
        } else if (isProviderFailure(subsidyStatus.result())) {
            moveToManualReview(
                    subsidyRecord,
                    "provider subsidy result: " + safeResult(subsidyStatus.result()));
        } else if (retryLimitReached(subsidyRecord)) {
            moveToManualReview(
                    subsidyRecord,
                    "retry limit reached after provider subsidy result: " + safeResult(subsidyStatus.result()));
        } else {
            subsidyRecord.setStatus(STATUS_PENDING);
            subsidyRecord.setLastError("provider subsidy result: " + safeResult(subsidyStatus.result()));
        }
        subsidyRecordRepository.save(subsidyRecord);
    }

    private void recordFailure(
            final PlatformSubsidyRecord subsidyRecord,
            final RuntimeException exception) {
        subsidyRecord.setAttempts(subsidyRecord.getAttempts() + 1);
        subsidyRecord.setLastError(exception.getClass().getSimpleName() + ": " + safeMessage(exception));
        subsidyRecord.setUpdatedAt(OffsetDateTime.now());
        if (retryLimitReached(subsidyRecord)) {
            moveToManualReview(subsidyRecord, "retry limit reached: " + subsidyRecord.getLastError());
        }
        subsidyRecordRepository.save(subsidyRecord);
        paymentAuditService.record(
                "PLATFORM_SUBSIDY_REMOTE_FAILED",
                "PLATFORM_SUBSIDY",
                subsidyRecord.getSubsidyReference(),
                subsidyRecord.getLastError()
        );
    }

    private void moveToManualReview(
            final PlatformSubsidyRecord subsidyRecord,
            final String reason) {
        subsidyRecord.setStatus(STATUS_MANUAL_REVIEW);
        subsidyRecord.setLastError(reason == null || reason.isBlank()
                ? "platform subsidy requires manual review"
                : reason);
        paymentAuditService.record(
                "PLATFORM_SUBSIDY_MANUAL_REVIEW",
                "PLATFORM_SUBSIDY",
                subsidyRecord.getSubsidyReference(),
                subsidyRecord.getLastError()
        );
    }

    private String safeMessage(final RuntimeException exception) {
        return exception.getMessage() == null ? "no message" : exception.getMessage();
    }

    private boolean isProviderFailure(final String result) {
        return "FAILED".equalsIgnoreCase(result) || "FAIL".equalsIgnoreCase(result);
    }

    private String safeResult(final String result) {
        return result == null || result.isBlank() ? "unknown" : result;
    }

    private boolean retryWindowIsOpen(final PlatformSubsidyRecord subsidyRecord) {
        return subsidyRecord.getAttempts() == 0
                || subsidyRecord.getUpdatedAt() == null
                || !subsidyRecord.getUpdatedAt().isAfter(OffsetDateTime.now().minusSeconds(retryDelaySeconds));
    }

    private boolean retryLimitReached(final PlatformSubsidyRecord subsidyRecord) {
        return maxAttempts > 0 && subsidyRecord.getAttempts() >= maxAttempts;
    }
}
