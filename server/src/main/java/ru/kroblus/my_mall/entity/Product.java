package ru.kroblus.my_mall.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;


@Entity
@Table(name = "products")
@Getter
@Setter
public class Product {

    @Id
    @Column(nullable = false, updatable = false)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer productId;

    @Column
    private String productImageUrl;

    @Column(length = 120)
    private String productName;

    @Column(columnDefinition = "longtext")
    private String description;

    @Column(precision = 12, scale = 2)
    private BigDecimal price;

    @Column
    private Integer stockQuantity;

    @Column(nullable = false)
    private Integer lowStockThreshold = 10;

    @Column(nullable = false)
    private Boolean lowStockAlertActive = false;

    @Column(nullable = false)
    private Integer sales;

    @Column(nullable = false)
    private String productStatus;

    @Column
    private OffsetDateTime submittedAt;

    @Column
    private OffsetDateTime reviewedAt;

    @Column(columnDefinition = "longtext")
    private String reviewNote;

    @OneToMany(mappedBy = "product")
    private Set<CartItem> productCartItemses;

    @OneToMany(mappedBy = "product")
    private Set<OrderItem> productOrderDetails;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id")
    private Merchant merchant;

    @OneToMany(mappedBy = "product")
    private Set<ProductReview> productUserReviewses;

    @OneToMany(mappedBy = "product")
    private Set<ProductFavorite> productFavorites;

    @OneToMany(mappedBy = "product")
    private Set<ProductHistory> productHistory;

}
