package ru.kroblus.my_mall.service.payment;

import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.kroblus.my_mall.dto.response.AdminPaymentAttemptDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.AuditEvent;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.repository.AuditEventRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptRepository;

@Service
public class AdminPaymentAttemptService {

    private static final Set<String> ISSUE_EVENTS = Set.of(
            "PAYMENT_REMOTE_MAINTENANCE_FAILED",
            "WECHAT_PAYMENT_NOTIFICATION_PROCESSING_FAILED"
    );

    private final PaymentAttemptRepository paymentAttemptRepository;
    private final AuditEventRepository auditEventRepository;

    public AdminPaymentAttemptService(
            final PaymentAttemptRepository paymentAttemptRepository,
            final AuditEventRepository auditEventRepository) {
        this.paymentAttemptRepository = paymentAttemptRepository;
        this.auditEventRepository = auditEventRepository;
    }

    @Transactional(readOnly = true)
    public List<AdminPaymentAttemptDTO> findRecentForAdmin() {
        final List<PaymentAttempt> attempts = paymentAttemptRepository.findTop100ByOrderByCreatedAtDesc();
        final Map<String, AuditEvent> latestIssueByReference = latestIssueByReference(attempts);
        return attempts.stream()
                .map(attempt -> map(attempt, latestIssueByReference.get(attempt.getPaymentReference())))
                .toList();
    }

    private Map<String, AuditEvent> latestIssueByReference(final List<PaymentAttempt> attempts) {
        final List<String> references = attempts.stream()
                .map(PaymentAttempt::getPaymentReference)
                .filter(reference -> reference != null && !reference.isBlank())
                .toList();
        if (references.isEmpty()) {
            return Map.of();
        }
        return auditEventRepository.findAllByEntityReferenceInOrderByCreatedAtDesc(references).stream()
                .filter(event -> ISSUE_EVENTS.contains(event.getEventType()))
                .collect(Collectors.toMap(
                        AuditEvent::getEntityReference,
                        Function.identity(),
                        (left, right) -> newest(left, right)
                ));
    }

    private AuditEvent newest(final AuditEvent left, final AuditEvent right) {
        final OffsetDateTime leftTime = left.getCreatedAt();
        final OffsetDateTime rightTime = right.getCreatedAt();
        return Comparator.nullsLast(OffsetDateTime::compareTo).compare(leftTime, rightTime) >= 0 ? left : right;
    }

    private AdminPaymentAttemptDTO map(final PaymentAttempt attempt, final AuditEvent latestIssue) {
        final Order order = attempt.getOrder();
        final AppUser user = attempt.getUser();
        return new AdminPaymentAttemptDTO(
                attempt.getPaymentReference(),
                attempt.getProvider(),
                attempt.getChannel(),
                attempt.getStatus(),
                attempt.getAmount(),
                attempt.getProviderTransactionId(),
                order == null ? null : order.getOrderId(),
                user == null ? null : user.getUserId(),
                user == null ? null : user.getEmail(),
                attempt.getCreatedAt(),
                attempt.getExpiresAt(),
                attempt.getPaidAt(),
                latestIssue == null ? null : latestIssue.getEventType(),
                latestIssue == null ? null : latestIssue.getDetails(),
                latestIssue == null ? null : latestIssue.getCreatedAt()
        );
    }
}
