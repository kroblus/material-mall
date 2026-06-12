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
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;


@Entity
@Table(name = "merchants")
@Getter
@Setter
public class Merchant {

    @Id
    @Column(nullable = false, updatable = false)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer merchantId;

    @Column(length = 100)
    private String shopName;

    @Column(length = 100)
    private String shopPhone;

    @Column(columnDefinition = "longtext")
    private String shopDescription;

    @Column
    private String shopStatus;

    @Column
    private OffsetDateTime submittedAt;

    @Column
    private OffsetDateTime reviewedAt;

    @Column(columnDefinition = "longtext")
    private String reviewNote;

    @Column(nullable = false, length = 40)
    private String paymentOnboardingStatus = "NOT_STARTED";

    @Column(length = 32)
    private String wechatSubMerchantId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

}
