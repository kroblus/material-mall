package ru.kroblus.my_mall.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;


@Getter
@Setter
public class ProductDTO {

    private Integer productId;

    @Size(max = 255)
    private String productImageUrl;

    @Size(max = 120)
    private String productName;

    private String description;

    @Digits(integer = 12, fraction = 2)
    @JsonFormat(shape = JsonFormat.Shape.STRING)
    @Schema(type = "string", example = "75.08")
    private BigDecimal price;

    private Integer stockQuantity;

    private Integer lowStockThreshold;

    @NotNull
    private Integer sales;

    @NotNull
    @Size(max = 255)
    private String productStatus;

    private OffsetDateTime submittedAt;

    private OffsetDateTime reviewedAt;

    private String reviewNote;

    @NotNull
    private Integer category;

    private Integer merchant;

}
