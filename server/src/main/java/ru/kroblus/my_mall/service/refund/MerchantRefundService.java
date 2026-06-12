package ru.kroblus.my_mall.service.refund;

import ru.kroblus.my_mall.service.payout.WechatProfitSharingService;
import ru.kroblus.my_mall.service.payout.WechatSubsidyService;
import ru.kroblus.my_mall.service.payment.PaymentAuditService;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.dto.response.MerchantRefundDTO;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.MerchantRefundRecord;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.MerchantOrderGroupRepository;
import ru.kroblus.my_mall.repository.MerchantRefundRecordRepository;
import ru.kroblus.my_mall.repository.PlatformSubsidyRecordRepository;
import ru.kroblus.my_mall.repository.ProfitSharingRecordRepository;

@Service
public class MerchantRefundService {

    public static final String STATUS_PENDING_SHARING_RETURN = "PENDING_SHARING_RETURN";
    public static final String STATUS_PENDING_REFUND = "PENDING_REFUND";
    public static final String STATUS_PENDING_SUBSIDY_RETURN = "PENDING_SUBSIDY_RETURN";
    public static final String STATUS_REFUND_PROCESSING = "REFUND_PROCESSING";
    public static final String STATUS_REFUNDED = "REFUNDED";
    public static final String STATUS_MANUAL_REVIEW = "MANUAL_REVIEW";
    public static final String GROUP_REFUND_REQUESTED = "REFUND_REQUESTED";
    public static final String GROUP_REFUNDED = "REFUNDED";

    private final boolean enabled;
    private final int maxAttempts;
    private final long retryDelaySeconds;
    private final MerchantOrderGroupRepository merchantOrderGroupRepository;
    private final MerchantRefundRecordRepository refundRecordRepository;
    private final ProfitSharingRecordRepository sharingRecordRepository;
    private final PlatformSubsidyRecordRepository subsidyRecordRepository;
    private final WechatGroupedRefundGateway refundGateway;
    private final PaymentAuditService paymentAuditService;

    public MerchantRefundService(
            @Value("${app.wechat-pay.enabled:false}") final boolean enabled,
            @Value("${app.payment.refund-max-attempts:8}") final int maxAttempts,
            @Value("${app.payment.refund-retry-delay-seconds:60}") final long retryDelaySeconds,
            final MerchantOrderGroupRepository merchantOrderGroupRepository,
            final MerchantRefundRecordRepository refundRecordRepository,
            final ProfitSharingRecordRepository sharingRecordRepository,
            final PlatformSubsidyRecordRepository subsidyRecordRepository,
            final WechatGroupedRefundGateway refundGateway,
            final PaymentAuditService paymentAuditService) {
        this.enabled = enabled;
        this.maxAttempts = maxAttempts;
        this.retryDelaySeconds = retryDelaySeconds;
        this.merchantOrderGroupRepository = merchantOrderGroupRepository;
        this.refundRecordRepository = refundRecordRepository;
        this.sharingRecordRepository = sharingRecordRepository;
        this.subsidyRecordRepository = subsidyRecordRepository;
        this.refundGateway = refundGateway;
        this.paymentAuditService = paymentAuditService;
    }

