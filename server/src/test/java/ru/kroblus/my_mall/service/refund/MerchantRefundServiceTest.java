package ru.kroblus.my_mall.service.refund;

import ru.kroblus.my_mall.service.payout.WechatProfitSharingService;
import ru.kroblus.my_mall.service.payout.WechatSubsidyService;
import ru.kroblus.my_mall.service.settlement.MerchantSettlementService;
import ru.kroblus.my_mall.service.payment.PaymentAuditService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.Merchant;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.MerchantRefundRecord;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;
import ru.kroblus.my_mall.repository.MerchantOrderGroupRepository;
import ru.kroblus.my_mall.repository.MerchantRefundRecordRepository;
import ru.kroblus.my_mall.repository.PlatformSubsidyRecordRepository;
import ru.kroblus.my_mall.repository.ProfitSharingRecordRepository;

@ExtendWith(MockitoExtension.class)
class MerchantRefundServiceTest {

    @Mock private MerchantOrderGroupRepository merchantOrderGroupRepository;
    @Mock private MerchantRefundRecordRepository refundRecordRepository;
    @Mock private ProfitSharingRecordRepository sharingRecordRepository;
    @Mock private PlatformSubsidyRecordRepository subsidyRecordRepository;
    @Mock private WechatGroupedRefundGateway refundGateway;
    @Mock private PaymentAuditService paymentAuditService;

    private MerchantRefundService refundService;

    @BeforeEach
    void setUp() {
        refundService = new MerchantRefundService(
                true,
                8,
                60,
                merchantOrderGroupRepository,
                refundRecordRepository,
                sharingRecordRepository,
                subsidyRecordRepository,
                refundGateway,
                paymentAuditService
        );
    }

