package ru.kroblus.my_mall.service.payment;

import java.time.OffsetDateTime;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.kroblus.my_mall.entity.AuditEvent;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.repository.AuditEventRepository;

@Service
public class PaymentAuditService {

    private final AuditEventRepository auditEventRepository;

    public PaymentAuditService(final AuditEventRepository auditEventRepository) {
        this.auditEventRepository = auditEventRepository;
    }

    @Transactional
    public void record(final String eventType, final PaymentAttempt paymentAttempt, final String details) {
        record(eventType, "PAYMENT_ATTEMPT", paymentAttempt.getPaymentReference(), details);
    }

    @Transactional
    public void record(
            final String eventType,
            final String entityType,
            final String entityReference,
            final String details) {
        final AuditEvent event = new AuditEvent();
        event.setEventType(eventType);
        event.setEntityType(entityType);
        event.setEntityReference(entityReference);
        event.setDetails(details);
        event.setCreatedAt(OffsetDateTime.now());
        auditEventRepository.save(event);
    }
}
