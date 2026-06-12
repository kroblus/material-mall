package ru.kroblus.my_mall.repository;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ru.kroblus.my_mall.entity.WechatPaymentNotificationInbox;

public interface WechatPaymentNotificationInboxRepository
        extends JpaRepository<WechatPaymentNotificationInbox, Integer> {

    @Modifying
    @Query(value = """
            INSERT INTO wechat_payment_notification_inbox (
                payment_reference,
                provider_transaction_id,
                sub_order_transactions,
                status,
                attempts,
                received_at
            ) VALUES (
                :paymentReference,
                :providerTransactionId,
                :subOrderTransactions,
                'PENDING',
                0,
                :receivedAt
            )
            ON DUPLICATE KEY UPDATE provider_transaction_id = provider_transaction_id
            """, nativeQuery = true)
    int insertPendingIfAbsent(
            @Param("paymentReference") String paymentReference,
            @Param("providerTransactionId") String providerTransactionId,
            @Param("subOrderTransactions") String subOrderTransactions,
            @Param("receivedAt") OffsetDateTime receivedAt);

    WechatPaymentNotificationInbox findFirstByPaymentReference(String paymentReference);

    WechatPaymentNotificationInbox findFirstByProviderTransactionId(String providerTransactionId);

    List<WechatPaymentNotificationInbox> findTop100ByStatusOrderByReceivedAtAsc(String status);
}