    @Test
    void fullGroupRefundStartsWithCommissionReturnWhenSharingAlreadyFinished() {
        final MerchantOrderGroup group = group();
        final ProfitSharingRecord sharing = sharingRecord(group);
        sharing.setStatus(WechatProfitSharingService.STATUS_FINISHED);
        when(merchantOrderGroupRepository.findById(3)).thenReturn(Optional.of(group));
        when(sharingRecordRepository.findFirstByMerchantOrderGroup(group)).thenReturn(sharing);
        when(refundRecordRepository.save(org.mockito.ArgumentMatchers.any(MerchantRefundRecord.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        assertThat(refundService.createFullGroupRefund(3, "Approved").status())
                .isEqualTo(MerchantRefundService.STATUS_PENDING_SHARING_RETURN);

        assertThat(group.getStatus()).isEqualTo(MerchantRefundService.GROUP_REFUND_REQUESTED);
    }

    @Test
    void duplicateRefundRequestReturnsExistingRecordWithoutCreatingAnother() {
        final MerchantOrderGroup group = group();
        final MerchantRefundRecord existingRefund = refundRecord(
                group,
                MerchantRefundService.STATUS_REFUND_PROCESSING
        );
        when(merchantOrderGroupRepository.findById(3)).thenReturn(Optional.of(group));
        when(refundRecordRepository.findFirstByMerchantOrderGroup(group)).thenReturn(existingRefund);

        assertThat(refundService.createFullGroupRefund(3, "Second request").status())
                .isEqualTo(MerchantRefundService.STATUS_REFUND_PROCESSING);

        verify(refundRecordRepository, never()).save(any(MerchantRefundRecord.class));
        verify(merchantOrderGroupRepository, never()).save(group);
    }

    @Test
    void refundCreationWaitsUntilPlatformSubsidySucceeds() {
        final MerchantOrderGroup group = group();
        final ProfitSharingRecord sharing = sharingRecord(group);
        final PlatformSubsidyRecord subsidy = new PlatformSubsidyRecord();
        subsidy.setStatus(WechatSubsidyService.STATUS_PENDING);
        when(merchantOrderGroupRepository.findById(3)).thenReturn(Optional.of(group));
        when(sharingRecordRepository.findFirstByMerchantOrderGroup(group)).thenReturn(sharing);
        when(subsidyRecordRepository.findFirstByMerchantOrderGroup(group)).thenReturn(subsidy);

        assertThatThrownBy(() -> refundService.createFullGroupRefund(3, "Approved"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("platform subsidy is still processing");
    }

    @Test
    void refundWithPlatformSubsidyReturnsSubsidyBeforeMarkingGroupRefunded() {
        final MerchantOrderGroup group = group();
        group.setPlatformDiscountAllocation(new BigDecimal("12.00"));
        final MerchantRefundRecord refund = refundRecord(group, MerchantRefundService.STATUS_PENDING_REFUND);
        final PlatformSubsidyRecord subsidy = subsidyRecord(group);
        when(refundGateway.dispatchRefund(refund)).thenReturn(new WechatRefundStatus("provider-refund", "SUCCESS"));

        refundService.reconcile(refund);

        assertThat(refund.getStatus()).isEqualTo(MerchantRefundService.STATUS_PENDING_SUBSIDY_RETURN);
        assertThat(refund.getProviderRefundId()).isEqualTo("provider-refund");
        assertThat(refund.getCompletedAt()).isNull();
        assertThat(group.getStatus()).isNotEqualTo(MerchantRefundService.GROUP_REFUNDED);

        when(subsidyRecordRepository.findFirstByMerchantOrderGroup(group)).thenReturn(subsidy);
        when(refundGateway.returnSubsidy(refund, subsidy))
                .thenReturn(new WechatReturnStatus("provider-subsidy-return", "SUCCESS", null));

        refundService.reconcile(refund);

        assertThat(refund.getStatus()).isEqualTo(MerchantRefundService.STATUS_REFUND_PROCESSING);
        assertThat(refund.getProviderSubsidyReturnId()).isEqualTo("provider-subsidy-return");
        assertThat(group.getStatus()).isNotEqualTo(MerchantRefundService.GROUP_REFUNDED);

        when(refundGateway.queryRefund(refund)).thenReturn(new WechatRefundStatus("provider-refund", "SUCCESS"));

        refundService.reconcile(refund);

        verify(merchantOrderGroupRepository).save(group);
        assertThat(refund.getStatus()).isEqualTo(MerchantRefundService.STATUS_REFUNDED);
        assertThat(refund.getAttempts()).isEqualTo(3);
        assertThat(refund.getCompletedAt()).isNotNull();
        assertThat(group.getStatus()).isEqualTo(MerchantRefundService.GROUP_REFUNDED);
    }

    @Test
    void refundDispatchFailureWithPlatformSubsidyMovesToManualReviewBeforeSubsidyReturn() {
        final MerchantOrderGroup group = group();
        group.setPlatformDiscountAllocation(new BigDecimal("12.00"));
        final MerchantRefundRecord refund = refundRecord(group, MerchantRefundService.STATUS_PENDING_REFUND);
        when(refundGateway.dispatchRefund(refund)).thenReturn(new WechatRefundStatus("provider-refund", "ABNORMAL"));

        refundService.reconcile(refund);

        verify(paymentAuditService).record(
                "MERCHANT_GROUP_REFUND_MANUAL_REVIEW",
                "MERCHANT_REFUND",
                "refund-reference",
                "provider refund status: ABNORMAL"
        );
        verify(subsidyRecordRepository, never()).findFirstByMerchantOrderGroup(group);
        assertThat(refund.getStatus()).isEqualTo(MerchantRefundService.STATUS_MANUAL_REVIEW);
        assertThat(refund.getProviderRefundId()).isEqualTo("provider-refund");
        assertThat(refund.getProviderSubsidyReturnId()).isNull();
        assertThat(refund.getAttempts()).isEqualTo(1);
    }

    @Test
    void refundDispatchProcessingWithPlatformSubsidyContinuesToSubsidyReturn() {
        final MerchantOrderGroup group = group();
        group.setPlatformDiscountAllocation(new BigDecimal("12.00"));
        final MerchantRefundRecord refund = refundRecord(group, MerchantRefundService.STATUS_PENDING_REFUND);
        when(refundGateway.dispatchRefund(refund)).thenReturn(new WechatRefundStatus("provider-refund", "PROCESSING"));

        refundService.reconcile(refund);

        assertThat(refund.getStatus()).isEqualTo(MerchantRefundService.STATUS_PENDING_SUBSIDY_RETURN);
        assertThat(refund.getProviderRefundId()).isEqualTo("provider-refund");
        assertThat(refund.getAttempts()).isEqualTo(1);
    }

    @Test
    void successfulProviderRefundMarksMerchantGroupRefunded() {
        final MerchantOrderGroup group = group();
        final MerchantRefundRecord refund = refundRecord(group, MerchantRefundService.STATUS_REFUND_PROCESSING);
        when(refundGateway.queryRefund(refund)).thenReturn(new WechatRefundStatus("provider-refund", "SUCCESS"));

        refundService.reconcile(refund);

        verify(merchantOrderGroupRepository).save(group);
        verify(refundRecordRepository).save(refund);
        assertThat(refund.getStatus()).isEqualTo(MerchantRefundService.STATUS_REFUNDED);
        assertThat(group.getStatus()).isEqualTo(MerchantRefundService.GROUP_REFUNDED);
    }

    @Test
    void remoteFailurePreservesPhaseForRetryAndAuditsIt() {
        final MerchantRefundRecord refund = refundRecord(group(), MerchantRefundService.STATUS_PENDING_REFUND);
        when(refundGateway.dispatchRefund(refund)).thenThrow(new IllegalStateException("provider unavailable"));

        refundService.reconcile(refund);

        verify(paymentAuditService).record(
                "MERCHANT_GROUP_REFUND_REMOTE_FAILED",
                "MERCHANT_REFUND",
                "refund-reference",
                "IllegalStateException: provider unavailable"
        );
        assertThat(refund.getStatus()).isEqualTo(MerchantRefundService.STATUS_PENDING_REFUND);
        assertThat(refund.getAttempts()).isEqualTo(1);
    }

    @Test
    void remoteFailureAtRetryLimitMovesRefundToManualReview() {
        refundService = new MerchantRefundService(
                true,
                2,
                0,
                merchantOrderGroupRepository,
                refundRecordRepository,
                sharingRecordRepository,
                subsidyRecordRepository,
                refundGateway,
                paymentAuditService
        );
        final MerchantRefundRecord refund = refundRecord(group(), MerchantRefundService.STATUS_PENDING_REFUND);
        refund.setAttempts(1);
        when(refundGateway.dispatchRefund(refund)).thenThrow(new IllegalStateException("provider unavailable"));

        refundService.reconcile(refund);

        verify(paymentAuditService).record(
                "MERCHANT_GROUP_REFUND_MANUAL_REVIEW",
                "MERCHANT_REFUND",
                "refund-reference",
                "retry limit reached: IllegalStateException: provider unavailable"
        );
        assertThat(refund.getStatus()).isEqualTo(MerchantRefundService.STATUS_MANUAL_REVIEW);
        assertThat(refund.getAttempts()).isEqualTo(2);
    }

    @Test
    void adminRetryQueuesManualReviewRefundBeforeDispatch() {
        final MerchantRefundRecord refund = refundRecord(group(), MerchantRefundService.STATUS_MANUAL_REVIEW);
        refund.setProviderRefundId(null);
        refund.setAttempts(8);
        refund.setLastError("retry limit reached");
        when(refundRecordRepository.findById(91)).thenReturn(Optional.of(refund));
        when(refundRecordRepository.save(refund)).thenReturn(refund);

        assertThat(refundService.retryManualReviewRefund(91).status())
                .isEqualTo(MerchantRefundService.STATUS_PENDING_REFUND);

        verify(paymentAuditService).record(
                "MERCHANT_GROUP_REFUND_RETRY_QUEUED",
                "MERCHANT_REFUND",
                "refund-reference",
                "Manual review retry queued by administrator"
        );
        assertThat(refund.getAttempts()).isZero();
        assertThat(refund.getLastError()).isNull();
    }

    @Test
    void adminRetryQueuesManualReviewRefundBackToSubsidyReturnWhenRefundWasAlreadySent() {
        final MerchantOrderGroup group = group();
        group.setPlatformDiscountAllocation(new BigDecimal("12.00"));
        final MerchantRefundRecord refund = refundRecord(group, MerchantRefundService.STATUS_MANUAL_REVIEW);
        refund.setProviderRefundId("provider-refund");
        refund.setProviderSubsidyReturnId(null);
        refund.setAttempts(8);
        refund.setLastError("provider subsidy return failed");
        when(refundRecordRepository.findById(91)).thenReturn(Optional.of(refund));
        when(refundRecordRepository.save(refund)).thenReturn(refund);

        assertThat(refundService.retryManualReviewRefund(91).status())
                .isEqualTo(MerchantRefundService.STATUS_PENDING_SUBSIDY_RETURN);

        assertThat(refund.getAttempts()).isZero();
        assertThat(refund.getLastError()).isNull();
    }

    private MerchantOrderGroup group() {
        final Merchant merchant = new Merchant();
        merchant.setMerchantId(7);
        merchant.setShopName("Merchant");
        final Order order = new Order();
        order.setOrderId(11);
        final MerchantOrderGroup group = new MerchantOrderGroup();
        group.setMerchantOrderGroupId(3);
        group.setMerchant(merchant);
        group.setOrder(order);
        group.setCustomerPaidAllocation(new BigDecimal("72.00"));
        group.setPlatformDiscountAllocation(BigDecimal.ZERO);
        group.setStatus(MerchantSettlementService.GROUP_PENDING_SHARING);
        return group;
    }

    private ProfitSharingRecord sharingRecord(final MerchantOrderGroup group) {
        final ProfitSharingRecord record = new ProfitSharingRecord();
        record.setMerchantOrderGroup(group);
        record.setAmount(new BigDecimal("8.00"));
        record.setProviderTransactionId("sub-transaction");
        record.setStatus(MerchantSettlementService.SHARING_PENDING);
        return record;
    }

    private PlatformSubsidyRecord subsidyRecord(final MerchantOrderGroup group) {
        final PlatformSubsidyRecord record = new PlatformSubsidyRecord();
        record.setMerchantOrderGroup(group);
        record.setAmount(new BigDecimal("12.00"));
        record.setSubsidyReference("subsidy-reference");
        record.setProviderTransactionId("sub-transaction");
        record.setStatus(WechatSubsidyService.STATUS_SUCCESS);
        record.setAttempts(0);
        record.setCreatedAt(OffsetDateTime.now());
        record.setUpdatedAt(OffsetDateTime.now());
        return record;
    }

    private MerchantRefundRecord refundRecord(
            final MerchantOrderGroup group,
            final String status) {
        final MerchantRefundRecord record = new MerchantRefundRecord();
        record.setMerchantOrderGroup(group);
        record.setRefundReference("refund-reference");
        record.setAmount(group.getCustomerPaidAllocation());
        record.setReason("Approved refund");
        record.setProviderTransactionId("sub-transaction");
        record.setProviderRefundId("provider-refund");
        record.setStatus(status);
        record.setAttempts(0);
        record.setCreatedAt(OffsetDateTime.now());
        record.setUpdatedAt(OffsetDateTime.now());
        return record;
    }
}
