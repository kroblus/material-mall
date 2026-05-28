package ru.kroblus.my_mall.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;


@Getter
@Setter
public class ProductReviewDTO {

    private Integer reviewId;

    private String reviewText;

    @NotNull
    @Min(1)
    @Max(5)
    private Integer rating;

    private OffsetDateTime reviewDate;

    private Integer product;

    @NotNull
    private Integer user;

    private String productName;

    private String userName;

    private String userEmail;

}
