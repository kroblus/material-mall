package ru.kroblus.my_mall.service.payout;

import ru.kroblus.my_mall.service.settlement.MerchantSettlementService;
import ru.kroblus.my_mall.service.payment.PaymentAuditService;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;
import ru.kroblus.my_mall.repository.MerchantOrderGroupRepository;
import ru.kroblus.my_mall.repository.PlatformSubsidyRecordRepository;
import ru.kroblus.my_mall.repository.ProfitSharingRecordRepository;

@Service
public class WechatProfitSharingService {

    public static final String STATUS_PROCESSING = "PROCESSING";
    public static final String STATUS_FINISHED = "FINISHED";
    public static final String STATUS_CLOSED = "CLOSED";
    public static final String STATUS_MANUAL_REVIEW = "MANUAL_REVIEW";
    public static final String GROUP_SHARED = "SHARED";
    public static final String GROUP_SHARING_FAILED = "SHARING_FAILED";

    private final boolean enabled;
    private final long dispatchDelaySeconds;
    private final int maxAttempts;
    private final long retryDelaySeconds;
    private final ProfitSharingRecordRepository sharingRecordRepository;
    private final MerchantOrderGroupRepository merchantOrderGroupRepository;
    private final PlatformSubsidyRecordRepository subsidyRecordRepository;
    private final WechatProfitSharingGateway sharingGateway;
    private final PaymentAuditService paymentAuditService;

    public WechatProfitSharingService(
            @Value("${app.wechat-pay.enabled:false}") final boolean enabled,
            @Value("${app.payment.profit-sharing-delay-seconds:30}") final long dispatchDelaySeconds,
            @Value("${app.payment.profit-sharing-max-attempts:5}") final int maxAttempts,
            @Value("${app.payment.profit-sharing-retry-delay-seconds:60}") final long retryDelaySeconds,
            final ProfitSharingRecordRepository sharingRecordRepository,
            final MerchantOrderGroupRepository merchantOrderGroupRepository,
            final PlatformSubsidyRecordRepository subsidyRecordRepository,
            final WechatProfitSharingGateway sharingGateway,
            final PaymentAuditService paymentAuditService) {
        this.enabled = enabled;
        this.dispatchDelaySeconds = dispatchDelaySeconds;
        this.maxAttempts = maxAttempts;
        this.retryDelaySeconds = retryDelaySeconds;
        this.sharingRecordRepository = sharingRecordRepository;
        this.merchantOrderGroupRepository = merchantOrderGroupRepository;
        this.subsidyRecordRepository = subsidyRecordRepository;
        this.sharingGateway = sharingGateway;
        this.paymentAuditService = paymentAuditService;
    }

    public int reconcilePendingRecords() {
        if (!enabled) {
            return 0;
        }
        final List<ProfitSharingRecord> pendingRecords = sharingRecordRepository
                .findTop100ByStatusInOrderByUpdatedAtAsc(List.of(
                        MerchantSettlementService.SHARING_PENDING,
                        STATUS_PROCESSING
                ));
        pendingRecords.forEach(record -> {
            if (record.getCreatedAt().isAfter(OffsetDateTime.now().minusSeconds(dispatchDelaySeconds))) {
                return;
            }
            if (!retryWindowIsOpen(record)) {
                return;
            }
            if (!MerchantSettlementService.GROUP_PENDING_SHARING.equals(
                    record.getMerchantOrderGroup().getStatus())) {
                return;
            }
            if (!subsidyIsReady(record.getMerchantOrderGroup())) {
                return;
            }
            try {
                final WechatProfitSharingStatus status =
                        MerchantSettlementService.SHARING_PENDING.equals(record.getStatus())
                                ? sharingGateway.dispatch(record)
                                : sharingGateway.query(record);
                applyStatus(record, status);
            } catch (RuntimeException exception) {
                recordFailure(record, exception);
            }
        });
        return pendingRecords.size();
    }

    public void applyStatus(
            final ProfitSharingRecord sharingRecord,
            final WechatProfitSharingStatus sharingStatus) {
        sharingRecord.setProviderSharingId(sharingStatus.providerSharingId());
        sharingRecord.setAttempts(sharingRecord.getAttempts() + 1);
        sharingRecord.setUpdatedAt(OffsetDateTime.now());
        final MerchantOrderGroup group = sharingRecord.getMerchantOrderGroup();
        if (sharingStatus.isFinishedSuccessfully()) {
            sharingRecord.setStatus(STATUS_FINISHED);
            sharingRecord.setLastError(null);
            group.setStatus(GROUP_SHARED);
            merchantOrderGroupRepository.save(group);
        } else if (sharingStatus.isFinishedWithFailure()) {
            moveToManualReview(sharingRecord, sharingStatus.failureReason());
        } else {
            sharingRecord.setStatus(STATUS_PROCESSING);
            sharingRecord.setLastError(null);
        }
        sharingRecordRepository.save(sharingRecord);
    }

    private void recordFailure(
            final ProfitSharingRecord sharingRecord,
            final RuntimeException exception) {
        sharingRecord.setAttempts(sharingRecord.getAttempts() + 1);
        sharingRecord.setLastError(exception.getClass().getSimpleName() + ": " + safeMessage(exception));
        sharingRecord.setUpdatedAt(OffsetDateTime.now());
        if (retryLimitReached(sharingRecord)) {
            moveToManualReview(sharingRecord, "retry limit reached: " + sharingRecord.getLastError());
        }
        sharingRecordRepository.save(sharingRecord);
        paymentAuditService.record(
                "PROFIT_SHARING_REMOTE_FAILED",
                "PROFIT_SHARING",
                sharingRecord.getSharingReference(),
                sharingRecord.getLastError()
        );
    }

    private void moveToManualReview(
            final ProfitSharingRecord sharingRecord,
            final String reason) {
        sharingRecord.setStatus(STATUS_MANUAL_REVIEW);
        sharingRecord.setLastError(reason == null || reason.isBlank()
                ? "profit sharing requires manual review"
                : reason);
        final MerchantOrderGroup group = sharingRecord.getMerchantOrderGroup();
        group.setStatus(GROUP_SHARING_FAILED);
        merchantOrderGroupRepository.save(group);
        paymentAuditService.record(
                "PROFIT_SHARING_MANUAL_REVIEW",
                "PROFIT_SHARING",
                sharingRecord.getSharingReference(),
                sharingRecord.getLastError()
        );
    }

    private boolean subsidyIsReady(final MerchantOrderGroup group) {
        if (group.getPlatformDiscountAllocation().compareTo(java.math.BigDecimal.ZERO) == 0) {
            return true;
        }
        final PlatformSubsidyRecord subsidyRecord = subsidyRecordRepository.findFirstByMerchantOrderGroup(group);
        return subsidyRecord != null && WechatSubsidyService.STATUS_SUCCESS.equals(subsidyRecord.getStatus());
    }

    private String safeMessage(final RuntimeException exception) {
        return exception.getMessage() == null ? "no message" : exception.getMessage();
    }

    private boolean retryWindowIsOpen(final ProfitSharingRecord sharingRecord) {
        return sharingRecord.getAttempts() == 0
                || sharingRecord.getUpdatedAt() == null
                || !sharingRecord.getUpdatedAt().isAfter(OffsetDateTime.now().minusSeconds(retryDelaySeconds));
    }

    private boolean retryLimitReached(final ProfitSharingRecord sharingRecord) {
        return maxAttempts > 0 && sharingRecord.getAttempts() >= maxAttempts;
    }
}
