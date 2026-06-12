package ru.kroblus.my_mall.dto.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Getter;


@Getter
@AllArgsConstructor
public class DeliveryLocationPointDTO {

    private Integer deliveryLocationPointId;

    private BigDecimal latitude;

    private BigDecimal longitude;

    private Double accuracyMeters;

    private String source;

    private OffsetDateTime recordedAt;

}