    @Transactional
    public MerchantRefundDTO createFullGroupRefund(
            final Integer merchantOrderGroupId,
            final String requestedReason) {
        requireEnabled();
        final MerchantOrderGroup group = merchantOrderGroupRepository.findById(merchantOrderGroupId)
                .orElseThrow(() -> new NotFoundException("merchant order group not found"));
        final MerchantRefundRecord existing = refundRecordRepository.findFirstByMerchantOrderGroup(group);
        if (existing != null) {
            return map(existing);
        }
        final ProfitSharingRecord sharingRecord = sharingRecordRepository.findFirstByMerchantOrderGroup(group);
        if (sharingRecord == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "merchant settlement record is missing");
        }
        if (WechatProfitSharingService.STATUS_PROCESSING.equals(sharingRecord.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "profit sharing is still processing");
        }
        final PlatformSubsidyRecord subsidyRecord = subsidyRecordRepository.findFirstByMerchantOrderGroup(group);
        if (subsidyRecord != null && !WechatSubsidyService.STATUS_SUCCESS.equals(subsidyRecord.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "platform subsidy is still processing");
        }
        if (GROUP_REFUNDED.equals(group.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "merchant order group is already refunded");
        }
        if (group.getCustomerPaidAllocation().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "merchant order group has no refundable payment");
        }

        final MerchantRefundRecord refundRecord = new MerchantRefundRecord();
        refundRecord.setMerchantOrderGroup(group);
        refundRecord.setRefundReference(String.format(
                "OSRF%010dM%010d",
                group.getOrder().getOrderId(),
                group.getMerchant().getMerchantId()
        ));
        refundRecord.setAmount(group.getCustomerPaidAllocation());
        refundRecord.setReason(normalizeReason(requestedReason));
        refundRecord.setProviderTransactionId(sharingRecord.getProviderTransactionId());
        refundRecord.setStatus(requiresSharingReturn(sharingRecord)
                ? STATUS_PENDING_SHARING_RETURN
                : STATUS_PENDING_REFUND);
        refundRecord.setAttempts(0);
        refundRecord.setCreatedAt(OffsetDateTime.now());
        refundRecord.setUpdatedAt(OffsetDateTime.now());
        final MerchantRefundRecord savedRecord = refundRecordRepository.save(refundRecord);
        group.setStatus(GROUP_REFUND_REQUESTED);
        merchantOrderGroupRepository.save(group);
        paymentAuditService.record(
                "MERCHANT_GROUP_REFUND_CREATED",
                "MERCHANT_REFUND",
                savedRecord.getRefundReference(),
                "Full merchant-group refund requested"
        );
        return map(savedRecord);
    }

    @Transactional(readOnly = true)
    public List<MerchantRefundDTO> findAll() {
        return refundRecordRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::map)
                .toList();
    }

    @Transactional
    public MerchantRefundDTO retryManualReviewRefund(final Integer merchantRefundRecordId) {
        final MerchantRefundRecord refundRecord = refundRecordRepository.findById(merchantRefundRecordId)
                .orElseThrow(() -> new NotFoundException("merchant refund record not found"));
        if (!STATUS_MANUAL_REVIEW.equals(refundRecord.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "refund is not in manual review");
        }
        refundRecord.setStatus(resolveRetryStatus(refundRecord));
        refundRecord.setAttempts(0);
        refundRecord.setLastError(null);
        refundRecord.setUpdatedAt(OffsetDateTime.now());
        final MerchantRefundRecord savedRecord = refundRecordRepository.save(refundRecord);
        paymentAuditService.record(
                "MERCHANT_GROUP_REFUND_RETRY_QUEUED",
                "MERCHANT_REFUND",
                savedRecord.getRefundReference(),
                "Manual review retry queued by administrator"
        );
        return map(savedRecord);
    }

    public int reconcilePendingRecords() {
        if (!enabled) {
            return 0;
        }
        final List<MerchantRefundRecord> refundRecords = refundRecordRepository
                .findTop100ByStatusInOrderByUpdatedAtAsc(List.of(
                        STATUS_PENDING_SHARING_RETURN,
                        STATUS_PENDING_REFUND,
                        STATUS_PENDING_SUBSIDY_RETURN,
                        STATUS_REFUND_PROCESSING
                ));
        refundRecords.forEach(record -> {
            if (retryWindowIsOpen(record)) {
                reconcile(record);
            }
        });
        return refundRecords.size();
    }

    public void reconcile(final MerchantRefundRecord refundRecord) {
        try {
            switch (refundRecord.getStatus()) {
                case STATUS_PENDING_SHARING_RETURN -> returnProfitSharing(refundRecord);
                case STATUS_PENDING_REFUND -> dispatchRefund(refundRecord);
                case STATUS_PENDING_SUBSIDY_RETURN -> returnSubsidy(refundRecord);
                case STATUS_REFUND_PROCESSING -> queryRefund(refundRecord);
                default -> {
                }
            }
        } catch (RuntimeException exception) {
            recordFailure(refundRecord, exception);
        }
    }

    private void returnProfitSharing(final MerchantRefundRecord refundRecord) {
        final ProfitSharingRecord sharingRecord = sharingRecordRepository
                .findFirstByMerchantOrderGroup(refundRecord.getMerchantOrderGroup());
        if (sharingRecord == null) {
            throw new IllegalStateException("merchant settlement record is missing");
        }
        final WechatReturnStatus status = refundGateway.returnProfitSharing(refundRecord, sharingRecord);
        refundRecord.setProviderSharingReturnId(status.providerReturnId());
        refundRecord.setProviderStatus(status.result());
        if (status.isSuccessful()) {
            refundRecord.setStatus(STATUS_PENDING_REFUND);
        } else if (status.isFailed()) {
            manualReview(refundRecord, status.failureReason());
        }
        persistAttempt(refundRecord);
    }

    private void dispatchRefund(final MerchantRefundRecord refundRecord) {
        final WechatRefundStatus status = refundGateway.dispatchRefund(refundRecord);
        refundRecord.setProviderRefundId(status.providerRefundId());
        refundRecord.setProviderStatus(status.status());
        if (isProviderRefundFailure(status)) {
            manualReview(refundRecord, "provider refund status: " + status.status());
        } else if (requiresSubsidyReturn(refundRecord.getMerchantOrderGroup())) {
            refundRecord.setStatus(STATUS_PENDING_SUBSIDY_RETURN);
        } else {
            applyRefundStatus(refundRecord, status);
        }
        persistAttempt(refundRecord);
    }

    private void returnSubsidy(final MerchantRefundRecord refundRecord) {
        final PlatformSubsidyRecord subsidyRecord = subsidyRecordRepository
                .findFirstByMerchantOrderGroup(refundRecord.getMerchantOrderGroup());
        if (subsidyRecord == null) {
            throw new IllegalStateException("platform subsidy record is missing");
        }
        final WechatReturnStatus status = refundGateway.returnSubsidy(refundRecord, subsidyRecord);
        refundRecord.setProviderSubsidyReturnId(status.providerReturnId());
        refundRecord.setProviderStatus(status.result());
        if (status.isSuccessful()) {
            refundRecord.setStatus(STATUS_REFUND_PROCESSING);
        } else if (status.isFailed()) {
            manualReview(refundRecord, status.failureReason());
        }
        persistAttempt(refundRecord);
    }

    private void queryRefund(final MerchantRefundRecord refundRecord) {
        final WechatRefundStatus status = refundGateway.queryRefund(refundRecord);
        applyRefundStatus(refundRecord, status);
        persistAttempt(refundRecord);
    }

    private void applyRefundStatus(
            final MerchantRefundRecord refundRecord,
            final WechatRefundStatus status) {
        refundRecord.setProviderRefundId(status.providerRefundId());
        refundRecord.setProviderStatus(status.status());
        if ("SUCCESS".equalsIgnoreCase(status.status())) {
            refundRecord.setStatus(STATUS_REFUNDED);
            refundRecord.setCompletedAt(OffsetDateTime.now());
            final MerchantOrderGroup group = refundRecord.getMerchantOrderGroup();
            group.setStatus(GROUP_REFUNDED);
            merchantOrderGroupRepository.save(group);
        } else if ("CLOSED".equalsIgnoreCase(status.status())
                || "ABNORMAL".equalsIgnoreCase(status.status())) {
            manualReview(refundRecord, "provider refund status: " + status.status());
        } else {
            refundRecord.setStatus(STATUS_REFUND_PROCESSING);
        }
    }

    private void manualReview(
            final MerchantRefundRecord refundRecord,
            final String reason) {
        refundRecord.setStatus(STATUS_MANUAL_REVIEW);
        refundRecord.setLastError(reason == null || reason.isBlank() ? "provider return failed" : reason);
        paymentAuditService.record(
                "MERCHANT_GROUP_REFUND_MANUAL_REVIEW",
                "MERCHANT_REFUND",
                refundRecord.getRefundReference(),
                refundRecord.getLastError()
        );
    }

    private void persistAttempt(final MerchantRefundRecord refundRecord) {
        refundRecord.setAttempts(refundRecord.getAttempts() + 1);
        refundRecord.setUpdatedAt(OffsetDateTime.now());
        refundRecordRepository.save(refundRecord);
    }

    private void recordFailure(
            final MerchantRefundRecord refundRecord,
            final RuntimeException exception) {
        refundRecord.setLastError(exception.getClass().getSimpleName() + ": " + safeMessage(exception));
        if (retryLimitReachedAfterNextAttempt(refundRecord)) {
            manualReview(refundRecord, "retry limit reached: " + refundRecord.getLastError());
        }
        persistAttempt(refundRecord);
        paymentAuditService.record(
                "MERCHANT_GROUP_REFUND_REMOTE_FAILED",
                "MERCHANT_REFUND",
                refundRecord.getRefundReference(),
                refundRecord.getLastError()
        );
    }

    private boolean requiresSharingReturn(final ProfitSharingRecord sharingRecord) {
        return WechatProfitSharingService.STATUS_FINISHED.equals(sharingRecord.getStatus())
                && sharingRecord.getAmount().compareTo(BigDecimal.ZERO) > 0;
    }

    private boolean requiresSubsidyReturn(final MerchantOrderGroup group) {
        return group.getPlatformDiscountAllocation().compareTo(BigDecimal.ZERO) > 0;
    }

    private boolean isProviderRefundFailure(final WechatRefundStatus status) {
        return "CLOSED".equalsIgnoreCase(status.status())
                || "ABNORMAL".equalsIgnoreCase(status.status());
    }

    private String normalizeReason(final String requestedReason) {
        if (requestedReason == null || requestedReason.isBlank()) {
            return "Merchant-group refund approved by platform";
        }
        final String value = requestedReason.trim();
        return value.length() <= 80 ? value : value.substring(0, 80);
    }

    private String safeMessage(final RuntimeException exception) {
        return exception.getMessage() == null ? "no message" : exception.getMessage();
    }

    private String resolveRetryStatus(final MerchantRefundRecord refundRecord) {
        final ProfitSharingRecord sharingRecord = sharingRecordRepository
                .findFirstByMerchantOrderGroup(refundRecord.getMerchantOrderGroup());
        if (sharingRecord != null
                && requiresSharingReturn(sharingRecord)
                && isBlank(refundRecord.getProviderSharingReturnId())) {
            return STATUS_PENDING_SHARING_RETURN;
        }
        if (isBlank(refundRecord.getProviderRefundId())) {
            return STATUS_PENDING_REFUND;
        }
        if (requiresSubsidyReturn(refundRecord.getMerchantOrderGroup())
                && isBlank(refundRecord.getProviderSubsidyReturnId())) {
            return STATUS_PENDING_SUBSIDY_RETURN;
        }
        return STATUS_REFUND_PROCESSING;
    }

    private boolean isBlank(final String value) {
        return value == null || value.isBlank();
    }

    private void requireEnabled() {
        if (!enabled) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "WeChat Pay is not enabled");
        }
    }

    private MerchantRefundDTO map(final MerchantRefundRecord refundRecord) {
        final MerchantOrderGroup group = refundRecord.getMerchantOrderGroup();
        return new MerchantRefundDTO(
                refundRecord.getMerchantRefundRecordId(),
                refundRecord.getRefundReference(),
                group.getMerchantOrderGroupId(),
                group.getOrder().getOrderId(),
                group.getMerchant().getMerchantId(),
                group.getMerchant().getShopName(),
                refundRecord.getAmount(),
                refundRecord.getReason(),
                refundRecord.getStatus(),
                refundRecord.getProviderStatus(),
                refundRecord.getAttempts(),
                refundRecord.getLastError(),
                refundRecord.getCreatedAt(),
                refundRecord.getCompletedAt()
        );
    }

    private boolean retryWindowIsOpen(final MerchantRefundRecord refundRecord) {
        return refundRecord.getAttempts() == 0
                || refundRecord.getUpdatedAt() == null
                || !refundRecord.getUpdatedAt().isAfter(OffsetDateTime.now().minusSeconds(retryDelaySeconds));
    }

    private boolean retryLimitReachedAfterNextAttempt(final MerchantRefundRecord refundRecord) {
        return maxAttempts > 0 && refundRecord.getAttempts() + 1 >= maxAttempts;
    }
}
