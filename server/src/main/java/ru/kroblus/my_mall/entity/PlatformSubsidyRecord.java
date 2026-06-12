package ru.kroblus.my_mall.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "platform_subsidy_records")
@Getter
@Setter
public class PlatformSubsidyRecord {

    @Id
    @Column(nullable = false, updatable = false)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer platformSubsidyRecordId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, unique = true, length = 64)
    private String subsidyReference;

    @Column(nullable = false, length = 100)
    private String providerTransactionId;

    @Column(nullable = false, length = 40)
    private String status;

    @Column(length = 100)
    private String providerSubsidyId;

    @Column(nullable = false)
    private Integer attempts;

    @Column(columnDefinition = "longtext")
    private String lastError;

    @Column(nullable = false)
    private OffsetDateTime createdAt;

    @Column(nullable = false)
    private OffsetDateTime updatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_order_group_id", nullable = false)
    private MerchantOrderGroup merchantOrderGroup;
}
