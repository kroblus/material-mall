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
@Table(name = "merchant_order_groups")
@Getter
@Setter
public class MerchantOrderGroup {

    @Id
    @Column(nullable = false, updatable = false)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer merchantOrderGroupId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal productSubtotal;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal merchantDiscount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal platformDiscountAllocation;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal customerPaidAllocation;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal commissionAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal merchantReceivable;

    @Column(nullable = false, length = 40)
    private String status;

    @Column(nullable = false)
    private OffsetDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;
}
