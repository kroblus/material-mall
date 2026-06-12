package ru.kroblus.my_mall.service.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.dto.response.AdminPaymentAttemptDTO;
import ru.kroblus.my_mall.entity.AppUser;
import ru.kroblus.my_mall.entity.AuditEvent;
import ru.kroblus.my_mall.entity.Order;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.repository.AuditEventRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptRepository;

@ExtendWith(MockitoExtension.class)
class AdminPaymentAttemptServiceTest {

    @Mock private PaymentAttemptRepository paymentAttemptRepository;
    @Mock private AuditEventRepository auditEventRepository;

    @InjectMocks private AdminPaymentAttemptService adminPaymentAttemptService;

    @Test
    void recentAdminPaymentsIncludeLatestOperationalIssue() {
        final PaymentAttempt attempt = paymentAttempt("payment-ref");
        final AuditEvent olderFailure = event(
                "PAYMENT_REMOTE_MAINTENANCE_FAILED",
                "payment-ref",
                "Gateway timeout",
                OffsetDateTime.parse("2026-06-05T08:00:00Z")
        );
        final AuditEvent newerFailure = event(
                "WECHAT_PAYMENT_NOTIFICATION_PROCESSING_FAILED",
                "payment-ref",
                "IllegalStateException: database unavailable",
                OffsetDateTime.parse("2026-06-05T09:00:00Z")
        );
        final AuditEvent informational = event(
                "WECHAT_PAYMENT_NOTIFICATION_ACCEPTED",
                "payment-ref",
                "Accepted",
                OffsetDateTime.parse("2026-06-05T10:00:00Z")
        );

        when(paymentAttemptRepository.findTop100ByOrderByCreatedAtDesc()).thenReturn(List.of(attempt));
        when(auditEventRepository.findAllByEntityReferenceInOrderByCreatedAtDesc(List.of("payment-ref")))
                .thenReturn(List.of(informational, newerFailure, olderFailure));

        final List<AdminPaymentAttemptDTO> payments = adminPaymentAttemptService.findRecentForAdmin();

        assertThat(payments).hasSize(1);
        final AdminPaymentAttemptDTO payment = payments.get(0);
        assertThat(payment.paymentReference()).isEqualTo("payment-ref");
        assertThat(payment.orderId()).isEqualTo(501);
        assertThat(payment.userEmail()).isEqualTo("buyer@example.com");
        assertThat(payment.latestAuditEventType()).isEqualTo("WECHAT_PAYMENT_NOTIFICATION_PROCESSING_FAILED");
        assertThat(payment.latestAuditDetails()).contains("database unavailable");
        assertThat(payment.latestAuditAt()).isEqualTo(OffsetDateTime.parse("2026-06-05T09:00:00Z"));
    }

    private PaymentAttempt paymentAttempt(final String reference) {
        final AppUser user = new AppUser();
        user.setUserId(3);
        user.setEmail("buyer@example.com");
        final Order order = new Order();
        order.setOrderId(501);

        final PaymentAttempt attempt = new PaymentAttempt();
        attempt.setPaymentReference(reference);
        attempt.setProvider("WECHAT");
        attempt.setChannel("NATIVE");
        attempt.setStatus(WechatPaymentService.STATUS_PENDING);
        attempt.setAmount(new BigDecimal("88.00"));
        attempt.setProviderTransactionId("provider-transaction");
        attempt.setUser(user);
        attempt.setOrder(order);
        attempt.setCreatedAt(OffsetDateTime.parse("2026-06-05T07:55:00Z"));
        attempt.setExpiresAt(OffsetDateTime.parse("2026-06-05T08:10:00Z"));
        return attempt;
    }

    private AuditEvent event(
            final String eventType,
            final String entityReference,
            final String details,
            final OffsetDateTime createdAt) {
        final AuditEvent event = new AuditEvent();
        event.setEventType(eventType);
        event.setEntityType("PAYMENT_ATTEMPT");
        event.setEntityReference(entityReference);
        event.setDetails(details);
        event.setCreatedAt(createdAt);
        return event;
    }
}
