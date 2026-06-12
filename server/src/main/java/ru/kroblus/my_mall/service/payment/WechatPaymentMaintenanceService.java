package ru.kroblus.my_mall.service.payment;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import ru.kroblus.my_mall.entity.PaymentAttempt;
import ru.kroblus.my_mall.entity.PaymentAttemptItem;
import ru.kroblus.my_mall.repository.PaymentAttemptItemRepository;
import ru.kroblus.my_mall.repository.PaymentAttemptRepository;

@Service
public class WechatPaymentMaintenanceService {

    private final boolean enabled;
    private final PaymentAttemptRepository paymentAttemptRepository;
    private final PaymentAttemptItemRepository paymentAttemptItemRepository;
    private final WechatCombinedPaymentGateway paymentGateway;
    private final WechatPaymentService paymentService;
    private final PaymentAuditService paymentAuditService;

    public WechatPaymentMaintenanceService(
            @Value("${app.wechat-pay.enabled:false}") final boolean enabled,
            final PaymentAttemptRepository paymentAttemptRepository,
            final PaymentAttemptItemRepository paymentAttemptItemRepository,
            final WechatCombinedPaymentGateway paymentGateway,
            final WechatPaymentService paymentService,
            final PaymentAuditService paymentAuditService) {
        this.enabled = enabled;
        this.paymentAttemptRepository = paymentAttemptRepository;
        this.paymentAttemptItemRepository = paymentAttemptItemRepository;
        this.paymentGateway = paymentGateway;
        this.paymentService = paymentService;
        this.paymentAuditService = paymentAuditService;
    }

    public int reconcilePendingPayments() {
        if (!enabled) {
            return 0;
        }
        final List<PaymentAttempt> pendingAttempts = paymentAttemptRepository
                .findTop100ByStatusOrderByCreatedAtAsc(WechatPaymentService.STATUS_PENDING);
        pendingAttempts.forEach(attempt -> {
            try {
                reconcile(attempt);
            } catch (RuntimeException exception) {
                paymentAuditService.record(
                        "PAYMENT_REMOTE_MAINTENANCE_FAILED",
                        attempt,
                        exception.getClass().getSimpleName() + ": " + safeMessage(exception)
                );
            }
        });
        return pendingAttempts.size();
    }

    public void reconcile(final PaymentAttempt paymentAttempt) {
        final WechatCombinedPaymentStatus paymentStatus = paymentGateway.query(paymentAttempt);
        if (paymentStatus.isPaid()) {
            paymentService.completePaidAttempt(
                    paymentAttempt.getPaymentReference(),
                    paymentStatus.providerTransactionId(),
                    paymentStatus.subOrderTransactions()
            );
            return;
        }
        if (paymentStatus.isClosed()) {
            paymentService.expireClosedAttempt(
                    paymentAttempt.getPaymentReference(),
                    "Provider order was already closed"
            );
            return;
        }
        if (paymentAttempt.getExpiresAt().isAfter(OffsetDateTime.now())) {
            return;
        }
        final List<PaymentAttemptItem> paymentAttemptItems = paymentAttemptItemRepository
                .findAllByPaymentAttemptOrderByPaymentAttemptItemId(paymentAttempt);
        paymentGateway.close(paymentAttempt, paymentAttemptItems);
        paymentService.expireClosedAttempt(
                paymentAttempt.getPaymentReference(),
                "Provider order closed after reservation timeout"
        );
    }

    private String safeMessage(final RuntimeException exception) {
        return exception.getMessage() == null ? "no message" : exception.getMessage();
    }
}
