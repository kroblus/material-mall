package ru.kroblus.my_mall.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;


@Getter
@Setter
public class MerchantDTO {

    private Integer merchantId;

    @Size(max = 100)
    private String shopName;

    @Size(max = 100)
    private String shopPhone;

    private String shopDescription;

    private String shopStatus;

    private OffsetDateTime submittedAt;

    private OffsetDateTime reviewedAt;

    private String reviewNote;

    private String paymentOnboardingStatus;

    @Size(max = 32)
    private String wechatSubMerchantId;

    @NotNull
    private Integer user;

}
