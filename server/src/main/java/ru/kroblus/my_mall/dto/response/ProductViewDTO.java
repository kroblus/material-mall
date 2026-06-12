package ru.kroblus.my_mall.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Getter
@AllArgsConstructor
public class ProductViewDTO {
    private Integer id;
    private String name;
    private String description;
    private BigDecimal price;
    private Integer stock;
    private Integer sales;
    private String status;
    private String imageUrl;
    private Integer categoryId;
    private String category;
    private Integer merchantId;
    private String shopName;
    private String shopStatus;
    private String paymentOnboardingStatus;
    private Boolean merchantCheckoutEnabled;
    private OffsetDateTime submittedAt;
    private OffsetDateTime reviewedAt;
    private String reviewNote;
}
