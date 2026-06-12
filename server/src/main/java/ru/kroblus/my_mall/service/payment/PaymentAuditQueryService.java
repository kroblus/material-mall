package ru.kroblus.my_mall.service.payment;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import ru.kroblus.my_mall.dto.response.PaymentAuditEventDTO;
import ru.kroblus.my_mall.entity.AuditEvent;
import ru.kroblus.my_mall.entity.MerchantOrderGroup;
import ru.kroblus.my_mall.entity.MerchantRefundRecord;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PlatformSubsidyRecord;
import ru.kroblus.my_mall.entity.ProfitSharingRecord;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.repository.AuditEventRepository;
import ru.kroblus.my_mall.repository.MerchantOrderGroupRepository;
import ru.kroblus.my_mall.repository.MerchantRefundRecordRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptRepository;
import ru.kroblus.my_mall.repository.PlatformSubsidyRecordRepository;
import ru.kroblus.my_mall.repository.ProfitSharingRecordRepository;

@Service
public class PaymentAuditQueryService {

    private final AuditEventRepository auditEventRepository;
    private final MerchantOrderGroupRepository merchantOrderGroupRepository;
    private final MerchantRefundRecordRepository refundRecordRepository;
    private final PaymentAttemptRepository paymentAttemptRepository;
    private final ProfitSharingRecordRepository sharingRecordRepository;
    private final PlatformSubsidyRecordRepository subsidyRecordRepository;

    public PaymentAuditQueryService(
            final AuditEventRepository auditEventRepository,
            final MerchantOrderGroupRepository merchantOrderGroupRepository,
            final MerchantRefundRecordRepository refundRecordRepository,
            final PaymentAttemptRepository paymentAttemptRepository,
            final ProfitSharingRecordRepository sharingRecordRepository,
            final PlatformSubsidyRecordRepository subsidyRecordRepository) {
        this.auditEventRepository = auditEventRepository;
        this.merchantOrderGroupRepository = merchantOrderGroupRepository;
        this.refundRecordRepository = refundRecordRepository;
        this.paymentAttemptRepository = paymentAttemptRepository;
        this.sharingRecordRepository = sharingRecordRepository;
        this.subsidyRecordRepository = subsidyRecordRepository;
    }

    @Transactional(readOnly = true)
    public List<PaymentAuditEventDTO> findForMerchantOrderGroup(final Integer merchantOrderGroupId) {
        final MerchantOrderGroup group = merchantOrderGroupRepository.findById(merchantOrderGroupId)
                .orElseThrow(() -> new NotFoundException("merchant order group not found"));
        return findForGroup(group);
    }

    @Transactional(readOnly = true)
    public List<PaymentAuditEventDTO> findForRefund(final Integer merchantRefundRecordId) {
        final MerchantRefundRecord refundRecord = refundRecordRepository.findById(merchantRefundRecordId)
                .orElseThrow(() -> new NotFoundException("merchant refund record not found"));
        return findForGroup(refundRecord.getMerchantOrderGroup());
    }

    @Transactional(readOnly = true)
    public List<PaymentAuditEventDTO> findForPayment(final String paymentReference) {
        if (paymentReference == null || paymentReference.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "payment reference is required");
        }
        return auditEventRepository
                .findAllByEntityReferenceInOrderByCreatedAtDesc(List.of(paymentReference.trim()))
                .stream()
                .map(this::map)
                .toList();
    }

    private List<PaymentAuditEventDTO> findForGroup(final MerchantOrderGroup group) {
        final Set<String> references = new LinkedHashSet<>();
        addPaymentAttemptReference(references, group);
        addSettlementReferences(references, group);
        addRefundReference(references, group);
        if (references.isEmpty()) {
            return List.of();
        }
        return auditEventRepository.findAllByEntityReferenceInOrderByCreatedAtDesc(references).stream()
                .map(this::map)
                .toList();
    }

    private void addPaymentAttemptReference(final Set<String> references, final MerchantOrderGroup group) {
        final PaymentAttempt paymentAttempt = paymentAttemptRepository.findFirstByOrder(group.getOrder());
        if (paymentAttempt != null) {
            references.add(paymentAttempt.getPaymentReference());
        }
    }

    private void addSettlementReferences(final Set<String> references, final MerchantOrderGroup group) {
        final ProfitSharingRecord sharingRecord = sharingRecordRepository.findFirstByMerchantOrderGroup(group);
        if (sharingRecord != null) {
            references.add(sharingRecord.getSharingReference());
        }
        final PlatformSubsidyRecord subsidyRecord = subsidyRecordRepository.findFirstByMerchantOrderGroup(group);
        if (subsidyRecord != null) {
            references.add(subsidyRecord.getSubsidyReference());
        }
    }

    private void addRefundReference(final Set<String> references, final MerchantOrderGroup group) {
        final MerchantRefundRecord refundRecord = refundRecordRepository.findFirstByMerchantOrderGroup(group);
        if (refundRecord != null) {
            references.add(refundRecord.getRefundReference());
        }
    }

    private PaymentAuditEventDTO map(final AuditEvent event) {
        return new PaymentAuditEventDTO(
                event.getAuditEventId(),
                event.getEventType(),
                event.getEntityType(),
                event.getEntityReference(),
                event.getDetails(),
                event.getCreatedAt()
        );
    }
}
