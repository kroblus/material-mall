package ru.kroblus.my_mall.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "wechat_payment_notification_inbox")
@Getter
@Setter
public class WechatPaymentNotificationInbox {

    @Id
    @Column(nullable = false, updatable = false)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer wechatPaymentNotificationInboxId;

    @Column(nullable = false, unique = true, length = 64)
    private String paymentReference;

    @Column(nullable = false, unique = true, length = 100)
    private String providerTransactionId;

    @Column(nullable = false, columnDefinition = "longtext")
    private String subOrderTransactions;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(nullable = false)
    private Integer attempts;

    @Column(nullable = false)
    private OffsetDateTime receivedAt;

    @Column
    private OffsetDateTime processedAt;

    @Column(columnDefinition = "longtext")
    private String lastError;
}
