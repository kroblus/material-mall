package ru.kroblus.my_mall.service.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.List;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;
import ru.kroblus.my_mall.entity.WechatPaymentNotificationInbox;
import ru.kroblus.my_mall.repository.WechatPaymentNotificationInboxRepository;

@ExtendWith(MockitoExtension.class)
class WechatPaymentNotificationInboxServiceTest {

    @Mock private WechatPaymentNotificationVerifier notificationVerifier;
    @Mock private WechatPaymentNotificationInboxRepository notificationRepository;
    @Mock private WechatPaymentService paymentService;
    @Mock private PaymentAuditService paymentAuditService;

    private WechatPaymentNotificationInboxService notificationInboxService;
    private final List<WechatSubOrderTransaction> subOrderTransactions =
            List.of(new WechatSubOrderTransaction("sub-merchant", "sub-transaction"));

    @BeforeEach
    void setUp() {
        notificationInboxService = new WechatPaymentNotificationInboxService(
                true,
                notificationVerifier,
                notificationRepository,
                paymentService,
                paymentAuditService,
                new ObjectMapper()
        );
    }

    @Test
    void disabledWechatPayRejectsCallbackBeforeVerificationOrInboxWrite() {
        final WechatPaymentNotificationInboxService disabledService =
                new WechatPaymentNotificationInboxService(
                        false,
                        notificationVerifier,
                        notificationRepository,
                        paymentService,
                        paymentAuditService,
                        new ObjectMapper()
                );

        assertThatThrownBy(() -> disabledService.acceptVerified("timestamp", "nonce", "signature", "serial", "{}"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("WeChat Pay is not enabled");

        verify(notificationVerifier, never()).verify(anyString(), anyString(), anyString(), anyString(), anyString());
        verify(notificationRepository, never()).insertPendingIfAbsent(
                anyString(),
                anyString(),
                anyString(),
                any(OffsetDateTime.class)
        );
    }

    @Test
    void callbackRejectsVerifiedButUnpaidNotificationWithoutInboxWrite() {
        when(notificationVerifier.verify("timestamp", "nonce", "signature", "serial", "{}"))
                .thenReturn(new VerifiedWechatPaymentNotification(
                        "payment-ref", "wechat-transaction", "NOTPAY", subOrderTransactions));

        assertThatThrownBy(() -> notificationInboxService.acceptVerified(
                "timestamp", "nonce", "signature", "serial", "{}"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("unsupported WeChat Pay trade state");

        verify(notificationRepository, never()).insertPendingIfAbsent(
                anyString(),
                anyString(),
                anyString(),
                any(OffsetDateTime.class)
        );
        verify(paymentService, never()).completePaidAttempt(anyString(), anyString(), any());
    }

    @Test
    void callbackPersistsOnlyVerifiedPaymentIdentifiersForAsyncProcessing() {
        when(notificationVerifier.verify("timestamp", "nonce", "signature", "serial", "{}"))
                .thenReturn(new VerifiedWechatPaymentNotification(
                        "payment-ref", "wechat-transaction", "SUCCESS", subOrderTransactions));
        when(notificationRepository.insertPendingIfAbsent(
                eq("payment-ref"),
                eq("wechat-transaction"),
                anyString(),
                any(OffsetDateTime.class)
        )).thenReturn(1);

        notificationInboxService.acceptVerified("timestamp", "nonce", "signature", "serial", "{}");

        verify(notificationRepository).insertPendingIfAbsent(
                eq("payment-ref"),
                eq("wechat-transaction"),
                anyString(),
                any(OffsetDateTime.class)
        );
        verify(paymentAuditService).record(
                "WECHAT_PAYMENT_NOTIFICATION_ACCEPTED",
                "PAYMENT_ATTEMPT",
                "payment-ref",
                "Verified WeChat Pay notification accepted for asynchronous processing"
        );
        verify(paymentService, never()).completePaidAttempt("payment-ref", "wechat-transaction", subOrderTransactions);
    }

    @Test
    void duplicateCallbackIsAuditedWithoutCreatingASecondInboxItem() {
        when(notificationVerifier.verify("timestamp", "nonce", "signature", "serial", "{}"))
                .thenReturn(new VerifiedWechatPaymentNotification(
                        "payment-ref", "wechat-transaction", "SUCCESS", subOrderTransactions));
        when(notificationRepository.insertPendingIfAbsent(
                eq("payment-ref"),
                eq("wechat-transaction"),
                anyString(),
                any(OffsetDateTime.class)
        )).thenReturn(0);

        notificationInboxService.acceptVerified("timestamp", "nonce", "signature", "serial", "{}");

        verify(paymentAuditService).record(
                "WECHAT_PAYMENT_NOTIFICATION_DUPLICATE_IGNORED",
                "PAYMENT_ATTEMPT",
                "payment-ref",
                "Duplicate WeChat Pay notification ignored"
        );
        verify(paymentService, never()).completePaidAttempt(anyString(), anyString(), any());
    }

    @Test
    void duplicateCallbackWithDifferentTransactionForSamePaymentIsAuditedAsConflict() {
        final WechatPaymentNotificationInbox existing = pendingNotification();
        existing.setProviderTransactionId("first-transaction");
        when(notificationVerifier.verify("timestamp", "nonce", "signature", "serial", "{}"))
                .thenReturn(new VerifiedWechatPaymentNotification(
                        "payment-ref", "second-transaction", "SUCCESS", subOrderTransactions));
        when(notificationRepository.insertPendingIfAbsent(
                eq("payment-ref"),
                eq("second-transaction"),
                anyString(),
                any(OffsetDateTime.class)
        )).thenReturn(0);
        when(notificationRepository.findFirstByPaymentReference("payment-ref")).thenReturn(existing);

        notificationInboxService.acceptVerified("timestamp", "nonce", "signature", "serial", "{}");

        verify(paymentAuditService).record(
                "WECHAT_PAYMENT_NOTIFICATION_REFERENCE_CONFLICT_IGNORED",
                "PAYMENT_ATTEMPT",
                "payment-ref",
                "Duplicate WeChat Pay notification carried a different provider transaction"
        );
        verify(notificationRepository, never()).findFirstByProviderTransactionId("second-transaction");
        verify(paymentService, never()).completePaidAttempt(anyString(), anyString(), any());
    }

    @Test
    void duplicateCallbackWithExistingTransactionUsesOriginalPaymentReferenceInAudit() {
        final WechatPaymentNotificationInbox existing = pendingNotification();
        existing.setPaymentReference("original-payment-ref");
        when(notificationVerifier.verify("timestamp", "nonce", "signature", "serial", "{}"))
                .thenReturn(new VerifiedWechatPaymentNotification(
                        "unexpected-payment-ref", "wechat-transaction", "SUCCESS", subOrderTransactions));
        when(notificationRepository.insertPendingIfAbsent(
                eq("unexpected-payment-ref"),
                eq("wechat-transaction"),
                anyString(),
                any(OffsetDateTime.class)
        )).thenReturn(0);
        when(notificationRepository.findFirstByProviderTransactionId("wechat-transaction")).thenReturn(existing);

        notificationInboxService.acceptVerified("timestamp", "nonce", "signature", "serial", "{}");

        verify(paymentAuditService).record(
                "WECHAT_PAYMENT_NOTIFICATION_DUPLICATE_IGNORED",
                "PAYMENT_ATTEMPT",
                "original-payment-ref",
                "Duplicate WeChat Pay notification ignored"
        );
        verify(paymentService, never()).completePaidAttempt(anyString(), anyString(), any());
    }

    @Test
    void workerCompletesPaymentAndMarksNotificationProcessed() {
        final WechatPaymentNotificationInbox notification = pendingNotification();

        notificationInboxService.process(notification);

        verify(paymentService).completePaidAttempt("payment-ref", "wechat-transaction", subOrderTransactions);
        verify(paymentAuditService).record(
                "WECHAT_PAYMENT_NOTIFICATION_PROCESSED",
                "PAYMENT_ATTEMPT",
                "payment-ref",
                "Verified WeChat Pay notification processed"
        );
        verify(notificationRepository).save(notification);
        assertThat(notification.getStatus()).isEqualTo(WechatPaymentNotificationInboxService.STATUS_PROCESSED);
        assertThat(notification.getAttempts()).isEqualTo(1);
        assertThat(notification.getProcessedAt()).isNotNull();
    }

    @Test
    void workerRetainsFailedNotificationForRetry() {
        final WechatPaymentNotificationInbox notification = pendingNotification();
        when(paymentService.completePaidAttempt("payment-ref", "wechat-transaction", subOrderTransactions))
                .thenThrow(new IllegalStateException("database unavailable"));
        when(notificationRepository.findTop100ByStatusOrderByReceivedAtAsc(
                WechatPaymentNotificationInboxService.STATUS_PENDING))
                .thenReturn(List.of(notification));

        assertThat(notificationInboxService.processPending()).isEqualTo(1);

        verify(notificationRepository).save(notification);
        assertThat(notification.getStatus()).isEqualTo(WechatPaymentNotificationInboxService.STATUS_PENDING);
        assertThat(notification.getAttempts()).isEqualTo(1);
        assertThat(notification.getLastError()).contains("database unavailable");
        verify(paymentAuditService).record(
                eq("WECHAT_PAYMENT_NOTIFICATION_PROCESSING_FAILED"),
                eq("PAYMENT_ATTEMPT"),
                eq("payment-ref"),
                org.mockito.ArgumentMatchers.contains("database unavailable")
        );
    }

    private WechatPaymentNotificationInbox pendingNotification() {
        final WechatPaymentNotificationInbox notification = new WechatPaymentNotificationInbox();
        notification.setPaymentReference("payment-ref");
        notification.setProviderTransactionId("wechat-transaction");
        notification.setSubOrderTransactions(
                "[{\"subMerchantId\":\"sub-merchant\",\"providerTransactionId\":\"sub-transaction\"}]"
        );
        notification.setStatus(WechatPaymentNotificationInboxService.STATUS_PENDING);
        notification.setAttempts(0);
        notification.setReceivedAt(OffsetDateTime.now());
        return notification;
    }
}
