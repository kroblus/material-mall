package ru.kroblus.my_mall.service.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.Collection;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.dto.response.PaymentAuditEventDTO;
import ru.kroblus.my_mall.entity.AuditEvent;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.MerchantRefundRecord;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;
import ru.kroblus.my_mall.repository.AuditEventRepository;
import ru.kroblus.my_mall.repository.MerchantOrderGroupRepository;
import ru.kroblus.my_mall.repository.MerchantRefundRecordRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptRepository;
import ru.kroblus.my_mall.repository.PlatformSubsidyRecordRepository;
import ru.kroblus.my_mall.repository.ProfitSharingRecordRepository;

@ExtendWith(MockitoExtension.class)
class PaymentAuditQueryServiceTest {

    @Mock private AuditEventRepository auditEventRepository;
    @Mock private MerchantOrderGroupRepository merchantOrderGroupRepository;
    @Mock private MerchantRefundRecordRepository refundRecordRepository;
    @Mock private PaymentAttemptRepository paymentAttemptRepository;
    @Mock private ProfitSharingRecordRepository sharingRecordRepository;
    @Mock private PlatformSubsidyRecordRepository subsidyRecordRepository;

    @InjectMocks private PaymentAuditQueryService paymentAuditQueryService;

    @Test
    void settlementTimelineCollectsPaymentSettlementSubsidyAndRefundReferences() {
        final MerchantOrderGroup group = group(41);
        final PaymentAttempt paymentAttempt = new PaymentAttempt();
        paymentAttempt.setPaymentReference("payment-501");
        final ProfitSharingRecord sharingRecord = new ProfitSharingRecord();
        sharingRecord.setSharingReference("sharing-501-7");
        final PlatformSubsidyRecord subsidyRecord = new PlatformSubsidyRecord();
        subsidyRecord.setSubsidyReference("subsidy-501-7");
        final MerchantRefundRecord refundRecord = new MerchantRefundRecord();
        refundRecord.setRefundReference("refund-501-7");

        when(merchantOrderGroupRepository.findById(41)).thenReturn(Optional.of(group));
        when(paymentAttemptRepository.findFirstByOrder(group.getOrder())).thenReturn(paymentAttempt);
        when(sharingRecordRepository.findFirstByMerchantOrderGroup(group)).thenReturn(sharingRecord);
        when(subsidyRecordRepository.findFirstByMerchantOrderGroup(group)).thenReturn(subsidyRecord);
        when(refundRecordRepository.findFirstByMerchantOrderGroup(group)).thenReturn(refundRecord);
        when(auditEventRepository.findAllByEntityReferenceInOrderByCreatedAtDesc(org.mockito.ArgumentMatchers.any()))
                .thenReturn(List.of(event("PLATFORM_SUBSIDY_RETRY_QUEUED", "PLATFORM_SUBSIDY", "subsidy-501-7")));

        final List<PaymentAuditEventDTO> events = paymentAuditQueryService.findForMerchantOrderGroup(41);

        final ArgumentCaptor<Collection<String>> referencesCaptor = ArgumentCaptor.forClass(Collection.class);
        org.mockito.Mockito.verify(auditEventRepository)
                .findAllByEntityReferenceInOrderByCreatedAtDesc(referencesCaptor.capture());
        assertThat(referencesCaptor.getValue())
                .containsExactly("payment-501", "sharing-501-7", "subsidy-501-7", "refund-501-7");
        assertThat(events).hasSize(1);
        assertThat(events.get(0).eventType()).isEqualTo("PLATFORM_SUBSIDY_RETRY_QUEUED");
        assertThat(events.get(0).entityReference()).isEqualTo("subsidy-501-7");
    }

    @Test
    void refundTimelineUsesItsMerchantGroupScope() {
        final MerchantOrderGroup group = group(43);
        final MerchantRefundRecord refundRecord = new MerchantRefundRecord();
        refundRecord.setMerchantRefundRecordId(92);
        refundRecord.setMerchantOrderGroup(group);
        refundRecord.setRefundReference("refund-503-7");

        when(refundRecordRepository.findById(92)).thenReturn(Optional.of(refundRecord));
        when(refundRecordRepository.findFirstByMerchantOrderGroup(group)).thenReturn(refundRecord);
        when(auditEventRepository.findAllByEntityReferenceInOrderByCreatedAtDesc(org.mockito.ArgumentMatchers.any()))
                .thenReturn(List.of(event("MERCHANT_GROUP_REFUND_MANUAL_REVIEW", "MERCHANT_REFUND", "refund-503-7")));

        final List<PaymentAuditEventDTO> events = paymentAuditQueryService.findForRefund(92);

        assertThat(events).extracting(PaymentAuditEventDTO::eventType)
                .containsExactly("MERCHANT_GROUP_REFUND_MANUAL_REVIEW");
    }

    @Test
    void paymentTimelineUsesPaymentReferenceDirectly() {
        when(auditEventRepository.findAllByEntityReferenceInOrderByCreatedAtDesc(List.of("payment-501")))
                .thenReturn(List.of(event(
                        "PAYMENT_REMOTE_MAINTENANCE_FAILED",
                        "PAYMENT_ATTEMPT",
                        "payment-501"
                )));

        final List<PaymentAuditEventDTO> events = paymentAuditQueryService.findForPayment(" payment-501 ");

        assertThat(events).extracting(PaymentAuditEventDTO::eventType)
                .containsExactly("PAYMENT_REMOTE_MAINTENANCE_FAILED");
    }

    private MerchantOrderGroup group(final Integer groupId) {
        final Order order = new Order();
        order.setOrderId(501);
        final MerchantOrderGroup group = new MerchantOrderGroup();
        group.setMerchantOrderGroupId(groupId);
        group.setOrder(order);
        return group;
    }

    private AuditEvent event(
            final String eventType,
            final String entityType,
            final String entityReference) {
        final AuditEvent event = new AuditEvent();
        event.setAuditEventId(1);
        event.setEventType(eventType);
        event.setEntityType(entityType);
        event.setEntityReference(entityReference);
        event.setDetails("Manual review retry queued by administrator");
        event.setCreatedAt(OffsetDateTime.parse("2026-06-05T12:00:00Z"));
        return event;
    }
}
