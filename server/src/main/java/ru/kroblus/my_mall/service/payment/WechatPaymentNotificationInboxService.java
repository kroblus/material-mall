package ru.kroblus.my_mall.service.payment;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.type.CollectionType;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.WechatPaymentNotificationInbox;
import ru.kroblus.my_mall.repository.WechatPaymentNotificationInboxRepository;

@Service
public class WechatPaymentNotificationInboxService {

    public static final String STATUS_PENDING = "PENDING";
    public static final String STATUS_PROCESSED = "PROCESSED";

    private final boolean enabled;
    private final WechatPaymentNotificationVerifier notificationVerifier;
    private final WechatPaymentNotificationInboxRepository notificationRepository;
    private final WechatPaymentService paymentService;
    private final PaymentAuditService paymentAuditService;
    private final ObjectMapper objectMapper;

    public WechatPaymentNotificationInboxService(
            @Value("${app.wechat-pay.enabled:false}") final boolean enabled,
            final WechatPaymentNotificationVerifier notificationVerifier,
            final WechatPaymentNotificationInboxRepository notificationRepository,
            final WechatPaymentService paymentService,
            final PaymentAuditService paymentAuditService,
            final ObjectMapper objectMapper) {
        this.enabled = enabled;
        this.notificationVerifier = notificationVerifier;
        this.notificationRepository = notificationRepository;
        this.paymentService = paymentService;
        this.paymentAuditService = paymentAuditService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public void acceptVerified(
            final String timestamp,
            final String nonce,
            final String signature,
            final String serial,
            final String rawBody) {
        if (!enabled) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "WeChat Pay is not enabled");
        }
        final VerifiedWechatPaymentNotification notification = notificationVerifier.verify(
                timestamp, nonce, signature, serial, rawBody);
        if (notification == null
                || !notification.isPaid()
                || notification.paymentReference() == null
                || notification.paymentReference().isBlank()
                || notification.providerTransactionId() == null
                || notification.providerTransactionId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "unsupported WeChat Pay trade state");
        }
        try {
            final int inserted = notificationRepository.insertPendingIfAbsent(
                    notification.paymentReference(),
                    notification.providerTransactionId(),
                    objectMapper.writeValueAsString(notification.subOrderTransactions()),
                    OffsetDateTime.now()
            );
            if (inserted > 0) {
                paymentAuditService.record(
                        "WECHAT_PAYMENT_NOTIFICATION_ACCEPTED",
                        "PAYMENT_ATTEMPT",
                        notification.paymentReference(),
                        "Verified WeChat Pay notification accepted for asynchronous processing"
                );
            } else {
                auditDuplicateNotification(notification);
            }
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "invalid WeChat Pay notification");
        }
    }

    public int processPending() {
        if (!enabled) {
            return 0;
        }
        final List<WechatPaymentNotificationInbox> pendingNotifications = notificationRepository
                .findTop100ByStatusOrderByReceivedAtAsc(STATUS_PENDING);
        pendingNotifications.forEach(this::process);
        return pendingNotifications.size();
    }

    public void process(final WechatPaymentNotificationInbox notification) {
        try {
            paymentService.completePaidAttempt(
                    notification.getPaymentReference(),
                    notification.getProviderTransactionId(),
                    parseSubOrderTransactions(notification.getSubOrderTransactions())
            );
            notification.setStatus(STATUS_PROCESSED);
            notification.setProcessedAt(OffsetDateTime.now());
            notification.setLastError(null);
            paymentAuditService.record(
                    "WECHAT_PAYMENT_NOTIFICATION_PROCESSED",
                    "PAYMENT_ATTEMPT",
                    notification.getPaymentReference(),
                    "Verified WeChat Pay notification processed"
            );
        } catch (RuntimeException exception) {
            notification.setLastError(exception.getClass().getSimpleName() + ": " + safeMessage(exception));
            paymentAuditService.record(
                    "WECHAT_PAYMENT_NOTIFICATION_PROCESSING_FAILED",
                    "PAYMENT_ATTEMPT",
                    notification.getPaymentReference(),
                    notification.getLastError()
            );
        }
        notification.setAttempts(notification.getAttempts() + 1);
        notificationRepository.save(notification);
    }

    private String safeMessage(final RuntimeException exception) {
        return exception.getMessage() == null ? "no message" : exception.getMessage();
    }

    private void auditDuplicateNotification(final VerifiedWechatPaymentNotification notification) {
        final WechatPaymentNotificationInbox existingForReference = notificationRepository
                .findFirstByPaymentReference(notification.paymentReference());
        if (existingForReference != null
                && !notification.providerTransactionId().equals(existingForReference.getProviderTransactionId())) {
            paymentAuditService.record(
                    "WECHAT_PAYMENT_NOTIFICATION_REFERENCE_CONFLICT_IGNORED",
                    "PAYMENT_ATTEMPT",
                    notification.paymentReference(),
                    "Duplicate WeChat Pay notification carried a different provider transaction"
            );
            return;
        }

        final WechatPaymentNotificationInbox existingForTransaction = notificationRepository
                .findFirstByProviderTransactionId(notification.providerTransactionId());
        final String auditReference = existingForTransaction == null
                ? notification.paymentReference()
                : existingForTransaction.getPaymentReference();
        paymentAuditService.record(
                "WECHAT_PAYMENT_NOTIFICATION_DUPLICATE_IGNORED",
                "PAYMENT_ATTEMPT",
                auditReference,
                "Duplicate WeChat Pay notification ignored"
        );
    }

    private List<WechatSubOrderTransaction> parseSubOrderTransactions(final String value) {
        try {
            final CollectionType listType = objectMapper.getTypeFactory()
                    .constructCollectionType(List.class, WechatSubOrderTransaction.class);
            return objectMapper.readValue(value, listType);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("invalid persisted WeChat Pay sub-order transactions", exception);
        }
    }
}
