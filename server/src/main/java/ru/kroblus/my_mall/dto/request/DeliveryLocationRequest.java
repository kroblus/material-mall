package ru.kroblus.my_mall.dto.request;

import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;


@Getter
@Setter
public class DeliveryLocationRequest {

    private BigDecimal latitude;

    private BigDecimal longitude;

    private Double accuracyMeters;

    private String source;

}
