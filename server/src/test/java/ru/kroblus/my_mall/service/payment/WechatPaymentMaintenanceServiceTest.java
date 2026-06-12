package ru.kroblus.my_mall.service.payment;

import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;
import ru.kroblus.my_mall.repository.PaymentAttemptItemRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptRepository;

@ExtendWith(MockitoExtension.class)
class WechatPaymentMaintenanceServiceTest {

    @Mock private PaymentAttemptRepository paymentAttemptRepository;
    @Mock private PaymentAttemptItemRepository paymentAttemptItemRepository;
    @Mock private WechatCombinedPaymentGateway paymentGateway;
    @Mock private WechatPaymentService paymentService;
    @Mock private PaymentAuditService paymentAuditService;

    private WechatPaymentMaintenanceService maintenanceService;

    @BeforeEach
    void setUp() {
        maintenanceService = new WechatPaymentMaintenanceService(
                true,
                paymentAttemptRepository,
                paymentAttemptItemRepository,
                paymentGateway,
                paymentService,
                paymentAuditService
        );
    }

    @Test
    void reconciliationCompletesPaidAttemptInsteadOfClosingIt() {
        final PaymentAttempt attempt = pendingAttempt(OffsetDateTime.now().minusMinutes(1));
        final List<WechatSubOrderTransaction> transactions =
                List.of(new WechatSubOrderTransaction("sub-merchant", "sub-transaction"));
        when(paymentGateway.query(attempt))
                .thenReturn(new WechatCombinedPaymentStatus("SUCCESS", "provider-digest", transactions));

        maintenanceService.reconcile(attempt);

        verify(paymentService).completePaidAttempt("payment-ref", "provider-digest", transactions);
        verify(paymentGateway, never()).close(attempt, List.of());
    }

    @Test
    void expiredUnpaidAttemptIsClosedBeforeLocalRelease() {
        final PaymentAttempt attempt = pendingAttempt(OffsetDateTime.now().minusMinutes(1));
        final List<PaymentAttemptItem> items = List.of(new PaymentAttemptItem());
        when(paymentGateway.query(attempt))
                .thenReturn(new WechatCombinedPaymentStatus("NOTPAY", null, List.of()));
        when(paymentAttemptItemRepository.findAllByPaymentAttemptOrderByPaymentAttemptItemId(attempt))
                .thenReturn(items);

        maintenanceService.reconcile(attempt);

        verify(paymentGateway).close(attempt, items);
        verify(paymentService).expireClosedAttempt(
                "payment-ref",
                "Provider order closed after reservation timeout"
        );
    }

    @Test
    void providerClosedAttemptExpiresWithoutSecondCloseRequest() {
        final PaymentAttempt attempt = pendingAttempt(OffsetDateTime.now().plusMinutes(5));
        when(paymentGateway.query(attempt)).thenReturn(WechatCombinedPaymentStatus.closed());

        maintenanceService.reconcile(attempt);

        verify(paymentService).expireClosedAttempt(
                "payment-ref",
                "Provider order was already closed"
        );
        verify(paymentGateway, never()).close(eq(attempt), anyList());
    }

    @Test
    void unexpiredUnpaidAttemptWaitsForReservationTimeout() {
        final PaymentAttempt attempt = pendingAttempt(OffsetDateTime.now().plusMinutes(5));
        when(paymentGateway.query(attempt))
                .thenReturn(new WechatCombinedPaymentStatus("NOTPAY", null, List.of()));

        maintenanceService.reconcile(attempt);

        verify(paymentAttemptItemRepository, never()).findAllByPaymentAttemptOrderByPaymentAttemptItemId(attempt);
        verify(paymentGateway, never()).close(eq(attempt), anyList());
        verify(paymentService, never()).expireClosedAttempt(anyString(), anyString());
    }

    @Test
    void remoteMaintenanceFailureIsAuditedWithoutLocalExpiration() {
        final PaymentAttempt attempt = pendingAttempt(OffsetDateTime.now().minusMinutes(1));
        when(paymentAttemptRepository.findTop100ByStatusOrderByCreatedAtAsc(WechatPaymentService.STATUS_PENDING))
                .thenReturn(List.of(attempt));
        when(paymentGateway.query(attempt)).thenThrow(new IllegalStateException("gateway unavailable"));

        maintenanceService.reconcilePendingPayments();

        verify(paymentAuditService).record(
                "PAYMENT_REMOTE_MAINTENANCE_FAILED",
                attempt,
                "IllegalStateException: gateway unavailable"
        );
        verify(paymentService, never()).expireClosedAttempt(anyString(), anyString());
    }

    private PaymentAttempt pendingAttempt(final OffsetDateTime expiresAt) {
        final PaymentAttempt attempt = new PaymentAttempt();
        attempt.setPaymentReference("payment-ref");
        attempt.setStatus(WechatPaymentService.STATUS_PENDING);
        attempt.setExpiresAt(expiresAt);
        return attempt;
    }
}
